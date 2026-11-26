import { Suspense } from "react";
import { setRequestLocale } from "next-intl/server";
import { requireScopedRole } from "@/modules/auth";
import { listBusinessTypesWithTemplates } from "@/modules/websites";
import { AdminDemosEditor } from "@/modules/websites/components/AdminDemosEditor";

export const instant = false;

async function AdminDemosContent({ locale }: { locale: string }) {
  await requireScopedRole(locale, "platformAdmin", ["super_admin"]);
  const businessTypes = await listBusinessTypesWithTemplates();

  return <AdminDemosEditor businessTypes={businessTypes} />;
}

export default async function DashboardDemosPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <Suspense fallback={null}>
      <AdminDemosContent locale={locale} />
    </Suspense>
  );
}
