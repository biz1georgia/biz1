"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import {
  CheckIcon,
  ExternalLinkIcon,
  GlobeIcon,
  Loader2Icon,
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
import { RequestTrialDialog } from "@/modules/plugins/components/RequestTrialDialog";
import { TourContentEditor } from "@/modules/tours/components/TourContentEditor";
import { isTourSiteContent } from "@/modules/tours/schemas";
import { deleteBusinessAction, saveBusinessWebsiteAction } from "../actions";
import {
  parseAnyWebsiteContent,
  type AnyWebsiteContent,
} from "../content-union";
import type { OwnedBusinessDetail } from "../queries";
import { websiteSlugSchema } from "../schemas";
import {
  buildDraftSubdomainUrl,
  buildSubdomainUrl,
  getDisplayHostSuffix,
} from "../urls";
import { RestaurantContentEditor } from "./RestaurantContentEditor";

interface TenantWebsiteEditorProps {
  business: OwnedBusinessDetail;
}

const AUTO_SAVE_DELAY_MS = 1500;

function buildPayload(
  content: AnyWebsiteContent,
  phonesInput: string
): AnyWebsiteContent {
  const phones = phonesInput
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  return {
    ...content,
    shared: { ...content.shared, phones },
  } as AnyWebsiteContent;
}

export function TenantWebsiteEditor({ business }: TenantWebsiteEditorProps) {
  const appLocale = useLocale() as AppLocale;
  const router = useRouter();
  const t = useTranslations("TenantDashboard");
  const tDash = useTranslations("Dashboard");

  const [editLocale, setEditLocale] = useState<AppLocale>(appLocale);
  const [slug, setSlug] = useState(business.slug);
  const [committedSlug, setCommittedSlug] = useState(business.slug);
  const [slugError, setSlugError] = useState<string | null>(null);
  const [status, setStatus] = useState<"draft" | "published">(business.status);
  const [hasUnpublishedChanges, setHasUnpublishedChanges] = useState(
    business.hasUnpublishedChanges
  );
  const [previewToken, setPreviewToken] = useState(business.previewToken);
  const [content, setContent] = useState<AnyWebsiteContent>(business.content);
  const [phonesInput, setPhonesInput] = useState(
    business.content.shared.phones.join(", ")
  );
  const [autoSaveState, setAutoSaveState] = useState<
    "idle" | "saving" | "saved"
  >("idle");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [trialDialogOpen, setTrialDialogOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const [lastSavedContentJson, setLastSavedContentJson] = useState(() =>
    JSON.stringify(business.content)
  );
  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentPayload = buildPayload(content, phonesInput);
  const currentContentJson = JSON.stringify(currentPayload);
  const isContentDirty = currentContentJson !== lastSavedContentJson;
  const isSlugDirty = slug !== committedSlug;
  const isDirty = isContentDirty || isSlugDirty;

  // Draft exists when never published, when server has unpublished draft, or user has local edits
  const hasActiveDraft =
    status === "draft" || hasUnpublishedChanges || isDirty;

  const persistDraft = useCallback(
    async (
      targetSlug: string,
      payload: AnyWebsiteContent,
      options?: { silent?: boolean }
    ): Promise<{ slug: string; previewToken: string } | null> => {
      const parsedSlug = websiteSlugSchema.safeParse(targetSlug);
      if (!parsedSlug.success) {
        const code =
          parsedSlug.error.issues[0]?.message ?? "invalid_slug_format";
        setSlugError(
          t(
            `errors.${code === "reserved_slug" ? "reserved_slug" : "invalid_slug_format"}`
          )
        );
        if (!options?.silent) {
          toast.error(
            t(
              `errors.${code === "reserved_slug" ? "reserved_slug" : "invalid_slug_format"}`
            )
          );
        }
        return null;
      }

      const validated = parseAnyWebsiteContent(payload);
      if (!validated.success) {
        if (!options?.silent) {
          toast.error(t("errors.generic"));
        }
        return null;
      }

      setSlugError(null);
      setAutoSaveState("saving");

      const result = await saveBusinessWebsiteAction({
        businessId: business.id,
        slug: parsedSlug.data,
        content: validated.data,
        mode: "draft",
      });

      if (!result.ok) {
        setAutoSaveState("idle");
        const errorKey =
          result.error === "invalid_slug_format" ||
          result.error === "reserved_slug" ||
          result.error === "slug_taken" ||
          result.error === "trial_quota_exceeded" ||
          result.error === "paid_quota_exceeded"
            ? result.error
            : "generic";
        if (
          errorKey === "invalid_slug_format" ||
          errorKey === "reserved_slug" ||
          errorKey === "slug_taken"
        ) {
          setSlugError(t(`errors.${errorKey}`));
        }
        if (!options?.silent) {
          toast.error(t(`errors.${errorKey}`));
        }
        return null;
      }

      setLastSavedContentJson(JSON.stringify(validated.data));
      setSlug(result.data.slug);
      setCommittedSlug(result.data.slug);
      setStatus(result.data.status);
      setHasUnpublishedChanges(result.data.hasUnpublishedChanges);
      setPreviewToken(result.data.previewToken);
      setAutoSaveState("saved");
      return {
        slug: result.data.slug,
        previewToken: result.data.previewToken,
      };
    },
    [business.id, t]
  );

  // Debounced auto-save for content edits (slug saves on blur so typing isn't interrupted)
  useEffect(() => {
    if (!isContentDirty) return;

    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }

    autoSaveTimerRef.current = setTimeout(() => {
      void persistDraft(committedSlug, buildPayload(content, phonesInput), {
        silent: true,
      });
    }, AUTO_SAVE_DELAY_MS);

    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, [committedSlug, content, isContentDirty, persistDraft, phonesInput]);

  const handleSlugBlur = () => {
    if (slug === committedSlug) {
      setSlugError(null);
      return;
    }
    void persistDraft(slug, buildPayload(content, phonesInput), {
      silent: true,
    });
  };

  const handlePreviewDraft = () => {
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }

    if (!isDirty && previewToken) {
      window.open(
        buildDraftSubdomainUrl(committedSlug, editLocale, previewToken),
        "_blank",
        "noopener,noreferrer"
      );
      return;
    }

    const previewWindow = window.open("", "_blank");
    startTransition(async () => {
      const saved = await persistDraft(
        slug,
        buildPayload(content, phonesInput),
        { silent: false }
      );
      if (!saved) {
        previewWindow?.close();
        return;
      }

      const targetUrl = buildDraftSubdomainUrl(
        saved.slug,
        editLocale,
        saved.previewToken
      );
      if (previewWindow) {
        previewWindow.location.href = targetUrl;
      } else {
        window.open(targetUrl, "_blank", "noopener,noreferrer");
      }
    });
  };

  const handlePublish = () => {
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }

    const payload = buildPayload(content, phonesInput);
    const validated = parseAnyWebsiteContent(payload);
    if (!validated.success) {
      toast.error(t("errors.generic"));
      return;
    }

    startTransition(async () => {
      const result = await saveBusinessWebsiteAction({
        businessId: business.id,
        slug,
        content: validated.data,
        mode: "publish",
      });

      if (!result.ok) {
        if (result.error === "publish_entitlement_required") {
          setTrialDialogOpen(true);
          return;
        }
        const errorKey =
          result.error === "invalid_slug_format" ||
          result.error === "reserved_slug" ||
          result.error === "slug_taken" ||
          result.error === "trial_quota_exceeded" ||
          result.error === "paid_quota_exceeded"
            ? result.error
            : "generic";
        if (
          errorKey === "invalid_slug_format" ||
          errorKey === "reserved_slug" ||
          errorKey === "slug_taken"
        ) {
          setSlugError(t(`errors.${errorKey}`));
        }
        toast.error(t(`errors.${errorKey}`));
        return;
      }

      setLastSavedContentJson(JSON.stringify(validated.data));
      setSlugError(null);
      setSlug(result.data.slug);
      setCommittedSlug(result.data.slug);
      setStatus("published");
      setHasUnpublishedChanges(false);
      setPreviewToken(result.data.previewToken);
      setContent(validated.data);
      setAutoSaveState("idle");
      toast.success(t("published"));
      router.refresh();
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

  const liveSiteUrl = buildSubdomainUrl(committedSlug, editLocale);
  const hostSuffix = getDisplayHostSuffix();

  return (
    <div className="flex flex-col gap-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            {t("manageWebsite")}
          </h1>

          {status === "published" && (
            <Badge variant="default">{tDash("statusPublishedShort")}</Badge>
          )}

          {hasActiveDraft && (
            <Badge variant="outline">{tDash("statusDraftShort")}</Badge>
          )}

          {hasActiveDraft && autoSaveState === "saving" && (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <Loader2Icon className="size-3 animate-spin" />
              {t("autoSaving")}
            </span>
          )}

          {hasActiveDraft && autoSaveState === "saved" && !isDirty && (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <CheckIcon className="size-3" />
              {t("draftSaved")}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {status === "published" && !hasUnpublishedChanges && (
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

          {hasActiveDraft && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={isPending}
              onClick={handlePreviewDraft}
              className="gap-1.5"
            >
              <span>{t("previewDraft")}</span>
              <ExternalLinkIcon className="size-3.5" />
            </Button>
          )}

          {hasActiveDraft && (
            <Button
              type="button"
              size="sm"
              disabled={isPending}
              onClick={handlePublish}
              className="gap-1.5"
            >
              <GlobeIcon className="size-3.5" />
              <span>{isPending ? t("saving") : t("publish")}</span>
            </Button>
          )}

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

      {/* Subdomain Slug Field (saves on blur) */}
      <Card size="sm">
        <CardContent className="flex flex-col gap-2">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:gap-4">
            <div className="flex flex-1 flex-col gap-1.5">
              <Label htmlFor="tenant-slug">{t("slugLabel")}</Label>
              <Input
                id="tenant-slug"
                value={slug}
                onChange={(e) => {
                  setSlugError(null);
                  setSlug(
                    e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "")
                  );
                }}
                onBlur={handleSlugBlur}
                maxLength={48}
              />
            </div>
            <p className="pb-1.5 font-mono text-xs text-muted-foreground">
              {slug || "..."}.{hostSuffix}
            </p>
          </div>
          {slugError && (
            <p className="text-xs text-destructive">{slugError}</p>
          )}
        </CardContent>
      </Card>

      {/* Polymorphic Content Editor */}
      {isTourSiteContent(content) ? (
        <TourContentEditor
          businessId={business.id}
          editLocale={editLocale}
          onEditLocaleChange={setEditLocale}
          content={content}
          onContentChange={(updater) =>
            setContent((prev) =>
              isTourSiteContent(prev) ? updater(prev) : prev
            )
          }
          phonesInput={phonesInput}
          onPhonesInputChange={setPhonesInput}
        />
      ) : (
        <RestaurantContentEditor
          slug={committedSlug}
          editLocale={editLocale}
          onEditLocaleChange={setEditLocale}
          content={content}
          onContentChange={(updater) =>
            setContent((prev) =>
              isTourSiteContent(prev) ? prev : updater(prev)
            )
          }
          phonesInput={phonesInput}
          onPhonesInputChange={setPhonesInput}
        />
      )}

      <RequestTrialDialog
        open={trialDialogOpen}
        onOpenChange={setTrialDialogOpen}
        businessId={business.id}
        pluginKey="website"
        pluginLabel={t("manageWebsite")}
      />
    </div>
  );
}
