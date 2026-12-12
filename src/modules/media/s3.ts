import "server-only";

import {
  CreateBucketCommand,
  HeadBucketCommand,
  PutBucketPolicyCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

export interface S3MediaConfig {
  endpoint: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  publicUrl: string;
  forcePathStyle: boolean;
}

export function getS3MediaConfig(): S3MediaConfig {
  const endpoint = (
    process.env.S3_ENDPOINT?.trim() || "http://127.0.0.1:9000"
  ).replace(/\/$/, "");
  const bucket = process.env.S3_BUCKET?.trim() || "biz1-media";
  const publicUrl = (
    process.env.S3_PUBLIC_URL?.trim() || `${endpoint}/${bucket}`
  ).replace(/\/$/, "");

  return {
    endpoint,
    region: process.env.S3_REGION?.trim() || "us-east-1",
    accessKeyId: process.env.S3_ACCESS_KEY_ID?.trim() || "minioadmin",
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY?.trim() || "minioadmin",
    bucket,
    publicUrl,
    forcePathStyle: process.env.S3_FORCE_PATH_STYLE !== "false",
  };
}

let cachedClient: S3Client | null = null;
let bucketEnsured = false;

function getS3Client(config: S3MediaConfig): S3Client {
  if (!cachedClient) {
    cachedClient = new S3Client({
      region: config.region,
      endpoint: config.endpoint,
      forcePathStyle: config.forcePathStyle,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
    });
  }
  return cachedClient;
}

async function ensurePublicBucket(
  client: S3Client,
  bucket: string
): Promise<void> {
  if (bucketEnsured) return;

  try {
    await client.send(new HeadBucketCommand({ Bucket: bucket }));
  } catch {
    await client.send(new CreateBucketCommand({ Bucket: bucket }));
  }

  // Ensure anonymous read-only policy for uploaded media objects on local MinIO
  const policy = JSON.stringify({
    Version: "2012-10-17",
    Statement: [
      {
        Effect: "Allow",
        Principal: { AWS: ["*"] },
        Action: ["s3:GetObject"],
        Resource: [`arn:aws:s3:::${bucket}/*`],
      },
    ],
  });

  try {
    await client.send(
      new PutBucketPolicyCommand({
        Bucket: bucket,
        Policy: policy,
      })
    );
  } catch (error) {
    console.warn(
      "[Media][S3] Could not apply public bucket policy (may already be configured externally):",
      error instanceof Error ? error.message : error
    );
  }

  bucketEnsured = true;
}

export async function uploadObjectToS3(params: {
  key: string;
  body: Buffer;
  contentType: string;
}): Promise<string> {
  const config = getS3MediaConfig();
  const client = getS3Client(config);

  await ensurePublicBucket(client, config.bucket);

  await client.send(
    new PutObjectCommand({
      Bucket: config.bucket,
      Key: params.key,
      Body: params.body,
      ContentType: params.contentType,
      CacheControl: "public, max-age=31536000, immutable",
    })
  );

  return `${config.publicUrl}/${params.key}`;
}
