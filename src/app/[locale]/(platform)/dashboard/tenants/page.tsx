import { Suspense } from "react";
import { setRequestLocale } from "next-intl/server";
import { requireScopedRole } from "@/modules/auth";
import { listTenantsWithBusinesses } from "@/modules/websites";
import { AdminTenantsExplorer } from "@/modules/websites/components/AdminTenantsExplorer";

export const instant = false;

async function AdminTenantsContent({ locale }: { locale: string }) {
  await requireScopedRole(locale, "platformAdmin", ["super_admin"]);
  const tenants = await listTenantsWithBusinesses();

  return <AdminTenantsExplorer tenants={tenants} />;
}

export default async function DashboardTenantsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <Suspense fallback={null}>
      <AdminTenantsContent locale={locale} />
    </Suspense>
  );
}
