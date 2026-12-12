export const MEDIA_PURPOSES = [
  "hero",
  "vehicles",
  "tours",
  "spaces",
  "menu",
  "gallery",
] as const;

export type MediaPurpose = (typeof MEDIA_PURPOSES)[number];

export interface UploadedMediaImage {
  /** Primary AVIF URL (modern browsers) */
  avifUrl: string;
  /** WebP fallback URL */
  webpUrl: string;
  /** Logical S3 object key prefix (without extension) */
  pathPrefix: string;
  width: number;
  height: number;
  avifBytes: number;
  webpBytes: number;
}
