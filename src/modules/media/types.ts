export interface UploadedMediaImage {
  /** Primary AVIF URL (modern browsers) */
  avifUrl: string;
  /** WebP fallback URL */
  webpUrl: string;
  width: number;
  height: number;
  avifBytes: number;
  webpBytes: number;
}
