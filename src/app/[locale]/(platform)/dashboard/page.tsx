import { Suspense } from "react";
import { setRequestLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { getPlatformAccess, listMyMemberships } from "@/modules/access/access";
import { requireAuth } from "@/modules/auth";

export const instant = false;

async function DashboardEntryRedirect({ locale }: { locale: string }) {
  await requireAuth(locale);
  const memberships = await listMyMemberships();

  if (memberships?.platform) {
    const [canReadTenants, canManageTemplates, canManageRoles, canManageStaff] =
      await Promise.all([
        getPlatformAccess("tenant:read"),
        getPlatformAccess("template:manage"),
        getPlatformAccess("role:manage"),
        getPlatformAccess("staff:manage"),
      ]);

    if (canReadTenants) redirect({ href: "/dashboard/p/tenants", locale });
    if (canManageTemplates) redirect({ href: "/dashboard/p/demos", locale });
    if (canManageRoles) redirect({ href: "/dashboard/p/roles", locale });
    if (canManageStaff) redirect({ href: "/dashboard/p/staff", locale });
  }

  if (memberships && memberships.tenants.length > 0) {
    redirect({ href: "/dashboard/t", locale });
  }

  redirect({ href: "/onboarding", locale });
  return null;
}

export default async function DashboardRootPage({
  params,
}: PageProps<"/[locale]/dashboard">) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <Suspense fallback={null}>
      <DashboardEntryRedirect locale={locale} />
    </Suspense>
  );
}
