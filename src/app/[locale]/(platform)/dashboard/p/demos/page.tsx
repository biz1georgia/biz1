import { Suspense } from "react";
import { setRequestLocale } from "next-intl/server";
import { requirePlatformPermission } from "@/modules/auth";
import { listBusinessTypeTemplates } from "@/modules/plugins";
import { listBusinessTypesWithTemplates } from "@/modules/websites";
import { AdminDemosEditor } from "@/modules/websites/components/AdminDemosEditor";

export const instant = false;

async function AdminDemosContent({ locale }: { locale: string }) {
  await requirePlatformPermission(locale, "template:manage");
  const [businessTypes, typeTemplates] = await Promise.all([
    listBusinessTypesWithTemplates(),
    listBusinessTypeTemplates(),
  ]);

  return (
    <AdminDemosEditor
      businessTypes={businessTypes}
      typeTemplates={typeTemplates}
    />
  );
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
