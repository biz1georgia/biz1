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
  autoCreateBucket: boolean;
}

export function getS3MediaConfig(): S3MediaConfig {
  const endpoint = process.env.S3_ENDPOINT?.trim().replace(/\/$/, "");
  const region = process.env.S3_REGION?.trim() || "us-east-1";
  const accessKeyId = process.env.S3_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY?.trim();
  const bucket = process.env.S3_BUCKET?.trim();

  if (!endpoint || !accessKeyId || !secretAccessKey || !bucket) {
    throw new Error("missing_s3_config");
  }

  const publicUrl = (
    process.env.S3_PUBLIC_URL?.trim() || `${endpoint}/${bucket}`
  ).replace(/\/$/, "");

  return {
    endpoint,
    region,
    accessKeyId,
    secretAccessKey,
    bucket,
    publicUrl,
    forcePathStyle: process.env.S3_FORCE_PATH_STYLE !== "false",
    autoCreateBucket: process.env.S3_AUTO_CREATE_BUCKET !== "false",
  };
}

let cachedClient: S3Client | null = null;
let cachedClientKey = "";
let ensuredBucketKey = "";
let bucketEnsurePromise: Promise<void> | null = null;

function getS3Client(config: S3MediaConfig): S3Client {
  const clientKey = `${config.endpoint}|${config.region}|${config.accessKeyId}|${config.secretAccessKey}|${config.forcePathStyle}`;
  if (!cachedClient || cachedClientKey !== clientKey) {
    cachedClient = new S3Client({
      region: config.region,
      endpoint: config.endpoint,
      forcePathStyle: config.forcePathStyle,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
    });
    cachedClientKey = clientKey;
    ensuredBucketKey = "";
    bucketEnsurePromise = null;
  }
  return cachedClient;
}

function isBucketAlreadyExistsError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const record = error as {
    name?: string;
    Code?: string;
    $metadata?: { httpStatusCode?: number };
  };
  return (
    record.name === "BucketAlreadyOwnedByYou" ||
    record.name === "BucketAlreadyExists" ||
    record.Code === "BucketAlreadyOwnedByYou" ||
    record.Code === "BucketAlreadyExists" ||
    record.$metadata?.httpStatusCode === 409
  );
}

async function runEnsurePublicBucket(
  client: S3Client,
  config: S3MediaConfig
): Promise<void> {
  if (!config.autoCreateBucket) {
    ensuredBucketKey = `${config.endpoint}|${config.bucket}`;
    return;
  }

  try {
    await client.send(new HeadBucketCommand({ Bucket: config.bucket }));
  } catch {
    try {
      await client.send(new CreateBucketCommand({ Bucket: config.bucket }));
    } catch (createError: unknown) {
      if (!isBucketAlreadyExistsError(createError)) {
        throw createError;
      }
    }
  }

  // Ensure anonymous read-only policy for uploaded media objects on local MinIO
  const policy = JSON.stringify({
    Version: "2012-10-17",
    Statement: [
      {
        Effect: "Allow",
        Principal: { AWS: ["*"] },
        Action: ["s3:GetObject"],
        Resource: [`arn:aws:s3:::${config.bucket}/*`],
      },
    ],
  });

  try {
    await client.send(
      new PutBucketPolicyCommand({
        Bucket: config.bucket,
        Policy: policy,
      })
    );
  } catch (error) {
    console.warn(
      "[Media][S3] Could not apply public bucket policy (may already be configured externally):",
      error instanceof Error ? error.message : error
    );
  }

  ensuredBucketKey = `${config.endpoint}|${config.bucket}`;
}

async function ensurePublicBucket(
  client: S3Client,
  config: S3MediaConfig
): Promise<void> {
  const key = `${config.endpoint}|${config.bucket}`;
  if (ensuredBucketKey === key) return;
  if (!bucketEnsurePromise) {
    bucketEnsurePromise = runEnsurePublicBucket(client, config).catch(
      (error) => {
        bucketEnsurePromise = null;
        throw error;
      }
    );
  }
  await bucketEnsurePromise;
}

function sanitizePathSegment(value: string, fallback: string): string {
  const cleaned = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return cleaned || fallback;
}

/**
 * Automatically creates the subdomain folder structure inside MinIO/S3
 * whenever a business is created or renamed (best-effort, non-blocking on failure).
 */
export async function provisionBusinessMediaFolders(params: {
  slug: string;
  businessTypeId?: string;
}): Promise<void> {
  try {
    const config = getS3MediaConfig();
    const client = getS3Client(config);
    await ensurePublicBucket(client, config);

    const safeSlug = sanitizePathSegment(params.slug, "business");
    const folders =
      params.businessTypeId === "private-tours"
        ? ["hero", "vehicles", "tours"]
        : ["hero", "spaces", "menu", "gallery"];

    await Promise.all(
      folders.map((folder) =>
        client.send(
          new PutObjectCommand({
            Bucket: config.bucket,
            Key: `${safeSlug}/${folder}/.keep`,
            Body: Buffer.alloc(0),
            ContentType: "application/octet-stream",
          })
        )
      )
    );
  } catch (error) {
    console.warn(
      "[Media][S3] Skipped auto-provisioning subdomain folders (storage may be offline):",
      error instanceof Error ? error.message : error
    );
  }
}

export async function uploadObjectToS3(params: {
  key: string;
  body: Buffer;
  contentType: string;
}): Promise<string> {
  const config = getS3MediaConfig();
  const client = getS3Client(config);

  await ensurePublicBucket(client, config);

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
