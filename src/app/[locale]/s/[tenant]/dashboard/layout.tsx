import { Suspense, type ReactNode } from "react";
import { notFound } from "next/navigation";
import { redirect } from "@/i18n/navigation";
import { DashboardShell } from "@/components/dashboard-shell/DashboardShell";
import { getMyBusinessMembership } from "@/modules/access/access";
import { doesUserRequirePasswordChange } from "@/modules/access/staff-queries";
import { requireAuth } from "@/modules/auth";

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
  const [current, membership] = await Promise.all([
    requireAuth(locale),
    getMyBusinessMembership(),
  ]);
  if (
    current.context.type !== "business" ||
    !membership ||
    membership.slug !== tenant.trim().toLowerCase()
  ) {
    notFound();
  }

  if (await doesUserRequirePasswordChange(current.user.id)) {
    redirect({ href: "/change-password", locale });
  }

  return (
    <DashboardShell
      context="business"
      user={{
        name: current.user.name,
        email: current.user.email,
      }}
      businessSlug={membership.slug}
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
