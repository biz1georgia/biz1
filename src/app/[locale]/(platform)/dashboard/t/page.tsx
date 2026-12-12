import { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Card, CardContent } from "@/components/ui/card";
import {
  getTenantAccess,
  listMyMemberships,
} from "@/modules/access/access";
import { requireAuth } from "@/modules/auth";
import { getTenantDashboardData } from "@/modules/websites";
import { TenantOverview } from "@/modules/websites/components/TenantOverview";

export const instant = false;

async function DashboardOverviewContent({ locale }: { locale: string }) {
  await requireAuth(locale);
  const [memberships, t] = await Promise.all([
    listMyMemberships(),
    getTranslations({ locale, namespace: "Dashboard" }),
  ]);

  const tenantSections = (
    await Promise.all(
      (memberships?.tenants ?? []).map(async (membership) => {
        const [data, canCreate] = await Promise.all([
          getTenantDashboardData(membership.tenantId),
          getTenantAccess("business:create", {
            tenantId: membership.tenantId,
          }),
        ]);
        if (!data) return null;
        return {
          tenantId: membership.tenantId,
          tenantName: membership.tenantName,
          data,
          canCreateBusiness: Boolean(canCreate),
        };
      })
    )
  ).filter((section): section is NonNullable<typeof section> => section !== null);

  if (tenantSections.length === 1) {
    const single = tenantSections[0];
    return (
      <TenantOverview
        data={single.data}
        canCreateBusiness={single.canCreateBusiness}
      />
    );
  }

  if (tenantSections.length > 1) {
    return (
      <div className="flex flex-col gap-8">
        {tenantSections.map((section) => (
          <TenantOverview
            key={section.tenantId}
            data={section.data}
            canCreateBusiness={section.canCreateBusiness}
            workspaceName={section.tenantName}
          />
        ))}
      </div>
    );
  }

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

      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          {t("noTenantWorkspaces")}
        </CardContent>
      </Card>
    </div>
  );
}

export default async function TenantDashboardPage({
  params,
}: PageProps<"/[locale]/dashboard/t">) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <Suspense fallback={null}>
      <DashboardOverviewContent locale={locale} />
    </Suspense>
  );
}
