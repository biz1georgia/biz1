import { Suspense, type ReactNode } from "react";
import { DashboardShell } from "@/components/dashboard-shell/DashboardShell";
import { requireBusinessUser } from "@/modules/business-users";

export const instant = false;

async function BusinessDashboardGuard({
  locale,
  tenant,
  children,
}: {
  locale: string;
  tenant: string;
  children: ReactNode;
}) {
  const viewer = await requireBusinessUser(locale, tenant);

  return (
    <DashboardShell
      user={{
        name: viewer.name,
        email: viewer.email,
        userType: "businessUser",
        businessSlug: tenant.trim().toLowerCase(),
      }}
    >
      {children}
    </DashboardShell>
  );
}

export default async function BusinessDashboardLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string; tenant: string }>;
}) {
  const { locale, tenant } = await params;

  return (
    <Suspense fallback={null}>
      <BusinessDashboardGuard locale={locale} tenant={tenant}>
        {children}
      </BusinessDashboardGuard>
    </Suspense>
  );
}
