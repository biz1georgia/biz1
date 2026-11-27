import { Suspense, type ReactNode } from "react";
import { DashboardShell } from "@/components/dashboard-shell/DashboardShell";
import { requireOnboardedUser } from "@/modules/auth";
import { getTenantDashboardData } from "@/modules/websites";

export const instant = false;

async function DashboardGuard({
  locale,
  children,
}: {
  locale: string;
  children: ReactNode;
}) {
  const current = await requireOnboardedUser(locale);
  const tenantData =
    current.user.userType === "tenant"
      ? await getTenantDashboardData(current.user.id)
      : null;

  return (
    <DashboardShell
      user={{
        name: current.user.name,
        email: current.user.email,
        userType: current.user.userType,
      }}
      businesses={tenantData?.businesses ?? []}
    >
      {children}
    </DashboardShell>
  );
}

export default async function DashboardLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  return (
    <Suspense fallback={null}>
      <DashboardGuard locale={locale}>{children}</DashboardGuard>
    </Suspense>
  );
}
