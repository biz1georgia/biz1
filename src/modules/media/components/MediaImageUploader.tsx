"use client";

import { useRef, useState } from "react";
import {
  ImagePlusIcon,
  Loader2Icon,
  Trash2Icon,
  UploadIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ResponsivePicture } from "@/components/ui/responsive-picture";
import type { MediaPurpose } from "../types";

export interface MediaGalleryItem {
  url: string;
  avifUrl?: string;
}

interface MediaImageUploaderProps {
  businessId: string;
  purpose: MediaPurpose;
  entityId?: string;
  images: MediaGalleryItem[];
  onChange: (nextImages: MediaGalleryItem[]) => void;
  maxImages?: number;
}

export function MediaImageUploader({
  businessId,
  purpose,
  entityId,
  images,
  onChange,
  maxImages = 8,
}: MediaImageUploaderProps) {
  const t = useTranslations("TourEditor");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceIndexRef = useRef<number | null>(null);
  const [uploadingSlot, setUploadingSlot] = useState<number | "new" | null>(
    null
  );

  const openFilePicker = (replaceIndex: number | null) => {
    if (uploadingSlot !== null) return;
    replaceIndexRef.current = replaceIndex;
    fileInputRef.current?.click();
  };

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const targetIndex = replaceIndexRef.current;
    setUploadingSlot(targetIndex === null ? "new" : targetIndex);

    try {
      const formData = new FormData();
      formData.set("businessId", businessId);
      formData.set("purpose", purpose);
      if (entityId) {
        formData.set("entityId", entityId);
      }
      formData.set("file", file);

      const response = await fetch("/api/uploads/business-media", {
        method: "POST",
        body: formData,
      });
      const data = (await response.json()) as
        | { ok: true; image: { avifUrl: string; webpUrl: string } }
        | { ok: false; error: string };

      if (!response.ok || !data.ok) {
        const errCode = !data.ok ? data.error : "storage_unavailable";
        toast.error(
          t(`uploadErrors.${errCode}`, {
            defaultValue: t("uploadErrors.storage_unavailable"),
          })
        );
        return;
      }

      const uploadedItem: MediaGalleryItem = {
        url: data.image.webpUrl,
        avifUrl: data.image.avifUrl,
      };

      if (targetIndex !== null && targetIndex >= 0 && targetIndex < images.length) {
        onChange(
          images.map((item, idx) => (idx === targetIndex ? uploadedItem : item))
        );
      } else {
        onChange([...images, uploadedItem]);
      }

      toast.success(t("imageUploaded"));
    } catch {
      toast.error(t("uploadErrors.storage_unavailable"));
    } finally {
      setUploadingSlot(null);
      replaceIndexRef.current = null;
    }
  };

  const handleRemove = (index: number) => {
    onChange(images.filter((_, i) => i !== index));
  };

  const isSingleCover = maxImages === 1;
  const canAddMore = images.length < maxImages;

  return (
    <div className="flex flex-col gap-2">
      <Input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        onChange={handleFileChange}
        className="sr-only"
      />

      <div
        className={
          isSingleCover
            ? "grid max-w-md grid-cols-1"
            : "grid grid-cols-2 gap-2.5 sm:grid-cols-4"
        }
      >
        {images.map((img, idx) => {
          const isSlotUploading = uploadingSlot === idx;
          return (
            <div
              key={`${img.url}-${idx}`}
              className={`group relative overflow-hidden rounded-lg border border-border bg-muted ${
                isSingleCover ? "aspect-16/9" : "aspect-4/3"
              }`}
            >
              <ResponsivePicture
                src={img.url}
                avifSrc={img.avifUrl}
                alt={`Media ${idx + 1}`}
                className="h-full w-full object-cover"
              />

              {/* Direct click-on-photo trigger to replace/upload */}
              <Button
                type="button"
                variant="ghost"
                disabled={uploadingSlot !== null}
                onClick={() => openFilePicker(idx)}
                aria-label={t("replacePhoto")}
                className={`absolute inset-0 h-full w-full rounded-none bg-black/55 text-white transition-opacity hover:bg-black/60 hover:text-white ${
                  isSlotUploading
                    ? "opacity-100"
                    : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                }`}
              >
                <span className="flex flex-col items-center gap-1 text-xs font-medium">
                  {isSlotUploading ? (
                    <Loader2Icon className="size-5 animate-spin" />
                  ) : (
                    <UploadIcon className="size-5" />
                  )}
                  <span>
                    {isSlotUploading ? t("uploading") : t("replacePhoto")}
                  </span>
                </span>
              </Button>

              {!isSingleCover && (
                <Button
                  type="button"
                  variant="destructive"
                  size="icon-xs"
                  aria-label={t("removeImage")}
                  disabled={uploadingSlot !== null}
                  onClick={(event) => {
                    event.stopPropagation();
                    handleRemove(idx);
                  }}
                  className="absolute top-1.5 right-1.5 z-10 opacity-90 shadow-sm"
                >
                  <Trash2Icon className="size-3" />
                </Button>
              )}
            </div>
          );
        })}

        {canAddMore && (
          <Button
            type="button"
            variant="outline"
            disabled={uploadingSlot !== null}
            onClick={() => openFilePicker(null)}
            className={`h-auto w-full flex-col gap-1.5 border-dashed text-muted-foreground hover:text-foreground ${
              isSingleCover ? "aspect-16/9" : "aspect-4/3"
            }`}
          >
            {uploadingSlot === "new" ? (
              <Loader2Icon className="size-5 animate-spin" />
            ) : (
              <ImagePlusIcon className="size-5" />
            )}
            <span className="text-xs font-medium">
              {uploadingSlot === "new" ? t("uploading") : t("uploadPhoto")}
            </span>
          </Button>
        )}
      </div>
    </div>
  );
}
