import { cn } from "cn";

interface ResponsivePictureProps {
  /** Fallback image URL (WebP or external JPEG/PNG) */
  src: string;
  /** Optional primary AVIF URL for modern browsers */
  avifSrc?: string | null;
  alt: string;
  className?: string;
  pictureClassName?: string;
  loading?: "eager" | "lazy";
}

export function ResponsivePicture({
  src,
  avifSrc,
  alt,
  className,
  pictureClassName,
  loading = "lazy",
}: ResponsivePictureProps) {
  return (
    <picture className={cn("block", pictureClassName)}>
      {avifSrc ? <source srcSet={avifSrc} type="image/avif" /> : null}
      <img
        src={src}
        alt={alt}
        loading={loading}
        decoding="async"
        className={cn("h-full w-full object-cover", className)}
      />
    </picture>
  );
}
