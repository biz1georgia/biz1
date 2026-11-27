import { Suspense } from "react";
import { setRequestLocale } from "next-intl/server";
import { requireOnboardedUser } from "@/modules/auth";
import { getTenantDashboardData } from "@/modules/websites";
import { TenantOverview } from "@/modules/websites/components/TenantOverview";

export const instant = false;

async function DashboardOverviewContent({ locale }: { locale: string }) {
  const current = await requireOnboardedUser(locale);

  if (current.user.userType !== "tenant") {
    return null;
  }

  const data = await getTenantDashboardData(current.user.id);
  if (!data) {
    return null;
  }

  return <TenantOverview data={data} />;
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
