import { Suspense } from "react";
import { ChevronRightIcon, StoreIcon } from "lucide-react";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { requirePlatformPermission } from "@/modules/auth";
import { TenantRuntimeSettingsCard } from "@/modules/platform-admin/components/TenantRuntimeSettingsCard";
import { getTenantAdminDetail } from "@/modules/platform-admin/queries";

export const instant = false;

async function AdminTenantDetailContent({
  locale,
  tenantId,
}: {
  locale: AppLocale;
  tenantId: string;
}) {
  await requirePlatformPermission(locale, "tenant:read");

  const [detail, t, tDash] = await Promise.all([
    getTenantAdminDetail(tenantId),
    getTranslations({ locale, namespace: "AdminTenants" }),
    getTranslations({ locale, namespace: "Dashboard" }),
  ]);

  if (!detail) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <nav className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          <Link href="/dashboard/p/tenants" className="hover:text-foreground">
            {t("title")}
          </Link>
          <ChevronRightIcon className="size-3.5" />
          <Link
            href="/dashboard/p/tenants/list"
            className="hover:text-foreground"
          >
            {t("existingTenantsCardTitle")}
          </Link>
          <ChevronRightIcon className="size-3.5" />
          <span className="font-medium text-foreground">{detail.name}</span>
        </nav>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              {detail.name}
            </h1>
            {detail.ownerEmail && (
              <p className="mt-0.5 text-sm text-muted-foreground">
                {detail.ownerName} · {detail.ownerEmail}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
            <Badge variant="outline">
              {t("quotaShortDraft", {
                used: detail.usage.draftDemo,
                limit: detail.effectiveQuotas.draftDemo,
              })}
            </Badge>
            <Badge variant="outline">
              {t("quotaShortTrial", {
                used: detail.usage.trial,
                limit: detail.effectiveQuotas.trial,
              })}
            </Badge>
            <Badge variant="secondary">
              {t("quotaShortPaid", {
                used: detail.usage.paid,
                limit: detail.effectiveQuotas.paid,
              })}
            </Badge>
          </div>
        </div>
      </div>

      <TenantRuntimeSettingsCard
        tenantId={detail.id}
        initialOverrides={detail.overrides}
        globalDefaults={detail.globalDefaults}
        initialSharedCustomers={detail.sharedCustomersEnabled}
      />

      <div className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold text-foreground">
          {t("tenantBusinessesHeading")}
        </h2>

        {detail.businesses.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              {t("noBusinesses")}
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {detail.businesses.map((biz) => (
              <Link
                key={biz.id}
                href={`/dashboard/p/tenants/${detail.id}/b/${biz.id}`}
                className="group block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Card
                  size="sm"
                  className="h-full transition-colors group-hover:border-primary/50 group-hover:bg-accent/40"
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
                    <CardDescription className="truncate text-xs">
                      {biz.businessTypeName[locale] ?? biz.businessTypeId} ·{" "}
                      <span className="font-mono">{biz.templateKey}</span>
                    </CardDescription>
                  </CardHeader>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default async function DashboardTenantDetailPage({
  params,
}: {
  params: Promise<{ locale: string; tenantId: string }>;
}) {
  const { locale, tenantId } = await params;
  setRequestLocale(locale);

  return (
    <Suspense fallback={null}>
      <AdminTenantDetailContent
        locale={locale as AppLocale}
        tenantId={tenantId}
      />
    </Suspense>
  );
}
