"use client";

import { useRef, useState } from "react";
import { ImagePlusIcon, Loader2Icon, PlusIcon, Trash2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ResponsivePicture } from "@/components/ui/responsive-picture";

export interface MediaGalleryItem {
  url: string;
  avifUrl?: string;
}

interface MediaImageUploaderProps {
  businessId: string;
  images: MediaGalleryItem[];
  onChange: (nextImages: MediaGalleryItem[]) => void;
  maxImages?: number;
}

export function MediaImageUploader({
  businessId,
  images,
  onChange,
  maxImages = 8,
}: MediaImageUploaderProps) {
  const t = useTranslations("TourEditor");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [urlInput, setUrlInput] = useState("");
  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.set("businessId", businessId);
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

      onChange([
        ...images,
        { url: data.image.webpUrl, avifUrl: data.image.avifUrl },
      ]);
      toast.success(t("imageUploaded"));
    } catch {
      toast.error(t("uploadErrors.storage_unavailable"));
    } finally {
      setUploading(false);
    }
  };

  const handleAddUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    try {
      new URL(trimmed);
    } catch {
      toast.error(t("uploadErrors.invalid_url"));
      return;
    }
    onChange([...images, { url: trimmed }]);
    setUrlInput("");
  };

  const handleRemove = (index: number) => {
    onChange(images.filter((_, i) => i !== index));
  };

  const canAddMore = images.length < maxImages;

  return (
    <div className="flex flex-col gap-3">
      {images.length > 0 && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {images.map((img, idx) => (
            <div
              key={`${img.url}-${idx}`}
              className="group relative aspect-4/3 overflow-hidden rounded-lg border border-border bg-muted"
            >
              <ResponsivePicture
                src={img.url}
                avifSrc={img.avifUrl}
                alt={`Media ${idx + 1}`}
                className="h-full w-full object-cover"
              />
              <Button
                type="button"
                variant="destructive"
                size="icon-xs"
                aria-label={t("removeImage")}
                onClick={() => handleRemove(idx)}
                className="absolute top-1.5 right-1.5 opacity-90 shadow-sm"
              >
                <Trash2Icon className="size-3" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {canAddMore && (
        <div className="flex flex-wrap items-center gap-2">
          <Input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            onChange={handleFileChange}
            className="sr-only"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="gap-1.5"
          >
            {uploading ? (
              <Loader2Icon className="size-3.5 animate-spin" />
            ) : (
              <ImagePlusIcon className="size-3.5" />
            )}
            <span>{uploading ? t("uploading") : t("uploadPhoto")}</span>
          </Button>

          <div className="flex min-w-52 flex-1 items-center gap-1.5">
            <Input
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder={t("imageUrlPlaceholder")}
              className="h-8 text-xs"
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleAddUrl}
              disabled={!urlInput.trim()}
              className="gap-1"
            >
              <PlusIcon className="size-3.5" />
              <span>{t("addUrlButton")}</span>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
