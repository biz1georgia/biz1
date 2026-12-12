import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getPlatformAccess } from "@/modules/access/access";
import { AdminRbacMatrix } from "@/modules/access/components/AdminRbacMatrix";
import {
  listAdminScopeTargets,
  listPermissionsByScope,
  listRolesWithPermissions,
  listUserScopes,
} from "@/modules/access/rbac-queries";
import { requireAuth } from "@/modules/auth";

export const instant = false;

interface RolesPageSearchParams {
  scope?: string;
  tenantId?: string;
  businessId?: string;
  createRole?: string;
  returnTo?: string;
}

async function RolesPageContent({
  locale,
  searchParams,
}: {
  locale: string;
  searchParams: RolesPageSearchParams;
}) {
  await requireAuth(locale);
  const access = await getPlatformAccess("role:manage");
  if (!access) notFound();

  const [t, scopes, targets] = await Promise.all([
    getTranslations({ locale, namespace: "Rbac" }),
    listUserScopes(),
    listAdminScopeTargets(),
  ]);

  const requestedScope = searchParams.scope?.trim();
  const activeScope =
    scopes.find((s) => s.key === requestedScope)?.key ??
    scopes[0]?.key ??
    "platform";

  const selectedTenantId =
    activeScope === "tenant"
      ? (targets.tenants.find((item) => item.id === searchParams.tenantId)
          ?.id ??
        targets.tenants[0]?.id ??
        null)
      : null;

  const selectedBusinessId =
    activeScope === "business"
      ? (targets.businesses.find((item) => item.id === searchParams.businessId)
          ?.id ??
        targets.businesses[0]?.id ??
        null)
      : null;

  const [permissions, roles] = await Promise.all([
    listPermissionsByScope(activeScope),
    listRolesWithPermissions({
      scopeKey: activeScope,
      tenantId: selectedTenantId,
      businessId: selectedBusinessId,
    }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          {t("pageTitle")}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("pageDescription")}
        </p>
      </div>

      <AdminRbacMatrix
        scopes={scopes}
        activeScope={activeScope}
        permissions={permissions}
        roles={roles}
        tenants={targets.tenants}
        businesses={targets.businesses}
        selectedTenantId={selectedTenantId}
        selectedBusinessId={selectedBusinessId}
        locale={locale}
        autoOpenCreateRole={searchParams.createRole === "1"}
        returnTo={
          searchParams.returnTo?.startsWith("/dashboard")
            ? searchParams.returnTo
            : null
        }
      />
    </div>
  );
}

export default async function PlatformRolesPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<RolesPageSearchParams>;
}) {
  const [{ locale }, resolvedSearchParams] = await Promise.all([
    params,
    searchParams,
  ]);
  setRequestLocale(locale);

  return (
    <Suspense fallback={null}>
      <RolesPageContent locale={locale} searchParams={resolvedSearchParams} />
    </Suspense>
  );
}
