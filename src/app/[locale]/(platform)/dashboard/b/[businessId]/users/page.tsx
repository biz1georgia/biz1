import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getTenantAccess } from "@/modules/access/access";
import { BusinessUsersManager } from "@/modules/access/components/BusinessUsersManager";
import {
  listPermissionsByScope,
  listRolesWithPermissions,
} from "@/modules/access/rbac-queries";
import { listBusinessUsersData } from "@/modules/access/staff-queries";
import { requireAuth } from "@/modules/auth";

export const instant = false;

async function BusinessUsersContent({
  locale,
  businessId,
}: {
  locale: string;
  businessId: string;
}) {
  await requireAuth(locale);
  const access = await getTenantAccess("staff:manage", { businessId });
  if (!access) notFound();

  const [t, usersData, permissions, rolesWithPermissions] = await Promise.all([
    getTranslations({ locale, namespace: "TenantDashboard" }),
    listBusinessUsersData(businessId),
    listPermissionsByScope("business"),
    listRolesWithPermissions({ scopeKey: "business", businessId }),
  ]);

  if (!usersData) notFound();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          {t("usersTitle")}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("usersDescription")}
        </p>
      </div>

      <BusinessUsersManager
        businessId={usersData.businessId}
        businessSlug={usersData.businessSlug}
        staff={usersData.staff}
        customers={usersData.customers}
        businessRoles={usersData.businessRoles}
        invitations={usersData.invitations}
        permissions={permissions}
        rolesWithPermissions={rolesWithPermissions}
        locale={locale}
      />
    </div>
  );
}

export default async function BusinessUsersPage({
  params,
}: {
  params: Promise<{ locale: string; businessId: string }>;
}) {
  const { locale, businessId } = await params;
  setRequestLocale(locale);

  return (
    <Suspense fallback={null}>
      <BusinessUsersContent locale={locale} businessId={businessId} />
    </Suspense>
  );
}
