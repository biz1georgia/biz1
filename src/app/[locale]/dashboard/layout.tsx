import { Suspense, type ReactNode } from "react";
import { DashboardShell } from "@/components/dashboard-shell/DashboardShell";
import { requireUserType } from "@/modules/auth";

export const instant = false;

async function DashboardGuard({
  locale,
  children,
}: {
  locale: string;
  children: ReactNode;
}) {
  const current = await requireUserType(locale, [
    "businessOwner",
    "platformAdmin",
  ]);

  return (
    <DashboardShell
      user={{
        name: current.user.name,
        email: current.user.email,
        userType: current.user.userType,
        role: current.user.role,
      }}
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
