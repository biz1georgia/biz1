"use client";

import { useMemo, useState, useTransition } from "react";
import {
  ExternalLinkIcon,
  PlusIcon,
  StoreIcon,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Link, useRouter } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { createBusinessAction } from "../actions";
import type {
  AvailableBusinessTypeOption,
  TenantDashboardData,
} from "../queries";
import { buildSubdomainUrl, getDisplayHostSuffix } from "../urls";

interface TenantOverviewProps {
  data: TenantDashboardData;
  canCreateBusiness?: boolean;
  workspaceName?: string;
}

function CreateBusinessForm({
  tenantId,
  availableTypes,
  existingCountByType,
  onCreated,
}: {
  tenantId: string;
  availableTypes: AvailableBusinessTypeOption[];
  existingCountByType: Record<string, number>;
  onCreated?: () => void;
}) {
  const locale = useLocale() as AppLocale;
  const router = useRouter();
  const t = useTranslations("TenantDashboard");
  const [selectedTypeId, setSelectedTypeId] = useState(
    availableTypes[0]?.id ?? ""
  );
  const [selectedTemplateKey, setSelectedTemplateKey] = useState(
    availableTypes[0]?.templates[0]?.key ?? ""
  );
  const [slug, setSlug] = useState("");
  const [isPending, startTransition] = useTransition();

  const selectedType =
    availableTypes.find((item) => item.id === selectedTypeId) ??
    availableTypes[0];
  const templatesForType = selectedType?.templates ?? [];
  const selectedTemplate =
    templatesForType.find((tpl) => tpl.key === selectedTemplateKey) ??
    templatesForType[0];

  const handleSelectType = (typeId: string) => {
    setSelectedTypeId(typeId);
    const nextType = availableTypes.find((item) => item.id === typeId);
    setSelectedTemplateKey(nextType?.templates[0]?.key ?? "");
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedType || !selectedTemplate) return;

    startTransition(async () => {
      const result = await createBusinessAction({
        tenantId,
        businessTypeId: selectedType.id,
        templateKey: selectedTemplate.key,
        slug,
      });

      if (!result.ok) {
        const errorKey =
          result.error === "invalid_slug_format" ||
          result.error === "reserved_slug" ||
          result.error === "slug_taken" ||
          result.error === "draft_quota_exceeded"
            ? result.error
            : "generic";
        toast.error(t(`errors.${errorKey}`));
        return;
      }

      toast.success(t("created"));
      onCreated?.();
      router.push(`/dashboard/b/${result.data.id}/website`);
      router.refresh();
    });
  };

  if (availableTypes.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">{t("noAvailableTypes")}</p>
    );
  }

  const previewSlug = slug.trim().toLowerCase() || "your-name";
  const hostSuffix = getDisplayHostSuffix();

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      {/* Step 1: Business Type (always selectable, duplicates allowed) */}
      <div className="flex flex-col gap-2">
        <Label>{t("businessTypeLabel")}</Label>
        <RadioGroup
          value={selectedType?.id ?? ""}
          onValueChange={(value) => handleSelectType(String(value))}
          className="grid gap-2"
        >
          {availableTypes.map((item) => {
            const radioId = `biz-type-${item.id}`;
            const isSelected = item.id === selectedType?.id;
            const existingCount = existingCountByType[item.id] ?? 0;

            return (
              <Label
                key={item.id}
                htmlFor={radioId}
                className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors ${
                  isSelected
                    ? "border-primary bg-primary/5"
                    : "border-border hover:bg-muted/40"
                }`}
              >
                <RadioGroupItem
                  id={radioId}
                  value={item.id}
                  className="mt-0.5"
                />
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-medium text-foreground">
                      {item.name[locale] ?? item.id}
                    </span>
                    {existingCount > 0 && (
                      <Badge variant="secondary" className="text-[10px]">
                        {t("existingTypeCountBadge", { count: existingCount })}
                      </Badge>
                    )}
                  </div>
                  <span className="text-xs font-normal text-muted-foreground">
                    {item.description[locale] ?? ""}
                  </span>
                </div>
              </Label>
            );
          })}
        </RadioGroup>
      </div>

      {/* Step 2: Website Template */}
      <div className="flex flex-col gap-2">
        <Label>{t("templateLabel")}</Label>
        <RadioGroup
          value={selectedTemplate?.key ?? ""}
          onValueChange={(value) => setSelectedTemplateKey(String(value))}
          className="grid gap-2"
        >
          {templatesForType.map((tpl) => {
            const tplId = `biz-tpl-${tpl.key}`;
            const isSelected = tpl.key === selectedTemplate?.key;
            const demoUrl = buildSubdomainUrl(tpl.demoSlug, locale);

            return (
              <div
                key={tpl.key}
                className={`flex items-center justify-between gap-2 rounded-lg border p-2.5 transition-colors ${
                  isSelected
                    ? "border-primary bg-primary/5"
                    : "border-border hover:bg-muted/40"
                }`}
              >
                <Label
                  htmlFor={tplId}
                  className="flex flex-1 cursor-pointer items-center gap-2.5"
                >
                  <RadioGroupItem id={tplId} value={tpl.key} />
                  <span className="text-sm font-medium text-foreground">
                    {tpl.name[locale] ?? tpl.key}
                  </span>
                </Label>
                <a
                  href={demoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                >
                  <span>{t("previewTemplateDemo")}</span>
                  <ExternalLinkIcon className="size-3" />
                </a>
              </div>
            );
          })}
        </RadioGroup>
      </div>

      {/* Step 3: Subdomain Name */}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="new-business-slug">{t("slugLabel")}</Label>
        <Input
          id="new-business-slug"
          value={slug}
          onChange={(e) =>
            setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))
          }
          placeholder={t("slugPlaceholder")}
          maxLength={48}
          required
        />
        <p className="font-mono text-xs text-muted-foreground">
          {previewSlug}.{hostSuffix}
        </p>
        <p className="text-xs text-muted-foreground">{t("slugHint")}</p>
      </div>

      <p className="rounded-lg border border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
        {t("draftDemoFlowNotice")}
      </p>

      <Button type="submit" disabled={isPending} className="w-full gap-1.5">
        <PlusIcon className="size-4" />
        <span>{isPending ? t("creating") : t("createButton")}</span>
      </Button>
    </form>
  );
}

export function TenantOverview({
  data,
  canCreateBusiness = true,
  workspaceName,
}: TenantOverviewProps) {
  const locale = useLocale() as AppLocale;
  const t = useTranslations("TenantDashboard");
  const tDash = useTranslations("Dashboard");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogSession, setDialogSession] = useState(0);

  const isDraftQuotaFull = data.usage.draftDemo >= data.quotas.draftDemo;
  const hostSuffix = getDisplayHostSuffix();

  const existingCountByType = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const biz of data.businesses) {
      counts[biz.businessTypeId] = (counts[biz.businessTypeId] ?? 0) + 1;
    }
    return counts;
  }, [data.businesses]);

  const handleOpenAddDialog = () => {
    if (isDraftQuotaFull) {
      toast.error(t("errors.draft_quota_exceeded"));
      return;
    }
    setDialogSession((prev) => prev + 1);
    setDialogOpen(true);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            {workspaceName ?? t("overviewTitle")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("overviewDescription")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
          <Badge variant="outline">
            {t("quotaDraftsBadge", {
              used: data.usage.draftDemo,
              limit: data.quotas.draftDemo,
            })}
          </Badge>
          {data.usage.trial > 0 && (
            <Badge variant="outline">
              {t("quotaTrialBadge", {
                used: data.usage.trial,
                limit: data.quotas.trial,
              })}
            </Badge>
          )}
          <Badge variant="secondary">
            {t("quotaLiveBadge", {
              used: data.usage.paid,
              limit: data.quotas.paid,
            })}
          </Badge>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {canCreateBusiness && (
          <Button
            type="button"
            variant="outline"
            onClick={handleOpenAddDialog}
            className="flex h-auto min-h-28 flex-col items-center justify-center gap-2 rounded-xl border-dashed p-5 text-center"
          >
            <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <PlusIcon className="size-4" />
            </span>
            <span className="text-sm font-semibold text-foreground">
              {t("addBusinessTitle")}
            </span>
            <span className="font-mono text-xs text-muted-foreground">
              {t("quotaDraftsBadge", {
                used: data.usage.draftDemo,
                limit: data.quotas.draftDemo,
              })}
            </span>
          </Button>
        )}

        {data.businesses.map((biz) => (
          <Link
            key={biz.id}
            href={`/dashboard/b/${biz.id}/website`}
            className="group block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Card
              size="sm"
              className="h-full min-h-28 justify-center transition-colors group-hover:border-primary/50 group-hover:bg-accent/40"
            >
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2 font-mono text-base">
                    <StoreIcon className="size-4 text-muted-foreground" />
                    <span className="truncate">{biz.slug}</span>
                  </CardTitle>
                  <Badge
                    variant={
                      biz.status === "published" ? "default" : "outline"
                    }
                    className="text-[11px]"
                  >
                    {biz.status === "published"
                      ? tDash("statusPublishedShort")
                      : tDash("statusDraftShort")}
                  </Badge>
                </div>
                <CardDescription className="truncate">
                  {biz.businessTypeName[locale] ?? biz.businessTypeId} ·{" "}
                  <span className="font-mono text-xs">
                    {biz.slug}.{hostSuffix}
                  </span>
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>
        ))}

        {!canCreateBusiness && data.businesses.length === 0 && (
          <Card className="sm:col-span-2 lg:col-span-3">
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              {tDash("noAccessibleBusinesses")}
            </CardContent>
          </Card>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("addBusinessTitle")}</DialogTitle>
            <DialogDescription>{t("addBusinessDescription")}</DialogDescription>
          </DialogHeader>
          <CreateBusinessForm
            key={dialogSession}
            tenantId={data.tenantId}
            availableTypes={data.availableBusinessTypes}
            existingCountByType={existingCountByType}
            onCreated={() => setDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
