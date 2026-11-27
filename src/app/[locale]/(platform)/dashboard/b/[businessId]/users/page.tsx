import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Card, CardContent } from "@/components/ui/card";
import { requireScopedRole } from "@/modules/auth";
import { getTenantBusinessById } from "@/modules/websites";

export const instant = false;

async function BusinessUsersContent({
  locale,
  businessId,
}: {
  locale: string;
  businessId: string;
}) {
  const current = await requireScopedRole(locale, "tenant", ["owner"]);
  const business = await getTenantBusinessById(current.user.id, businessId);

  if (!business) {
    notFound();
  }

  const t = await getTranslations({ locale, namespace: "TenantDashboard" });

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

      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          {t("usersEmpty")}
        </CardContent>
      </Card>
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
