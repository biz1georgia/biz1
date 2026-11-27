"use server";

import { generateRandomString } from "better-auth/crypto";
import { and, count, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { business, tenant } from "@/db/schema";
import { getCurrentSession, hasScopedRole } from "@/modules/auth";
import { createDraftPreviewToken } from "./preview-token";
import {
  restaurantContentSchema,
  websiteSlugSchema,
  type RestaurantContent,
} from "./schemas";

export type WebsiteActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export async function updateTemplateContentAction(input: {
  websiteId: string;
  content: RestaurantContent;
}): Promise<WebsiteActionResult<{ slug: string }>> {
  const current = await getCurrentSession();
  if (
    !current ||
    !hasScopedRole(current.user, "platformAdmin", ["super_admin"])
  ) {
    return { ok: false, error: "unauthorized" };
  }

  const parsed = restaurantContentSchema.safeParse(input.content);
  if (!parsed.success) {
    return { ok: false, error: "validation_failed" };
  }

  const updated = await db
    .update(business)
    .set({
      content: parsed.data,
      publishedContent: parsed.data,
      publishedAt: new Date(),
    })
    .where(and(eq(business.id, input.websiteId), eq(business.isTemplate, true)))
    .returning({ slug: business.slug });

  if (updated.length === 0) {
    return { ok: false, error: "template_not_found" };
  }

  revalidatePath("/", "layout");

  return {
    ok: true,
    data: { slug: updated[0].slug },
  };
}

export async function createBusinessAction(input: {
  businessTypeId: string;
  slug: string;
}): Promise<WebsiteActionResult<{ id: string; slug: string }>> {
  const current = await getCurrentSession();
  if (!current || !hasScopedRole(current.user, "tenant", ["owner"])) {
    return { ok: false, error: "unauthorized" };
  }

  const parsedSlug = websiteSlugSchema.safeParse(input.slug);
  if (!parsedSlug.success) {
    const code = parsedSlug.error.issues[0]?.message ?? "invalid_slug_format";
    return { ok: false, error: code };
  }
  const slug = parsedSlug.data;

  const tenantRows = await db
    .select()
    .from(tenant)
    .where(eq(tenant.ownerId, current.user.id))
    .limit(1);

  const currentTenant = tenantRows[0];
  if (!currentTenant) {
    return { ok: false, error: "tenant_not_found" };
  }

  const [{ value: existingCount }] = await db
    .select({ value: count() })
    .from(business)
    .where(
      and(
        eq(business.tenantId, currentTenant.id),
        eq(business.isTemplate, false)
      )
    );

  if (existingCount >= currentTenant.maxBusinesses) {
    return { ok: false, error: "quota_exceeded" };
  }

  const slugExists = await db
    .select({ id: business.id })
    .from(business)
    .where(eq(business.slug, slug))
    .limit(1);

  if (slugExists.length > 0) {
    return { ok: false, error: "slug_taken" };
  }

  const templates = await db
    .select()
    .from(business)
    .where(
      and(
        eq(business.businessTypeId, input.businessTypeId),
        eq(business.isTemplate, true)
      )
    )
    .limit(1);

  const template = templates[0];
  if (!template) {
    return { ok: false, error: "template_not_found" };
  }

  const newId = generateRandomString(24);
  await db.insert(business).values({
    id: newId,
    tenantId: currentTenant.id,
    businessTypeId: template.businessTypeId,
    slug,
    isTemplate: false,
    status: "draft",
    themePreset: template.themePreset,
    content: template.content,
  });

  revalidatePath("/", "layout");

  return {
    ok: true,
    data: { id: newId, slug },
  };
}

export async function saveBusinessWebsiteAction(input: {
  businessId: string;
  slug: string;
  content: RestaurantContent;
  mode: "draft" | "publish";
}): Promise<
  WebsiteActionResult<{
    slug: string;
    status: "draft" | "published";
    hasUnpublishedChanges: boolean;
    previewToken: string;
  }>
> {
  const current = await getCurrentSession();
  if (!current || !hasScopedRole(current.user, "tenant", ["owner"])) {
    return { ok: false, error: "unauthorized" };
  }

  const parsedSlug = websiteSlugSchema.safeParse(input.slug);
  if (!parsedSlug.success) {
    const code = parsedSlug.error.issues[0]?.message ?? "invalid_slug_format";
    return { ok: false, error: code };
  }
  const slug = parsedSlug.data;

  const parsedContent = restaurantContentSchema.safeParse(input.content);
  if (!parsedContent.success) {
    return { ok: false, error: "validation_failed" };
  }

  const ownedRows = await db
    .select({
      id: business.id,
      status: business.status,
      publishedContent: business.publishedContent,
    })
    .from(business)
    .innerJoin(tenant, eq(business.tenantId, tenant.id))
    .where(
      and(
        eq(business.id, input.businessId),
        eq(tenant.ownerId, current.user.id),
        eq(business.isTemplate, false)
      )
    )
    .limit(1);

  const owned = ownedRows[0];
  if (!owned) {
    return { ok: false, error: "not_found" };
  }

  const conflictRows = await db
    .select({ id: business.id })
    .from(business)
    .where(and(eq(business.slug, slug), ne(business.id, input.businessId)))
    .limit(1);

  if (conflictRows.length > 0) {
    return { ok: false, error: "slug_taken" };
  }

  const nextStatus: "draft" | "published" =
    input.mode === "publish" ? "published" : owned.status;

  if (input.mode === "publish") {
    await db
      .update(business)
      .set({
        slug,
        content: parsedContent.data,
        publishedContent: parsedContent.data,
        publishedAt: new Date(),
        status: "published",
      })
      .where(eq(business.id, input.businessId));
  } else {
    // Save draft only — never overwrite or interrupt the live published snapshot
    await db
      .update(business)
      .set({
        slug,
        content: parsedContent.data,
      })
      .where(eq(business.id, input.businessId));
  }

  const previewToken = createDraftPreviewToken({
    businessId: input.businessId,
    slug,
    ownerId: current.user.id,
  });

  const hasUnpublishedChanges =
    input.mode === "draft" &&
    nextStatus === "published" &&
    JSON.stringify(parsedContent.data) !==
      JSON.stringify(owned.publishedContent ?? null);

  revalidatePath("/", "layout");

  return {
    ok: true,
    data: {
      slug,
      status: nextStatus,
      hasUnpublishedChanges,
      previewToken,
    },
  };
}

export async function deleteBusinessAction(input: {
  businessId: string;
}): Promise<WebsiteActionResult<{ deletedId: string }>> {
  const current = await getCurrentSession();
  if (!current || !hasScopedRole(current.user, "tenant", ["owner"])) {
    return { ok: false, error: "unauthorized" };
  }

  const ownedRows = await db
    .select({ id: business.id })
    .from(business)
    .innerJoin(tenant, eq(business.tenantId, tenant.id))
    .where(
      and(
        eq(business.id, input.businessId),
        eq(tenant.ownerId, current.user.id),
        eq(business.isTemplate, false)
      )
    )
    .limit(1);

  if (ownedRows.length === 0) {
    return { ok: false, error: "not_found" };
  }

  await db.delete(business).where(eq(business.id, input.businessId));

  revalidatePath("/", "layout");

  return {
    ok: true,
    data: { deletedId: input.businessId },
  };
}
