import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getTenantAccess } from "@/modules/access/access";
import { ScopedRolesManager } from "@/modules/access/components/ScopedRolesManager";
import {
  listPermissionsByScope,
  listRolesWithPermissions,
} from "@/modules/access/rbac-queries";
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

  const [t, tRbac, permissions, roles] = await Promise.all([
    getTranslations({ locale, namespace: "TenantDashboard" }),
    getTranslations({ locale, namespace: "Rbac" }),
    listPermissionsByScope("business"),
    listRolesWithPermissions({ scopeKey: "business", businessId }),
  ]);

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

      <Tabs defaultValue="roles" className="flex flex-col gap-4">
        <TabsList className="w-fit">
          <TabsTrigger value="roles">{tRbac("rolesTab")}</TabsTrigger>
          <TabsTrigger value="members">{tRbac("membersTab")}</TabsTrigger>
        </TabsList>

        <TabsContent value="roles" className="mt-0">
          <ScopedRolesManager
            scopeKey="business"
            businessId={businessId}
            permissions={permissions}
            initialRoles={roles}
            locale={locale}
          />
        </TabsContent>

        <TabsContent value="members" className="mt-0">
          <Card>
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              {t("usersEmpty")}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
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
