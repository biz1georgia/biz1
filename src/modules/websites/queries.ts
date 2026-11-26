import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  business,
  businessType,
  tenant,
  user,
  type LocalizedText,
} from "@/db/schema";
import type { UserType } from "@/modules/auth/roles";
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

export async function getPublishedWebsiteBySlug(
  slug: string
): Promise<ResolvedWebsite | null> {
  const normalized = slug.trim().toLowerCase();
  if (!normalized) return null;

  const rows = await db
    .select()
    .from(business)
    .where(and(eq(business.slug, normalized), eq(business.status, "published")))
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  const parsed = restaurantContentSchema.safeParse(row.content);
  if (!parsed.success) {
    console.error(`[Websites] Invalid content JSON for slug "${normalized}"`);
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
