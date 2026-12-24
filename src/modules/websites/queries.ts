import { and, asc, eq, inArray, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import {
  business,
  businessPlugin,
  businessType,
  businessTypeTemplate,
  tenant,
  type LocalizedText,
} from "@/db/schema";
import { getTenantDefaultsSettings } from "@/modules/platform-admin/queries";
import {
  resolveTenantQuotas,
  type TenantQuotaLimits,
  type TenantQuotaUsage,
} from "@/modules/platform-admin/schemas";
import {
  getBusinessManageAccess,
  getTenantAccess,
  hasDraftPreviewAccess,
  listAccessibleBusinesses,
} from "@/modules/access/access";
import {
  verifyDraftPreviewToken,
  createDraftPreviewToken,
} from "./preview-token";
import {
  parseAnyWebsiteContent,
  type AnyWebsiteContent,
} from "./content-union";

export interface ResolvedWebsite {
  id: string;
  tenantId: string;
  slug: string;
  businessTypeId: string;
  templateKey: string;
  isTemplate: boolean;
  themeKey: string;
  content: AnyWebsiteContent;
}

export interface WebsiteTemplateVariant extends ResolvedWebsite {
  templateKey: string;
  templateName: LocalizedText | null;
}

export interface BusinessTypeWithTemplate {
  id: string;
  name: LocalizedText;
  description: LocalizedText;
  isActive: boolean;
  template: ResolvedWebsite | null;
  websiteTemplates: WebsiteTemplateVariant[];
}

export interface BusinessWebsiteHeader {
  id: string;
  slug: string;
  businessTypeId: string;
  templateKey: string;
  isTemplate: boolean;
  themeKey: string;
  content: AnyWebsiteContent;
}

export async function getBusinessWebsiteHeaderBySlug(
  slug: string
): Promise<BusinessWebsiteHeader | null> {
  const normalized = slug.trim().toLowerCase();
  if (!normalized) return null;

  const rows = await db
    .select({
      id: business.id,
      slug: business.slug,
      businessTypeId: business.businessTypeId,
      templateKey: business.templateKey,
      isTemplate: business.isTemplate,
      themeKey: business.themePreset,
      content: business.content,
    })
    .from(business)
    .where(eq(business.slug, normalized))
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  const parsed = parseAnyWebsiteContent(row.content);
  if (!parsed.success) {
    console.error(
      `[Websites] Invalid content JSON for business header with slug "${normalized}"`
    );
    return null;
  }

  return {
    id: row.id,
    slug: row.slug,
    businessTypeId: row.businessTypeId,
    templateKey: row.templateKey,
    isTemplate: row.isTemplate,
    themeKey: row.themeKey,
    content: parsed.data,
  };
}

export async function getPublishedWebsiteBySlug(
  slug: string
): Promise<ResolvedWebsite | null> {
  const normalized = slug.trim().toLowerCase();
  if (!normalized) return null;

  const rows = await db
    .select()
    .from(business)
    .where(
      and(
        eq(business.slug, normalized),
        eq(business.status, "published"),
        isNotNull(business.publishedContent)
      )
    )
    .limit(1);

  const row = rows[0];
  if (!row || !row.publishedContent) return null;

  const parsed = parseAnyWebsiteContent(row.publishedContent);
  if (!parsed.success) {
    console.error(
      `[Websites] Invalid published_content JSON for slug "${normalized}"`
    );
    return null;
  }

  return {
    id: row.id,
    tenantId: row.tenantId,
    slug: row.slug,
    businessTypeId: row.businessTypeId,
    templateKey: row.templateKey,
    isTemplate: row.isTemplate,
    themeKey: row.themePreset,
    content: parsed.data,
  };
}

export async function getDraftWebsiteBySlug(
  slug: string,
  previewToken: string | null
): Promise<ResolvedWebsite | null> {
  const normalized = slug.trim().toLowerCase();
  if (!normalized) return null;

  const rows = await db
    .select()
    .from(business)
    .where(eq(business.slug, normalized))
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  const token = previewToken
    ? verifyDraftPreviewToken(previewToken, {
        businessId: row.id,
        slug: row.slug,
      })
    : null;

  if (!token || !(await hasDraftPreviewAccess(token.userId, row.id))) {
    return null;
  }

  // Once published with no newer draft edits, the draft preview site no longer exists
  const hasActiveDraft =
    row.status === "draft" ||
    JSON.stringify(row.content) !== JSON.stringify(row.publishedContent ?? null);
  if (!hasActiveDraft) {
    return null;
  }

  const parsed = parseAnyWebsiteContent(row.content);
  if (!parsed.success) {
    console.error(
      `[Websites] Invalid draft content JSON for slug "${normalized}"`
    );
    return null;
  }

  return {
    id: row.id,
    tenantId: row.tenantId,
    slug: row.slug,
    businessTypeId: row.businessTypeId,
    templateKey: row.templateKey,
    isTemplate: row.isTemplate,
    themeKey: row.themePreset,
    content: parsed.data,
  };
}

export async function getTemplateByBusinessType(
  businessTypeId: string
): Promise<ResolvedWebsite | null> {
  const rows = await db
    .select()
    .from(business)
    .where(
      and(
        eq(business.businessTypeId, businessTypeId),
        eq(business.isTemplate, true)
      )
    )
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  const parsed = parseAnyWebsiteContent(row.content);
  if (!parsed.success) return null;

  return {
    id: row.id,
    tenantId: row.tenantId,
    slug: row.slug,
    businessTypeId: row.businessTypeId,
    templateKey: row.templateKey,
    isTemplate: row.isTemplate,
    themeKey: row.themePreset,
    content: parsed.data,
  };
}

export async function listBusinessTypesWithTemplates(): Promise<
  BusinessTypeWithTemplate[]
> {
  const [types, templates, typeTemplates] = await Promise.all([
    db.select().from(businessType).orderBy(asc(businessType.createdAt)),
    db
      .select()
      .from(business)
      .where(eq(business.isTemplate, true))
      .orderBy(asc(business.createdAt)),
    db
      .select()
      .from(businessTypeTemplate)
      .where(eq(businessTypeTemplate.templateKind, "website")),
  ]);

  const templateNameMap = new Map<string, LocalizedText | null>(
    typeTemplates.map((t) => [`${t.businessTypeId}:${t.templateKey}`, t.name ?? null])
  );

  const templatesByType = new Map<string, WebsiteTemplateVariant[]>();
  for (const row of templates) {
    const parsed = parseAnyWebsiteContent(row.content);
    if (parsed.success) {
      const list = templatesByType.get(row.businessTypeId) ?? [];
      list.push({
        id: row.id,
        tenantId: row.tenantId,
        slug: row.slug,
        businessTypeId: row.businessTypeId,
        templateKey: row.templateKey,
        templateName:
          templateNameMap.get(`${row.businessTypeId}:${row.templateKey}`) ?? null,
        isTemplate: row.isTemplate,
        themeKey: row.themePreset,
        content: parsed.data,
      });
      templatesByType.set(row.businessTypeId, list);
    }
  }

  return types.map((item) => {
    const variants = templatesByType.get(item.id) ?? [];
    return {
      id: item.id,
      name: item.name,
      description: item.description,
      isActive: item.isActive,
      template: variants[0] ?? null,
      websiteTemplates: variants,
    };
  });
}

export interface AdminTenantBusiness {
  id: string;
  slug: string;
  businessTypeId: string;
  businessTypeName: LocalizedText;
  isTemplate: boolean;
  status: "draft" | "published";
  hasUnpublishedChanges: boolean;
  themeKey: string;
  createdAt: string;
  usersCount: number;
}

export interface AdminTenantSummary {
  id: string;
  name: string;
  maxBusinesses: number;
  createdAt: string;
  businesses: AdminTenantBusiness[];
}

export async function listTenantsWithBusinesses(): Promise<
  AdminTenantSummary[]
> {
  const [defaults, tenantRows, businessRows, typeRows] = await Promise.all([
    getTenantDefaultsSettings(),
    db
      .select({
        id: tenant.id,
        name: tenant.name,
        maxDraftDemoBusinesses: tenant.maxDraftDemoBusinesses,
        maxTrialBusinesses: tenant.maxTrialBusinesses,
        maxPaidBusinesses: tenant.maxPaidBusinesses,
        createdAt: tenant.createdAt,
      })
      .from(tenant)
      .orderBy(asc(tenant.createdAt)),
    db.select().from(business).orderBy(asc(business.createdAt)),
    db.select().from(businessType),
  ]);

  const typeMap = new Map<string, LocalizedText>(
    typeRows.map((t) => [t.id, t.name])
  );

  const businessesByTenant = new Map<string, AdminTenantBusiness[]>();
  for (const row of businessRows) {
    const list = businessesByTenant.get(row.tenantId) ?? [];
    list.push({
      id: row.id,
      slug: row.slug,
      businessTypeId: row.businessTypeId,
      businessTypeName: typeMap.get(row.businessTypeId) ?? {
        ka: row.businessTypeId,
        en: row.businessTypeId,
        ru: row.businessTypeId,
      },
      isTemplate: row.isTemplate,
      status: row.status,
      hasUnpublishedChanges:
        row.status === "published" &&
        JSON.stringify(row.content) !==
          JSON.stringify(row.publishedContent ?? null),
      themeKey: row.themePreset,
      createdAt: row.createdAt.toISOString(),
      usersCount: 0,
    });
    businessesByTenant.set(row.tenantId, list);
  }

  return tenantRows.map((row) => {
    const quotas = resolveTenantQuotas(row, defaults);
    return {
      id: row.id,
      name: row.name,
      maxBusinesses: quotas.paid,
      createdAt: row.createdAt.toISOString(),
      businesses: businessesByTenant.get(row.id) ?? [],
    };
  });
}

export interface TenantSidebarBusiness {
  id: string;
  slug: string;
  status: "draft" | "published";
  hasUnpublishedChanges: boolean;
  businessTypeId: string;
  businessTypeName: LocalizedText;
}

export interface AvailableWebsiteTemplateOption {
  key: string;
  name: LocalizedText;
  demoSlug: string;
}

export interface AvailableBusinessTypeOption {
  id: string;
  name: LocalizedText;
  description: LocalizedText;
  templates: AvailableWebsiteTemplateOption[];
}

export interface TenantDashboardData {
  tenantId: string;
  quotas: TenantQuotaLimits;
  usage: TenantQuotaUsage;
  businesses: TenantSidebarBusiness[];
  availableBusinessTypes: AvailableBusinessTypeOption[];
}

export async function getTenantDashboardData(
  tenantId: string
): Promise<TenantDashboardData | null> {
  const access = await getTenantAccess("business:read", { tenantId });
  if (!access) return null;

  const [tenantRows, defaults] = await Promise.all([
    db.select().from(tenant).where(eq(tenant.id, tenantId)).limit(1),
    getTenantDefaultsSettings(),
  ]);

  const currentTenant = tenantRows[0];
  if (!currentTenant) return null;

  const accessibleBusinesses = await listAccessibleBusinesses(tenantId);
  if (!accessibleBusinesses) return null;
  const accessibleBusinessIds = accessibleBusinesses
    .filter((item) => !item.isTemplate)
    .map((item) => item.id);

  const [
    allTenantNonTemplateBusinesses,
    ownedBusinesses,
    activeTypes,
    templates,
    typeTemplates,
  ] = await Promise.all([
    db
      .select({
        id: business.id,
        status: business.status,
        websiteEntitlement: businessPlugin.entitlementStatus,
      })
      .from(business)
      .leftJoin(
        businessPlugin,
        and(
          eq(businessPlugin.businessId, business.id),
          eq(businessPlugin.pluginKey, "website")
        )
      )
      .where(
        and(
          eq(business.tenantId, currentTenant.id),
          eq(business.isTemplate, false)
        )
      ),
    accessibleBusinessIds.length > 0
      ? db
          .select()
          .from(business)
          .where(
            and(
              eq(business.tenantId, currentTenant.id),
              eq(business.isTemplate, false),
              inArray(business.id, accessibleBusinessIds)
            )
          )
          .orderBy(asc(business.createdAt))
      : Promise.resolve([]),
    db
      .select()
      .from(businessType)
      .where(eq(businessType.isActive, true))
      .orderBy(asc(businessType.createdAt)),
    db
      .select({
        businessTypeId: business.businessTypeId,
        templateKey: business.templateKey,
        slug: business.slug,
      })
      .from(business)
      .where(eq(business.isTemplate, true))
      .orderBy(asc(business.createdAt)),
    db
      .select()
      .from(businessTypeTemplate)
      .where(eq(businessTypeTemplate.templateKind, "website")),
  ]);

  const usage: TenantQuotaUsage = { draftDemo: 0, trial: 0, paid: 0 };
  for (const row of allTenantNonTemplateBusinesses) {
    if (row.status === "draft") {
      usage.draftDemo += 1;
    } else if (row.websiteEntitlement === "trial") {
      usage.trial += 1;
    } else {
      usage.paid += 1;
    }
  }

  const quotas = resolveTenantQuotas(
    {
      maxDraftDemoBusinesses: currentTenant.maxDraftDemoBusinesses,
      maxTrialBusinesses: currentTenant.maxTrialBusinesses,
      maxPaidBusinesses: currentTenant.maxPaidBusinesses,
    },
    defaults
  );

  const typeMap = new Map<string, LocalizedText>(
    activeTypes.map((t) => [t.id, t.name])
  );
  const templateNameMap = new Map<string, LocalizedText | null>(
    typeTemplates.map((t) => [
      `${t.businessTypeId}:${t.templateKey}`,
      t.name ?? null,
    ])
  );
  const templatesByType = new Map<string, AvailableWebsiteTemplateOption[]>();
  for (const tpl of templates) {
    const list = templatesByType.get(tpl.businessTypeId) ?? [];
    const fallbackName: LocalizedText = {
      ka: tpl.templateKey,
      en: tpl.templateKey,
      ru: tpl.templateKey,
    };
    list.push({
      key: tpl.templateKey,
      name:
        templateNameMap.get(`${tpl.businessTypeId}:${tpl.templateKey}`) ??
        fallbackName,
      demoSlug: tpl.slug,
    });
    templatesByType.set(tpl.businessTypeId, list);
  }

  return {
    tenantId: currentTenant.id,
    quotas,
    usage,
    businesses: ownedBusinesses.map((row) => ({
      id: row.id,
      slug: row.slug,
      status: row.status,
      hasUnpublishedChanges:
        row.status === "published" &&
        JSON.stringify(row.content) !==
          JSON.stringify(row.publishedContent ?? null),
      businessTypeId: row.businessTypeId,
      businessTypeName: typeMap.get(row.businessTypeId) ?? {
        ka: row.businessTypeId,
        en: row.businessTypeId,
        ru: row.businessTypeId,
      },
    })),
    availableBusinessTypes: activeTypes
      .filter((t) => (templatesByType.get(t.id)?.length ?? 0) > 0)
      .map((t) => ({
        id: t.id,
        name: t.name,
        description: t.description,
        templates: templatesByType.get(t.id) ?? [],
      })),
  };
}

export interface OwnedBusinessDetail extends ResolvedWebsite {
  status: "draft" | "published";
  hasUnpublishedChanges: boolean;
  previewToken: string;
  businessTypeName: LocalizedText;
}

export async function getTenantBusinessById(
  businessId: string
): Promise<OwnedBusinessDetail | null> {
  const access = await getBusinessManageAccess("business:read", businessId);
  if (!access || access.isTemplate) return null;

  const rows = await db
    .select({
      business,
      businessTypeName: businessType.name,
    })
    .from(business)
    .innerJoin(businessType, eq(business.businessTypeId, businessType.id))
    .where(
      and(
        eq(business.id, businessId),
        eq(business.tenantId, access.tenantId),
        eq(business.isTemplate, false)
      )
    )
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  const parsed = parseAnyWebsiteContent(row.business.content);
  if (!parsed.success) return null;

  const hasUnpublishedChanges =
    row.business.status === "published" &&
    JSON.stringify(row.business.content) !==
      JSON.stringify(row.business.publishedContent ?? null);

  const previewToken = createDraftPreviewToken({
    businessId: row.business.id,
    slug: row.business.slug,
    userId: access.userId,
  });

  return {
    id: row.business.id,
    tenantId: row.business.tenantId,
    slug: row.business.slug,
    businessTypeId: row.business.businessTypeId,
    templateKey: row.business.templateKey,
    businessTypeName: row.businessTypeName,
    isTemplate: row.business.isTemplate,
    status: row.business.status,
    hasUnpublishedChanges,
    previewToken,
    themeKey: row.business.themePreset,
    content: parsed.data,
  };
}
