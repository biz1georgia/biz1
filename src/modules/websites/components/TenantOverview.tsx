"use client";

import { useState, useTransition } from "react";
import {
  CheckIcon,
  ChevronDownIcon,
  ExternalLinkIcon,
  GlobeIcon,
  PlusIcon,
  StoreIcon,
  UsersIcon,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  onCreated,
}: {
  tenantId: string;
  availableTypes: AvailableBusinessTypeOption[];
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
          result.error === "quota_exceeded"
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
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label>{t("businessTypeLabel")}</Label>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                variant="outline"
                className="w-full justify-between"
              />
            }
          >
            <span>{selectedType?.name[locale] ?? selectedType?.id}</span>
            <ChevronDownIcon className="size-4 text-muted-foreground" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-64">
            {availableTypes.map((item) => (
              <DropdownMenuItem
                key={item.id}
                onClick={() => handleSelectType(item.id)}
                className="flex items-center justify-between gap-2"
              >
                <span>{item.name[locale] ?? item.id}</span>
                {item.id === selectedType?.id && (
                  <CheckIcon className="size-3.5" />
                )}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label>{t("templateLabel")}</Label>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                variant="outline"
                className="w-full justify-between"
              />
            }
          >
            <span>
              {selectedTemplate?.name[locale] ?? selectedTemplate?.key}
            </span>
            <ChevronDownIcon className="size-4 text-muted-foreground" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-64">
            {templatesForType.map((tpl) => (
              <DropdownMenuItem
                key={tpl.key}
                onClick={() => setSelectedTemplateKey(tpl.key)}
                className="flex items-center justify-between gap-2"
              >
                <span>{tpl.name[locale] ?? tpl.key}</span>
                {tpl.key === selectedTemplate?.key && (
                  <CheckIcon className="size-3.5" />
                )}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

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

  const canCreateMore =
    canCreateBusiness && data.businesses.length < data.maxBusinesses;
  const hostSuffix = getDisplayHostSuffix();

  const addBusinessDialog = canCreateMore ? (
    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
      <DialogTrigger render={<Button size="sm" className="gap-1.5" />}>
        <PlusIcon className="size-4" />
        <span>{t("addBusinessTitle")}</span>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("addBusinessTitle")}</DialogTitle>
          <DialogDescription>{t("addBusinessDescription")}</DialogDescription>
        </DialogHeader>
        <CreateBusinessForm
          tenantId={data.tenantId}
          availableTypes={data.availableBusinessTypes}
          onCreated={() => setDialogOpen(false)}
        />
      </DialogContent>
    </Dialog>
  ) : null;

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

        <div className="flex items-center gap-2">
          <Badge variant="outline" className="font-mono text-xs">
            {data.businesses.length} / {data.maxBusinesses}
          </Badge>
          {addBusinessDialog}
        </div>
      </div>

      {data.businesses.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
            <div className="flex size-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <StoreIcon className="size-5" />
            </div>
            <div className="max-w-sm space-y-1">
              <p className="text-sm font-medium text-foreground">
                {tDash("noAccessibleBusinesses")}
              </p>
              <p className="text-xs text-muted-foreground">
                {t("addBusinessDescription")}
              </p>
            </div>
            {canCreateMore && (
              <Button
                type="button"
                size="sm"
                onClick={() => setDialogOpen(true)}
                className="gap-1.5"
              >
                <PlusIcon className="size-4" />
                <span>{t("addBusinessTitle")}</span>
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.businesses.map((biz) => {
            const siteUrl = buildSubdomainUrl(biz.slug, locale);

            return (
              <Card key={biz.id} size="sm">
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="flex items-center gap-2 font-mono text-base">
                      <StoreIcon className="size-4 text-muted-foreground" />
                      <span>{biz.slug}</span>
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
                  <CardDescription>
                    {biz.businessTypeName[locale] ?? biz.businessTypeId} ·{" "}
                    <span className="font-mono text-xs">
                      {biz.slug}.{hostSuffix}
                    </span>
                  </CardDescription>
                </CardHeader>

                <CardFooter className="flex flex-wrap items-center gap-2 border-t py-3">
                  <Link
                    href={`/dashboard/b/${biz.id}/website`}
                    className={buttonVariants({
                      size: "xs",
                      className: "gap-1.5",
                    })}
                  >
                    <GlobeIcon className="size-3.5" />
                    <span>{t("manageWebsite")}</span>
                  </Link>

                  <Link
                    href={`/dashboard/b/${biz.id}/users`}
                    className={buttonVariants({
                      variant: "outline",
                      size: "xs",
                      className: "gap-1.5",
                    })}
                  >
                    <UsersIcon className="size-3.5" />
                    <span>{t("manageUsers")}</span>
                  </Link>

                  {biz.status === "published" && !biz.hasUnpublishedChanges && (
                    <a
                      href={siteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={buttonVariants({
                        variant: "ghost",
                        size: "xs",
                        className: "ml-auto gap-1",
                      })}
                    >
                      <span>{t("openSite")}</span>
                      <ExternalLinkIcon className="size-3" />
                    </a>
                  )}
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
