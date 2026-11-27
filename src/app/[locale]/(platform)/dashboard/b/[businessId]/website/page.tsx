import { Suspense } from "react";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { requireScopedRole } from "@/modules/auth";
import { getTenantBusinessById } from "@/modules/websites";
import { TenantWebsiteEditor } from "@/modules/websites/components/TenantWebsiteEditor";

export const instant = false;

async function BusinessWebsiteContent({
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

  return <TenantWebsiteEditor business={business} />;
}

export default async function BusinessWebsitePage({
  params,
}: {
  params: Promise<{ locale: string; businessId: string }>;
}) {
  const { locale, businessId } = await params;
  setRequestLocale(locale);

  return (
    <Suspense fallback={null}>
      <BusinessWebsiteContent locale={locale} businessId={businessId} />
    </Suspense>
  );
}
