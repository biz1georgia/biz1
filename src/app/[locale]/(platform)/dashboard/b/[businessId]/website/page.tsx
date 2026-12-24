import { Suspense } from "react";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { setRequestLocale } from "next-intl/server";
import { db } from "@/db";
import { business, businessType } from "@/db/schema";
import { requireTenantPermission } from "@/modules/auth";
import { createDraftPreviewToken } from "@/modules/websites/preview-token";
import { TenantWebsiteEditor } from "@/modules/websites/components/TenantWebsiteEditor";
import { parseAnyWebsiteContent } from "@/modules/websites/content-union";
import type { OwnedBusinessDetail } from "@/modules/websites/queries";

export const instant = false;

async function BusinessWebsiteContent({
  locale,
  businessId,
}: {
  locale: string;
  businessId: string;
}) {
  const current = await requireTenantPermission(locale, "business:update", {
    businessId,
  });

  const [row] = await db
    .select({
      business,
      businessTypeName: businessType.name,
    })
    .from(business)
    .innerJoin(businessType, eq(business.businessTypeId, businessType.id))
    .where(
      and(
        eq(business.id, businessId),
        eq(business.isTemplate, false)
      )
    )
    .limit(1);
  if (!row) notFound();

  const content = parseAnyWebsiteContent(row.business.content);
  if (!content.success) {
    throw new Error(`Invalid website content for business "${businessId}".`);
  }

  const businessDetail: OwnedBusinessDetail = {
    id: row.business.id,
    tenantId: row.business.tenantId,
    slug: row.business.slug,
    businessTypeId: row.business.businessTypeId,
    businessTypeName: row.businessTypeName,
    isTemplate: row.business.isTemplate,
    status: row.business.status,
    hasUnpublishedChanges:
      row.business.status === "published" &&
      JSON.stringify(row.business.content) !==
        JSON.stringify(row.business.publishedContent ?? null),
    previewToken: createDraftPreviewToken({
      businessId: row.business.id,
      slug: row.business.slug,
      userId: current.user.id,
    }),
    templateKey: row.business.templateKey,
    themeKey: row.business.themePreset,
    content: content.data,
  };

  return <TenantWebsiteEditor business={businessDetail} />;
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
