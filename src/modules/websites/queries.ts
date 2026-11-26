import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { business, businessType, type LocalizedText } from "@/db/schema";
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
