"use client";

import { useState, useTransition } from "react";
import {
  ExternalLinkIcon,
  GlobeIcon,
  SaveIcon,
  Trash2Icon,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useRouter } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { deleteBusinessAction, saveBusinessWebsiteAction } from "../actions";
import { DRAFT_SUBDOMAIN_SUFFIX } from "../constants";
import type { OwnedBusinessDetail } from "../queries";
import { restaurantContentSchema, type RestaurantContent } from "../schemas";
import { RestaurantContentEditor } from "./RestaurantContentEditor";

interface TenantWebsiteEditorProps {
  business: OwnedBusinessDetail;
}

function getBusinessUrl(slug: string, locale: AppLocale): string {
  const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN?.trim();
  const localePath = locale === "ka" ? "" : `/${locale}`;
  if (rootDomain) {
    return `https://${slug}.${rootDomain}${localePath}`;
  }
  return `http://${slug}.localhost:3000${localePath}`;
}

function getDraftSubdomainUrl(
  slug: string,
  locale: AppLocale,
  previewToken: string
): string {
  const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN?.trim();
  const localePath = locale === "ka" ? "" : `/${locale}`;
  const draftHost = `${slug}${DRAFT_SUBDOMAIN_SUFFIX}`;
  const base = rootDomain
    ? `https://${draftHost}.${rootDomain}${localePath}`
    : `http://${draftHost}.localhost:3000${localePath}`;
  return `${base}?preview=${encodeURIComponent(previewToken)}`;
}

export function TenantWebsiteEditor({ business }: TenantWebsiteEditorProps) {
  const appLocale = useLocale() as AppLocale;
  const router = useRouter();
  const t = useTranslations("TenantDashboard");
  const tDash = useTranslations("Dashboard");

  const [editLocale, setEditLocale] = useState<AppLocale>(appLocale);
  const [slug, setSlug] = useState(business.slug);
  const [status, setStatus] = useState<"draft" | "published">(business.status);
  const [hasUnpublishedChanges, setHasUnpublishedChanges] = useState(
    business.hasUnpublishedChanges
  );
  const [content, setContent] = useState<RestaurantContent>(business.content);
  const [phonesInput, setPhonesInput] = useState(
    business.content.shared.phones.join(", ")
  );
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleSave = (
    mode: "draft" | "publish",
    options?: { openDraftPreview?: boolean }
  ) => {
    const phones = phonesInput
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean);

    const payload: RestaurantContent = {
      ...content,
      shared: { ...content.shared, phones },
    };

    const validated = restaurantContentSchema.safeParse(payload);
    if (!validated.success) {
      toast.error(t("errors.generic"));
      return;
    }

    const previewWindow = options?.openDraftPreview
      ? window.open("", "_blank")
      : null;

    startTransition(async () => {
      const result = await saveBusinessWebsiteAction({
        businessId: business.id,
        slug,
        content: validated.data,
        mode,
      });

      if (!result.ok) {
        previewWindow?.close();
        const errorKey =
          result.error === "invalid_slug_format" ||
          result.error === "reserved_slug" ||
          result.error === "slug_taken"
            ? result.error
            : "generic";
        toast.error(t(`errors.${errorKey}`));
        return;
      }

      setSlug(result.data.slug);
      setStatus(result.data.status);
      setHasUnpublishedChanges(result.data.hasUnpublishedChanges);
      setContent(validated.data);
      toast.success(mode === "publish" ? t("published") : t("savedDraft"));
      router.refresh();

      if (options?.openDraftPreview) {
        const targetUrl = getDraftSubdomainUrl(
          result.data.slug,
          editLocale,
          result.data.previewToken
        );
        if (previewWindow) {
          previewWindow.location.href = targetUrl;
        } else {
          window.open(targetUrl, "_blank", "noopener,noreferrer");
        }
      }
    });
  };

  const handleDelete = () => {
    startTransition(async () => {
      const result = await deleteBusinessAction({ businessId: business.id });
      if (!result.ok) {
        toast.error(t("errors.generic"));
        return;
      }

      setDeleteDialogOpen(false);
      toast.success(t("deleted"));
      router.push("/dashboard");
      router.refresh();
    });
  };

  const liveSiteUrl = getBusinessUrl(slug, editLocale);

  return (
    <div className="flex flex-col gap-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            {t("manageWebsite")}
          </h1>
          <Badge variant={status === "published" ? "default" : "outline"}>
            {status === "published"
              ? tDash("statusPublishedShort")
              : tDash("statusDraftShort")}
          </Badge>
          {hasUnpublishedChanges && (
            <Badge variant="secondary">{t("unpublishedChanges")}</Badge>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {status === "published" && (
            <a
              href={liveSiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({
                variant: "outline",
                size: "sm",
                className: "gap-1.5",
              })}
            >
              <span>{t("openLiveSite")}</span>
              <ExternalLinkIcon className="size-3.5" />
            </a>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isPending}
            onClick={() => handleSave("draft")}
            className="gap-1.5"
          >
            <SaveIcon className="size-3.5" />
            <span>{isPending ? t("saving") : t("saveDraft")}</span>
          </Button>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={isPending}
            onClick={() => handleSave("draft", { openDraftPreview: true })}
            className="gap-1.5"
          >
            <span>{isPending ? t("saving") : t("saveAndPreviewDraft")}</span>
            <ExternalLinkIcon className="size-3.5" />
          </Button>

          <Button
            type="button"
            size="sm"
            disabled={isPending}
            onClick={() => handleSave("publish")}
            className="gap-1.5"
          >
            <GlobeIcon className="size-3.5" />
            <span>{isPending ? t("saving") : t("publish")}</span>
          </Button>

          <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
            <DialogTrigger
              render={
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  disabled={isPending}
                  className="gap-1.5"
                />
              }
            >
              <Trash2Icon className="size-3.5" />
              <span>{t("deleteButton")}</span>
            </DialogTrigger>

            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>{t("deleteConfirmTitle")}</DialogTitle>
                <DialogDescription>
                  {t("deleteConfirmDescription")}
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose render={<Button variant="outline" size="sm" />}>
                  {t("cancel")}
                </DialogClose>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  disabled={isPending}
                  onClick={handleDelete}
                >
                  {isPending ? t("deleting") : t("confirmDelete")}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Subdomain Slug Field */}
      <Card size="sm">
        <CardContent className="flex flex-col gap-2 sm:flex-row sm:items-end sm:gap-4">
          <div className="flex flex-1 flex-col gap-1.5">
            <Label htmlFor="tenant-slug">{t("slugLabel")}</Label>
            <Input
              id="tenant-slug"
              value={slug}
              onChange={(e) =>
                setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))
              }
              maxLength={48}
            />
          </div>
          <p className="pb-1.5 font-mono text-xs text-muted-foreground">
            {slug || "..."}.localhost:3000
          </p>
        </CardContent>
      </Card>

      {/* Shared Content Editor */}
      <RestaurantContentEditor
        slug={slug || business.slug}
        editLocale={editLocale}
        onEditLocaleChange={setEditLocale}
        content={content}
        onContentChange={setContent}
        phonesInput={phonesInput}
        onPhonesInputChange={setPhonesInput}
      />
    </div>
  );
}
