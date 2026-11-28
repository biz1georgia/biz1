import { Suspense } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { setRequestLocale } from "next-intl/server";
import { getTranslations } from "next-intl/server";
import {
  listAccessibleBusinesses,
  listMyMemberships,
} from "@/modules/access/access";
import { requireAuth } from "@/modules/auth";

export const instant = false;

async function DashboardOverviewContent({ locale }: { locale: string }) {
  await requireAuth(locale);
  const [memberships, t] = await Promise.all([
    listMyMemberships(),
    getTranslations({ locale, namespace: "Dashboard" }),
  ]);
  const tenantGroups = await Promise.all(
    (memberships?.tenants ?? []).map(async (membership) => ({
      name: membership.tenantName,
      businesses:
        (await listAccessibleBusinesses(membership.tenantId)) ?? [],
    }))
  );

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          {t("overviewTitle")}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("overviewDescription")}
        </p>
      </div>

      {tenantGroups.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            {t("noTenantWorkspaces")}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {tenantGroups.map((group) => (
            <Card key={group.name}>
              <CardHeader>
                <CardTitle className="text-base">{group.name}</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                {group.businesses.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    {t("noAccessibleBusinesses")}
                  </p>
                ) : (
                  group.businesses.map((business) => (
                    <p
                      key={business.id}
                      className="font-mono text-sm text-foreground"
                    >
                      {business.slug}
                    </p>
                  ))
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default async function DashboardPage({
  params,
}: PageProps<"/[locale]/dashboard">) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <Suspense fallback={null}>
      <DashboardOverviewContent locale={locale} />
    </Suspense>
  );
}
