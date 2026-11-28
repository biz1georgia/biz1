import { Suspense } from "react";
import { asc, eq } from "drizzle-orm";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { db } from "@/db";
import { business, tenant } from "@/db/schema";
import { requirePlatformPermission } from "@/modules/auth";

export const instant = false;

async function AdminTenantsContent({ locale }: { locale: string }) {
  await requirePlatformPermission(locale, "tenant:read");
  const [rows, t] = await Promise.all([
    db
      .select({
        tenantId: tenant.id,
        tenantName: tenant.name,
        maxBusinesses: tenant.maxBusinesses,
        businessId: business.id,
        businessSlug: business.slug,
      })
      .from(tenant)
      .leftJoin(business, eq(business.tenantId, tenant.id))
      .orderBy(asc(tenant.createdAt), asc(business.createdAt)),
    getTranslations({ locale, namespace: "AdminTenants" }),
  ]);

  const tenantGroups = new Map<
    string,
    {
      id: string;
      name: string;
      maxBusinesses: number;
      businesses: { id: string; slug: string }[];
    }
  >();

  for (const row of rows) {
    let group = tenantGroups.get(row.tenantId);
    if (!group) {
      group = {
        id: row.tenantId,
        name: row.tenantName,
        maxBusinesses: row.maxBusinesses,
        businesses: [],
      };
      tenantGroups.set(group.id, group);
    }
    if (row.businessId && row.businessSlug) {
      group.businesses.push({
        id: row.businessId,
        slug: row.businessSlug,
      });
    }
  }

  const tenants = [...tenantGroups.values()];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          {t("title")}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("description")}
        </p>
      </div>
      {tenants.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            {t("emptyTenants")}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {tenants.map((item) => (
            <Card key={item.id}>
              <CardHeader>
                <CardTitle className="text-base">{item.name}</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-2 text-sm">
                <span className="text-muted-foreground">
                  {item.businesses.length}/{item.maxBusinesses}{" "}
                  {t("businessesQuota")}
                </span>
                {item.businesses.length === 0 ? (
                  <span className="text-muted-foreground">
                    {t("noBusinesses")}
                  </span>
                ) : (
                  item.businesses.map((itemBusiness) => (
                    <span
                      key={itemBusiness.id}
                      className="font-mono text-foreground"
                    >
                      {itemBusiness.slug}
                    </span>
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

export default async function DashboardTenantsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <Suspense fallback={null}>
      <AdminTenantsContent locale={locale} />
    </Suspense>
  );
}
