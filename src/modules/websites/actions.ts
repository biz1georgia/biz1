"use server";

import { generateRandomString } from "better-auth/crypto";
import { and, count, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { PostgresError } from "postgres";
import { z } from "zod";
import { db } from "@/db";
import {
  business,
  businessPlugin,
  businessTypeTemplate,
  tenant,
} from "@/db/schema";
import {
  getBusinessManageAccess,
  getTenantAccess,
} from "@/modules/access/access";
import { createDefaultRoles } from "@/modules/access/templates";
import { provisionBusinessMediaFolders } from "@/modules/media/s3";
import {
  canPublishPlugin,
  DEFAULT_BUSINESS_PLUGINS,
} from "@/modules/plugins";
import { getTenantDefaultsSettings } from "@/modules/platform-admin/queries";
import { resolveTenantQuotas } from "@/modules/platform-admin/schemas";
import { isThemeAllowed } from "@/modules/themes";
import { getWebsiteTemplate } from "@/modules/templates";
import {
  anyWebsiteContentSchema,
  type AnyWebsiteContent,
} from "./content-union";
import { createDraftPreviewToken } from "./preview-token";
import { websiteSlugSchema } from "./schemas";

export type WebsiteActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string };

const nonEmptyStringSchema = z.string().trim().min(1);

const updateTemplateInputSchema = z.object({
  websiteId: nonEmptyStringSchema,
  content: anyWebsiteContentSchema,
});

const createBusinessInputSchema = z
  .object({
    tenantId: nonEmptyStringSchema,
    businessTypeId: nonEmptyStringSchema,
    templateKey: nonEmptyStringSchema.optional(),
    themeKey: z.string().trim().min(1).max(64).optional(),
    slug: websiteSlugSchema,
  })
  .superRefine((data, ctx) => {
    if (!data.themeKey) return;
    if (!data.templateKey || !isThemeAllowed(data.templateKey, data.themeKey)) {
      ctx.addIssue({
        code: "custom",
        path: ["themeKey"],
        message: "theme_not_allowed",
      });
    }
  });

const saveBusinessInputSchema = z.object({
  businessId: nonEmptyStringSchema,
  slug: websiteSlugSchema,
  content: anyWebsiteContentSchema,
  mode: z.enum(["draft", "publish"]),
});

const deleteBusinessInputSchema = z.object({
  businessId: nonEmptyStringSchema,
});

function isBusinessSlugUniqueViolation(error: unknown): boolean {
  return (
    error instanceof PostgresError &&
    error.code === "23505" &&
    error.constraint_name === "business_slug_uidx"
  );
}

export async function updateTemplateContentAction(input: {
  websiteId: string;
  content: AnyWebsiteContent;
}): Promise<WebsiteActionResult<{ slug: string }>> {
  const parsed = updateTemplateInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "validation_failed" };
  }

  const access = await getBusinessManageAccess(
    "business:update",
    parsed.data.websiteId
  );
  if (!access?.isTemplate) {
    return { ok: false, error: "unauthorized" };
  }

  const updated = await db
    .update(business)
    .set({
      content: parsed.data.content,
      publishedContent: parsed.data.content,
      publishedAt: new Date(),
    })
    .where(
      and(
        eq(business.id, parsed.data.websiteId),
        eq(business.isTemplate, true)
      )
    )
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
  tenantId: string;
  businessTypeId: string;
  templateKey?: string;
  themeKey?: string;
  slug: string;
}): Promise<WebsiteActionResult<{ id: string; slug: string }>> {
  const parsed = createBusinessInputSchema.safeParse(input);
  if (!parsed.success) {
    const slugIssue = parsed.error.issues.find(
      (issue) => issue.path[0] === "slug"
    );
    return {
      ok: false,
      error: slugIssue?.message ?? "invalid_input",
    };
  }

  const access = await getTenantAccess("business:create", {
    tenantId: parsed.data.tenantId,
  });
  if (!access) {
    return { ok: false, error: "unauthorized" };
  }

  let outcome:
    | {
        ok: false;
        error:
          | "tenant_not_found"
          | "draft_quota_exceeded"
          | "slug_taken"
          | "template_not_found"
          | "theme_not_allowed";
      }
    | { ok: true; id: string; slug: string; businessTypeId: string };
  try {
    const platformDefaults = await getTenantDefaultsSettings();

    outcome = await db.transaction(async (tx) => {
      const [currentTenant] = await tx
        .select({
          id: tenant.id,
          maxDraftDemoBusinesses: tenant.maxDraftDemoBusinesses,
          maxTrialBusinesses: tenant.maxTrialBusinesses,
          maxPaidBusinesses: tenant.maxPaidBusinesses,
        })
        .from(tenant)
        .where(eq(tenant.id, parsed.data.tenantId))
        .for("update");
      if (!currentTenant) {
        return { ok: false as const, error: "tenant_not_found" };
      }

      const quotas = resolveTenantQuotas(currentTenant, platformDefaults);

      const [{ value: existingDraftCount }] = await tx
        .select({ value: count() })
        .from(business)
        .where(
          and(
            eq(business.tenantId, currentTenant.id),
            eq(business.isTemplate, false),
            eq(business.status, "draft")
          )
        );
      if (existingDraftCount >= quotas.draftDemo) {
        return { ok: false as const, error: "draft_quota_exceeded" };
      }

      const [slugMatch] = await tx
        .select({ id: business.id })
        .from(business)
        .where(eq(business.slug, parsed.data.slug))
        .limit(1);
      if (slugMatch) {
        return { ok: false as const, error: "slug_taken" };
      }

      const templateConditions = [
        eq(business.businessTypeId, parsed.data.businessTypeId),
        eq(business.isTemplate, true),
      ];
      if (parsed.data.templateKey) {
        templateConditions.push(
          eq(business.templateKey, parsed.data.templateKey)
        );
      }

      const [template] = await tx
        .select()
        .from(business)
        .where(and(...templateConditions))
        .limit(1);
      if (!template) {
        return { ok: false as const, error: "template_not_found" };
      }

      const definition = getWebsiteTemplate(
        template.businessTypeId,
        template.templateKey
      );
      const themeKey =
        parsed.data.themeKey ??
        definition?.defaultThemeKey ??
        template.themePreset;
      if (!isThemeAllowed(template.templateKey, themeKey)) {
        return { ok: false as const, error: "theme_not_allowed" };
      }

      const newId = generateRandomString(24);
      await tx.insert(business).values({
        id: newId,
        tenantId: currentTenant.id,
        businessTypeId: template.businessTypeId,
        templateKey: template.templateKey,
        slug: parsed.data.slug,
        isTemplate: false,
        status: "draft",
        themePreset: themeKey,
        content: template.content,
      });
      await createDefaultRoles(tx, {
        scope: "business",
        businessId: newId,
      });

      const typeTemplates = await tx
        .select({
          templateKind: businessTypeTemplate.templateKind,
          defaultConfig: businessTypeTemplate.defaultConfig,
        })
        .from(businessTypeTemplate)
        .where(eq(businessTypeTemplate.businessTypeId, template.businessTypeId));
      const configByKind = new Map(
        typeTemplates.map((item) => [item.templateKind, item.defaultConfig])
      );

      await tx.insert(businessPlugin).values(
        DEFAULT_BUSINESS_PLUGINS.map((plugin) => {
          const entitlement =
            platformDefaults.defaultPluginEntitlements[plugin.key] ??
            plugin.defaultEntitlement;
          return {
            id: generateRandomString(24),
            businessId: newId,
            pluginKey: plugin.key,
            enabledInDraft: plugin.defaultEnabledInDraft,
            enabledInLive:
              plugin.defaultEnabledInLive && canPublishPlugin(entitlement),
            entitlementStatus: entitlement,
            config: configByKind.get(plugin.key) ?? {},
          };
        })
      );

      return {
        ok: true as const,
        id: newId,
        slug: parsed.data.slug,
        businessTypeId: template.businessTypeId,
      };
    });
  } catch (error) {
    if (isBusinessSlugUniqueViolation(error)) {
      return { ok: false, error: "slug_taken" };
    }
    throw error;
  }

  if (!outcome.ok) {
    return { ok: false, error: outcome.error };
  }

  await provisionBusinessMediaFolders({
    slug: outcome.slug,
    businessTypeId: outcome.businessTypeId,
  });

  revalidatePath("/", "layout");

  return {
    ok: true,
    data: { id: outcome.id, slug: outcome.slug },
  };
}

export async function saveBusinessWebsiteAction(input: {
  businessId: string;
  slug: string;
  content: AnyWebsiteContent;
  mode: "draft" | "publish";
}): Promise<
  WebsiteActionResult<{
    slug: string;
    status: "draft" | "published";
    hasUnpublishedChanges: boolean;
    previewToken: string;
  }>
> {
  const parsed = saveBusinessInputSchema.safeParse(input);
  if (!parsed.success) {
    const slugIssue = parsed.error.issues.find(
      (issue) => issue.path[0] === "slug"
    );
    return {
      ok: false,
      error: slugIssue?.message ?? "validation_failed",
    };
  }

  const access = await getBusinessManageAccess(
    "business:update",
    parsed.data.businessId
  );
  if (!access || access.isTemplate) {
    return { ok: false, error: "unauthorized" };
  }

  const ownedRows = await db
    .select({
      id: business.id,
      slug: business.slug,
      businessTypeId: business.businessTypeId,
      status: business.status,
      publishedContent: business.publishedContent,
    })
    .from(business)
    .where(
      and(
        eq(business.id, parsed.data.businessId),
        eq(business.tenantId, access.tenantId),
        eq(business.isTemplate, false)
      )
    )
    .limit(1);

  const owned = ownedRows[0];
  if (!owned) {
    return { ok: false, error: "not_found" };
  }

  const [slugMatch] = await db
    .select({ id: business.id })
    .from(business)
    .where(
      and(
        eq(business.slug, parsed.data.slug),
        ne(business.id, parsed.data.businessId)
      )
    )
    .limit(1);

  if (slugMatch) {
    return { ok: false, error: "slug_taken" };
  }

  if (parsed.data.mode === "publish") {
    const [websitePlugin] = await db
      .select({ entitlementStatus: businessPlugin.entitlementStatus })
      .from(businessPlugin)
      .where(
        and(
          eq(businessPlugin.businessId, parsed.data.businessId),
          eq(businessPlugin.pluginKey, "website")
        )
      )
      .limit(1);

    const entitlement = websitePlugin?.entitlementStatus ?? "free";
    if (!canPublishPlugin(entitlement)) {
      return { ok: false, error: "publish_entitlement_required" };
    }

    // Only check Live quota when transitioning from draft -> published
    if (owned.status !== "published") {
      const [tenantRows, platformDefaults, publishedSiblings] =
        await Promise.all([
          db
            .select({
              maxDraftDemoBusinesses: tenant.maxDraftDemoBusinesses,
              maxTrialBusinesses: tenant.maxTrialBusinesses,
              maxPaidBusinesses: tenant.maxPaidBusinesses,
            })
            .from(tenant)
            .where(eq(tenant.id, access.tenantId))
            .limit(1),
          getTenantDefaultsSettings(),
          db
            .select({
              id: business.id,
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
                eq(business.tenantId, access.tenantId),
                eq(business.isTemplate, false),
                eq(business.status, "published"),
                ne(business.id, parsed.data.businessId)
              )
            ),
        ]);

      if (tenantRows[0]) {
        const quotas = resolveTenantQuotas(tenantRows[0], platformDefaults);
        if (entitlement === "trial") {
          const trialCount = publishedSiblings.filter(
            (item) => item.websiteEntitlement === "trial"
          ).length;
          if (trialCount >= quotas.trial) {
            return { ok: false, error: "trial_quota_exceeded" };
          }
        } else {
          const paidCount = publishedSiblings.filter(
            (item) => item.websiteEntitlement !== "trial"
          ).length;
          if (paidCount >= quotas.paid) {
            return { ok: false, error: "paid_quota_exceeded" };
          }
        }
      }
    }
  }

  const nextStatus: "draft" | "published" =
    parsed.data.mode === "publish" ? "published" : owned.status;

  try {
    if (parsed.data.mode === "publish") {
      await db
        .update(business)
        .set({
          slug: parsed.data.slug,
          content: parsed.data.content,
          publishedContent: parsed.data.content,
          publishedAt: new Date(),
          status: "published",
        })
        .where(
          and(
            eq(business.id, parsed.data.businessId),
            eq(business.tenantId, access.tenantId),
            eq(business.isTemplate, false)
          )
        );
    } else {
      await db
        .update(business)
        .set({
          slug: parsed.data.slug,
          content: parsed.data.content,
        })
        .where(
          and(
            eq(business.id, parsed.data.businessId),
            eq(business.tenantId, access.tenantId),
            eq(business.isTemplate, false)
          )
        );
    }
  } catch (error) {
    if (isBusinessSlugUniqueViolation(error)) {
      return { ok: false, error: "slug_taken" };
    }
    throw error;
  }

  if (owned.slug !== parsed.data.slug) {
    await provisionBusinessMediaFolders({
      slug: parsed.data.slug,
      businessTypeId: owned.businessTypeId,
    });
  }

  const previewToken = createDraftPreviewToken({
    businessId: parsed.data.businessId,
    slug: parsed.data.slug,
    userId: access.userId,
  });

  const hasUnpublishedChanges =
    parsed.data.mode === "draft" &&
    nextStatus === "published" &&
    JSON.stringify(parsed.data.content) !==
      JSON.stringify(owned.publishedContent ?? null);

  revalidatePath("/", "layout");

  return {
    ok: true,
    data: {
      slug: parsed.data.slug,
      status: nextStatus,
      hasUnpublishedChanges,
      previewToken,
    },
  };
}

export async function deleteBusinessAction(input: {
  businessId: string;
}): Promise<WebsiteActionResult<{ deletedId: string }>> {
  const parsed = deleteBusinessInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "invalid_input" };
  }

  const access = await getBusinessManageAccess(
    "business:delete",
    parsed.data.businessId
  );
  if (!access || access.isTemplate) {
    return { ok: false, error: "unauthorized" };
  }

  const deleted = await db
    .delete(business)
    .where(
      and(
        eq(business.id, parsed.data.businessId),
        eq(business.tenantId, access.tenantId),
        eq(business.isTemplate, false)
      )
    )
    .returning({ id: business.id });

  if (deleted.length === 0) {
    return { ok: false, error: "not_found" };
  }

  revalidatePath("/", "layout");

  return {
    ok: true,
    data: { deletedId: parsed.data.businessId },
  };
}
