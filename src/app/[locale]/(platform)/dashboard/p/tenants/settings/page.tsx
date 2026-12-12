import { Suspense } from "react";
import { ChevronRightIcon } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { requirePlatformPermission } from "@/modules/auth";
import { TenantDefaultsForm } from "@/modules/platform-admin/components/TenantDefaultsForm";
import { getTenantDefaultsSettings } from "@/modules/platform-admin/queries";

export const instant = false;

async function AdminTenantsSettingsContent({ locale }: { locale: string }) {
  await requirePlatformPermission(locale, "tenant:manage");

  const [settings, t] = await Promise.all([
    getTenantDefaultsSettings(),
    getTranslations({ locale, namespace: "AdminTenants" }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <nav className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Link href="/dashboard/p/tenants" className="hover:text-foreground">
            {t("title")}
          </Link>
          <ChevronRightIcon className="size-3.5" />
          <span className="font-medium text-foreground">
            {t("tenantsSettingsCardTitle")}
          </span>
        </nav>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          {t("tenantsSettingsCardTitle")}
        </h1>
      </div>

      <TenantDefaultsForm initialSettings={settings} />
    </div>
  );
}

export default async function DashboardTenantsSettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <Suspense fallback={null}>
      <AdminTenantsSettingsContent locale={locale} />
    </Suspense>
  );
}
