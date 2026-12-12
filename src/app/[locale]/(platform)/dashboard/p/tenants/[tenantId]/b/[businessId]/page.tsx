import { Suspense } from "react";
import { ChevronRightIcon } from "lucide-react";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { requirePlatformPermission } from "@/modules/auth";
import { BusinessPluginAdminGrid } from "@/modules/platform-admin/components/BusinessPluginAdminGrid";
import { getBusinessAdminDetail } from "@/modules/platform-admin/queries";

export const instant = false;

async function AdminBusinessDetailContent({
  locale,
  tenantId,
  businessId,
}: {
  locale: AppLocale;
  tenantId: string;
  businessId: string;
}) {
  await requirePlatformPermission(locale, "tenant:read");

  const [detail, t, tDash] = await Promise.all([
    getBusinessAdminDetail(tenantId, businessId),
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
          <Link
            href={`/dashboard/p/tenants/${detail.tenantId}`}
            className="hover:text-foreground"
          >
            {detail.tenantName}
          </Link>
          <ChevronRightIcon className="size-3.5" />
          <span className="font-mono font-medium text-foreground">
            {detail.slug}
          </span>
        </nav>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-mono text-xl font-semibold tracking-tight text-foreground">
              {detail.slug}
            </h1>
            <Badge
              variant={detail.status === "published" ? "default" : "outline"}
            >
              {detail.status === "published"
                ? tDash("statusPublishedShort")
                : tDash("statusDraftShort")}
            </Badge>
            <Badge variant="secondary" className="text-xs">
              {detail.businessTypeName[locale] ?? detail.businessTypeId} ·{" "}
              {detail.templateKey}
            </Badge>
          </div>
        </div>
      </div>

      <BusinessPluginAdminGrid detail={detail} />
    </div>
  );
}

export default async function DashboardAdminBusinessDetailPage({
  params,
}: {
  params: Promise<{ locale: string; tenantId: string; businessId: string }>;
}) {
  const { locale, tenantId, businessId } = await params;
  setRequestLocale(locale);

  return (
    <Suspense fallback={null}>
      <AdminBusinessDetailContent
        locale={locale as AppLocale}
        tenantId={tenantId}
        businessId={businessId}
      />
    </Suspense>
  );
}
