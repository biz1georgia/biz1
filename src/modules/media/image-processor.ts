import "server-only";

import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { uploadObjectToS3 } from "./s3";
import type { UploadedMediaImage } from "./types";

const MAX_UPLOAD_BYTES = 8 * 1024 * 1024; // 8 MB
const MAX_DIMENSION = 1600;
const ALLOWED_FORMATS = new Set(["jpeg", "png", "webp", "avif", "heif"]);

export async function processAndUploadBusinessImage(params: {
  businessId: string;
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

  const safeBusinessId = params.businessId.replace(/[^a-zA-Z0-9_-]/g, "");
  const fileId = randomUUID();
  const avifKey = `businesses/${safeBusinessId}/${fileId}.avif`;
  const webpKey = `businesses/${safeBusinessId}/${fileId}.webp`;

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
    width: avifOut.info.width,
    height: avifOut.info.height,
    avifBytes: avifOut.data.byteLength,
    webpBytes: webpOut.data.byteLength,
  };
}
