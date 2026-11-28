import { and, asc, eq, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import {
  business,
  businessType,
  tenant,
  user,
  type LocalizedText,
} from "@/db/schema";
import type { UserType } from "@/modules/auth/roles";
import {
  createDraftPreviewToken,
  verifyDraftPreviewToken,
} from "./preview-token";
import { restaurantContentSchema, type RestaurantContent } from "./schemas";

export interface ResolvedWebsite {
  id: string;
  tenantId: string;
  slug: string;
  businessTypeId: string;
  isTemplate: boolean;
  themePreset: string;
  content: RestaurantContent;
}

export interface BusinessTypeWithTemplate {
  id: string;
  name: LocalizedText;
  description: LocalizedText;
  isActive: boolean;
  template: ResolvedWebsite | null;
}

export interface BusinessWebsiteHeader {
  id: string;
  slug: string;
  content: RestaurantContent;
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
      content: business.content,
    })
    .from(business)
    .where(eq(business.slug, normalized))
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  const parsed = restaurantContentSchema.safeParse(row.content);
  if (!parsed.success) {
    console.error(
      `[Websites] Invalid content JSON for business header with slug "${normalized}"`
    );
    return null;
  }

  return { id: row.id, slug: row.slug, content: parsed.data };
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

  const parsed = restaurantContentSchema.safeParse(row.publishedContent);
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
    isTemplate: row.isTemplate,
    themePreset: row.themePreset,
    content: parsed.data,
  };
}

export interface DraftPreviewAccess {
  viewer?: { id: string; userType: UserType } | null;
  previewToken?: string | null;
}

export async function getDraftWebsiteBySlug(
  slug: string,
  access: DraftPreviewAccess
): Promise<ResolvedWebsite | null> {
  const normalized = slug.trim().toLowerCase();
  if (!normalized) return null;

  const rows = await db
    .select({
      business,
      ownerId: tenant.ownerId,
    })
    .from(business)
    .innerJoin(tenant, eq(business.tenantId, tenant.id))
    .where(eq(business.slug, normalized))
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  const hasSessionAccess =
    Boolean(access.viewer) &&
    (access.viewer?.userType === "platformAdmin" ||
      row.ownerId === access.viewer?.id);
  const hasTokenAccess =
    Boolean(access.previewToken) &&
    verifyDraftPreviewToken(access.previewToken!, {
      businessId: row.business.id,
      slug: row.business.slug,
    });

  if (!hasSessionAccess && !hasTokenAccess) {
    return null;
  }

  // Once published with no newer draft edits, the draft preview site no longer exists
  const hasActiveDraft =
    row.business.status === "draft" ||
    JSON.stringify(row.business.content) !==
      JSON.stringify(row.business.publishedContent ?? null);
  if (!hasActiveDraft) {
    return null;
  }

  const parsed = restaurantContentSchema.safeParse(row.business.content);
  if (!parsed.success) {
    console.error(
      `[Websites] Invalid draft content JSON for slug "${normalized}"`
    );
    return null;
  }

  return {
    id: row.business.id,
    tenantId: row.business.tenantId,
    slug: row.business.slug,
    businessTypeId: row.business.businessTypeId,
    isTemplate: row.business.isTemplate,
    themePreset: row.business.themePreset,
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

  const parsed = restaurantContentSchema.safeParse(row.content);
  if (!parsed.success) return null;

  return {
    id: row.id,
    tenantId: row.tenantId,
    slug: row.slug,
    businessTypeId: row.businessTypeId,
    isTemplate: row.isTemplate,
    themePreset: row.themePreset,
    content: parsed.data,
  };
}

export async function listBusinessTypesWithTemplates(): Promise<
  BusinessTypeWithTemplate[]
> {
  const [types, templates] = await Promise.all([
    db.select().from(businessType).orderBy(asc(businessType.createdAt)),
    db.select().from(business).where(eq(business.isTemplate, true)),
  ]);

  const templateByType = new Map<string, ResolvedWebsite>();
  for (const row of templates) {
    const parsed = restaurantContentSchema.safeParse(row.content);
    if (parsed.success) {
      templateByType.set(row.businessTypeId, {
        id: row.id,
        tenantId: row.tenantId,
        slug: row.slug,
        businessTypeId: row.businessTypeId,
        isTemplate: row.isTemplate,
        themePreset: row.themePreset,
        content: parsed.data,
      });
    }
  }

  return types.map((item) => ({
    id: item.id,
    name: item.name,
    description: item.description,
    isActive: item.isActive,
    template: templateByType.get(item.id) ?? null,
  }));
}

export interface AdminTenantBusiness {
  id: string;
  slug: string;
  businessTypeId: string;
  businessTypeName: LocalizedText;
  isTemplate: boolean;
  status: "draft" | "published";
  hasUnpublishedChanges: boolean;
  themePreset: string;
  createdAt: string;
  usersCount: number;
}

export interface AdminTenantSummary {
  id: string;
  ownerId: string;
  ownerName: string;
  ownerEmail: string;
  ownerUserType: UserType;
  maxBusinesses: number;
  createdAt: string;
  businesses: AdminTenantBusiness[];
}

export async function listTenantsWithBusinesses(): Promise<
  AdminTenantSummary[]
> {
  const [tenantRows, businessRows, typeRows] = await Promise.all([
    db
      .select({
        id: tenant.id,
        ownerId: tenant.ownerId,
        maxBusinesses: tenant.maxBusinesses,
        createdAt: tenant.createdAt,
        ownerName: user.name,
        ownerEmail: user.email,
        ownerUserType: user.userType,
      })
      .from(tenant)
      .innerJoin(user, eq(tenant.ownerId, user.id))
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
      themePreset: row.themePreset,
      createdAt: row.createdAt.toISOString(),
      usersCount: 0,
    });
    businessesByTenant.set(row.tenantId, list);
  }

  return tenantRows.map((row) => ({
    id: row.id,
    ownerId: row.ownerId,
    ownerName: row.ownerName,
    ownerEmail: row.ownerEmail,
    ownerUserType: row.ownerUserType,
    maxBusinesses: row.maxBusinesses,
    createdAt: row.createdAt.toISOString(),
    businesses: businessesByTenant.get(row.id) ?? [],
  }));
}

export interface TenantSidebarBusiness {
  id: string;
  slug: string;
  status: "draft" | "published";
  hasUnpublishedChanges: boolean;
  businessTypeId: string;
  businessTypeName: LocalizedText;
}

export interface AvailableBusinessTypeOption {
  id: string;
  name: LocalizedText;
  description: LocalizedText;
}

export interface TenantDashboardData {
  tenantId: string;
  maxBusinesses: number;
  businesses: TenantSidebarBusiness[];
  availableBusinessTypes: AvailableBusinessTypeOption[];
}

export async function getTenantDashboardData(
  ownerId: string
): Promise<TenantDashboardData | null> {
  const tenantRows = await db
    .select()
    .from(tenant)
    .where(eq(tenant.ownerId, ownerId))
    .limit(1);

  const currentTenant = tenantRows[0];
  if (!currentTenant) return null;

  const [ownedBusinesses, activeTypes, templates] = await Promise.all([
    db
      .select()
      .from(business)
      .where(
        and(
          eq(business.tenantId, currentTenant.id),
          eq(business.isTemplate, false)
        )
      )
      .orderBy(asc(business.createdAt)),
    db
      .select()
      .from(businessType)
      .where(eq(businessType.isActive, true))
      .orderBy(asc(businessType.createdAt)),
    db
      .select({ businessTypeId: business.businessTypeId })
      .from(business)
      .where(eq(business.isTemplate, true)),
  ]);

  const typeMap = new Map<string, LocalizedText>(
    activeTypes.map((t) => [t.id, t.name])
  );
  const templatedTypeIds = new Set(templates.map((t) => t.businessTypeId));

  return {
    tenantId: currentTenant.id,
    maxBusinesses: currentTenant.maxBusinesses,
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
      .filter((t) => templatedTypeIds.has(t.id))
      .map((t) => ({
        id: t.id,
        name: t.name,
        description: t.description,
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
  ownerId: string,
  businessId: string
): Promise<OwnedBusinessDetail | null> {
  const rows = await db
    .select({
      business,
      businessTypeName: businessType.name,
    })
    .from(business)
    .innerJoin(tenant, eq(business.tenantId, tenant.id))
    .innerJoin(businessType, eq(business.businessTypeId, businessType.id))
    .where(
      and(
        eq(business.id, businessId),
        eq(tenant.ownerId, ownerId),
        eq(business.isTemplate, false)
      )
    )
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  const parsed = restaurantContentSchema.safeParse(row.business.content);
  if (!parsed.success) return null;

  const hasUnpublishedChanges =
    row.business.status === "published" &&
    JSON.stringify(row.business.content) !==
      JSON.stringify(row.business.publishedContent ?? null);

  const previewToken = createDraftPreviewToken({
    businessId: row.business.id,
    slug: row.business.slug,
    ownerId,
  });

  return {
    id: row.business.id,
    tenantId: row.business.tenantId,
    slug: row.business.slug,
    businessTypeId: row.business.businessTypeId,
    businessTypeName: row.businessTypeName,
    isTemplate: row.business.isTemplate,
    status: row.business.status,
    hasUnpublishedChanges,
    previewToken,
    themePreset: row.business.themePreset,
    content: parsed.data,
  };
}
