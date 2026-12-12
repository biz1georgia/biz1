import { Suspense, type ReactNode } from "react";
import { redirect } from "@/i18n/navigation";
import { DashboardShell } from "@/components/dashboard-shell/DashboardShell";
import {
  getPlatformAccess,
  getTenantAccess,
  listAccessibleBusinesses,
  listMyMemberships,
} from "@/modules/access/access";
import { doesUserRequirePasswordChange } from "@/modules/access/staff-queries";
import { requireAuth } from "@/modules/auth";

export const instant = false;

async function DashboardGuard({
  locale,
  children,
}: {
  locale: string;
  children: ReactNode;
}) {
  const current = await requireAuth(locale);
  if (current.context.type !== "platform") {
    redirect({ href: "/signin", locale });
  }

  if (await doesUserRequirePasswordChange(current.user.id)) {
    redirect({ href: "/change-password", locale });
  }

  const memberships = await listMyMemberships();
  if (
    !memberships ||
    (!memberships.platform && memberships.tenants.length === 0)
  ) {
    redirect({ href: "/onboarding", locale });
  }
  const resolvedMemberships = memberships!;

  const [
    canReadTenants,
    canManageTemplates,
    canManageRoles,
    canManagePlatformStaff,
    tenantStaffAccessList,
    tenants,
  ] = await Promise.all([
    getPlatformAccess("tenant:read"),
    getPlatformAccess("template:manage"),
    getPlatformAccess("role:manage"),
    getPlatformAccess("staff:manage"),
    Promise.all(
      resolvedMemberships.tenants.map((membership) =>
        getTenantAccess("staff:manage", { tenantId: membership.tenantId })
      )
    ),
    Promise.all(
      resolvedMemberships.tenants.map(async (membership) => ({
        tenantId: membership.tenantId,
        tenantName: membership.tenantName,
        businesses: await Promise.all(
          ((await listAccessibleBusinesses(membership.tenantId)) ?? []).map(
            async (business) => {
              const [canEditWebsite, canManageStaff] = await Promise.all([
                getTenantAccess("business:update", {
                  businessId: business.id,
                }),
                getTenantAccess("staff:manage", {
                  businessId: business.id,
                }),
              ]);
              return {
                ...business,
                canEditWebsite: Boolean(canEditWebsite),
                canManageStaff: Boolean(canManageStaff),
              };
            }
          )
        ),
      }))
    ),
  ]);

  const canManageTenantTeam = tenantStaffAccessList.some(Boolean);

  return (
    <DashboardShell
      context="platform"
      user={{
        name: current.user.name,
        email: current.user.email,
      }}
      canReadTenants={Boolean(canReadTenants)}
      canManageTemplates={Boolean(canManageTemplates)}
      canManageRoles={Boolean(canManageRoles)}
      canManagePlatformStaff={Boolean(canManagePlatformStaff)}
      canManageTenantTeam={canManageTenantTeam}
      tenants={tenants}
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
