import { Suspense } from "react";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { getTenantAccess, listMyMemberships } from "@/modules/access/access";
import { TenantTeamManager } from "@/modules/access/components/TenantTeamManager";
import {
  listPermissionsByScope,
  listRolesWithPermissions,
} from "@/modules/access/rbac-queries";
import { listTenantTeamData } from "@/modules/access/staff-queries";
import { requireAuth } from "@/modules/auth";

export const instant = false;

async function TenantTeamContent({ locale }: { locale: string }) {
  await requireAuth(locale);
  const memberships = await listMyMemberships();
  if (!memberships || memberships.tenants.length === 0) notFound();

  const manageableTenants: { tenantId: string; tenantName: string }[] = [];
  for (const m of memberships.tenants) {
    const access = await getTenantAccess("staff:manage", {
      tenantId: m.tenantId,
    });
    if (access) {
      manageableTenants.push({
        tenantId: m.tenantId,
        tenantName: m.tenantName,
      });
    }
  }

  if (manageableTenants.length === 0) notFound();

  const tenantPermissions = await listPermissionsByScope("tenant");
  const sections = (
    await Promise.all(
      manageableTenants.map(async (item) => {
        const [teamData, rolesWithPerms] = await Promise.all([
          listTenantTeamData(item.tenantId),
          listRolesWithPermissions({
            scopeKey: "tenant",
            tenantId: item.tenantId,
          }),
        ]);
        if (!teamData) return null;
        return { teamData, rolesWithPerms };
      })
    )
  ).filter((s): s is NonNullable<typeof s> => s !== null);

  if (sections.length === 0) notFound();

  return (
    <div className="flex flex-col gap-10">
      {sections.map(({ teamData, rolesWithPerms }) => (
        <TenantTeamManager
          key={teamData.tenantId}
          tenantId={teamData.tenantId}
          tenantName={teamData.tenantName}
          tenantStaff={teamData.tenantStaff}
          businessStaff={teamData.businessStaff}
          businesses={teamData.businesses}
          tenantRoles={teamData.tenantRoles}
          businessRolesByBusinessId={teamData.businessRolesByBusinessId}
          invitations={teamData.invitations}
          tenantPermissions={tenantPermissions}
          tenantRolesWithPermissions={rolesWithPerms}
          locale={locale}
        />
      ))}
    </div>
  );
}

export default async function TenantTeamPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <Suspense fallback={null}>
      <TenantTeamContent locale={locale} />
    </Suspense>
  );
}
