import "server-only";

import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { uploadObjectToS3 } from "./s3";
import type { MediaPurpose, UploadedMediaImage } from "./types";

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_DIMENSION = 1600;
const ALLOWED_FORMATS = new Set(["jpeg", "png", "webp", "avif", "heif"]);

function sanitizeSegment(value: string, fallback: string): string {
  const cleaned = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return cleaned || fallback;
}

export async function processAndUploadBusinessImage(params: {
  businessSlug: string;
  purpose: MediaPurpose;
  entityId?: string;
  buffer: Buffer;
}): Promise<UploadedMediaImage> {
  if (params.buffer.byteLength === 0) {
    throw new Error("empty_file");
  }
  if (params.buffer.byteLength > MAX_UPLOAD_BYTES) {
    throw new Error("file_too_large");
  }

  const probe = sharp(params.buffer, { failOn: "error" });
  const metadata = await probe.metadata();
  if (!metadata.format || !ALLOWED_FORMATS.has(metadata.format)) {
    throw new Error("unsupported_image_format");
  }

  const basePipeline = sharp(params.buffer)
    .rotate()
    .resize({
      width: MAX_DIMENSION,
      height: MAX_DIMENSION,
      fit: "inside",
      withoutEnlargement: true,
    });

  const [avifOut, webpOut] = await Promise.all([
    basePipeline
      .clone()
      .avif({ quality: 68, effort: 4 })
      .toBuffer({ resolveWithObject: true }),
    basePipeline
      .clone()
      .webp({ quality: 80 })
      .toBuffer({ resolveWithObject: true }),
  ]);

  const safeSlug = sanitizeSegment(params.businessSlug, "business");
  const safeEntity = params.entityId
    ? sanitizeSegment(params.entityId, "")
    : "";
  const fileId = randomUUID();
  const folderPath = safeEntity
    ? `${safeSlug}/${params.purpose}/${safeEntity}`
    : `${safeSlug}/${params.purpose}`;
  const pathPrefix = `${folderPath}/${fileId}`;
  const avifKey = `${pathPrefix}.avif`;
  const webpKey = `${pathPrefix}.webp`;

  const [avifUrl, webpUrl] = await Promise.all([
    uploadObjectToS3({
      key: avifKey,
      body: avifOut.data,
      contentType: "image/avif",
    }),
    uploadObjectToS3({
      key: webpKey,
      body: webpOut.data,
      contentType: "image/webp",
    }),
  ]);

  return {
    avifUrl,
    webpUrl,
    pathPrefix,
    width: avifOut.info.width,
    height: avifOut.info.height,
    avifBytes: avifOut.data.byteLength,
    webpBytes: webpOut.data.byteLength,
  };
}
