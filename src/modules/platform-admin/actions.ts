"use server";

import { randomUUID } from "node:crypto";
import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
  business,
  businessPlugin,
  platformSetting,
  pluginTrialRequest,
  tenant,
} from "@/db/schema";
import { getPlatformAccess } from "@/modules/access/access";
import {
  canPublishPlugin,
  type PluginEntitlementStatus,
  type PluginKey,
} from "@/modules/plugins/registry";
import { getTenantDefaultsSettings } from "./queries";
import {
  DEFAULT_TENANT_SETTINGS,
  policyToDefaultEntitlement,
  resolveTenantQuotas,
  reviewTrialRequestSchema,
  tenantDefaultsSettingsSchema,
  updateBusinessPluginAdminSchema,
  updateTenantRuntimeSchema,
  type TenantDefaultsSettings,
  type TenantQuotaOverrides,
} from "./schemas";

export type PlatformAdminActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string };

const TENANT_DEFAULTS_KEY = "tenant_defaults";

export async function updateTenantDefaultsSettingsAction(
  input: TenantDefaultsSettings
): Promise<PlatformAdminActionResult<TenantDefaultsSettings>> {
  const access = await getPlatformAccess("tenant:manage");
  if (!access) {
    return { ok: false, error: "unauthorized" };
  }

  const parsed = tenantDefaultsSettingsSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "invalid_input" };
  }

  const normalized: TenantDefaultsSettings = {
    defaultMaxDraftDemoBusinesses:
      parsed.data.defaultMaxDraftDemoBusinesses ??
      DEFAULT_TENANT_SETTINGS.defaultMaxDraftDemoBusinesses,
    defaultMaxTrialBusinesses:
      parsed.data.defaultMaxTrialBusinesses ??
      DEFAULT_TENANT_SETTINGS.defaultMaxTrialBusinesses,
    defaultMaxPaidBusinesses:
      parsed.data.defaultMaxPaidBusinesses ??
      DEFAULT_TENANT_SETTINGS.defaultMaxPaidBusinesses,
    defaultSharedCustomersEnabled: parsed.data.defaultSharedCustomersEnabled,
    pluginLivePolicies:
      parsed.data.pluginLivePolicies ?? input.pluginLivePolicies,
    defaultPluginEntitlements: parsed.data.pluginLivePolicies
      ? {
          website: policyToDefaultEntitlement(
            parsed.data.pluginLivePolicies.website
          ),
          users: policyToDefaultEntitlement(
            parsed.data.pluginLivePolicies.users
          ),
          ai_assistant: policyToDefaultEntitlement(
            parsed.data.pluginLivePolicies.ai_assistant
          ),
          booking: policyToDefaultEntitlement(
            parsed.data.pluginLivePolicies.booking
          ),
        }
      : parsed.data.defaultPluginEntitlements,
  };

  await db
    .insert(platformSetting)
    .values({
      key: TENANT_DEFAULTS_KEY,
      value: normalized as unknown as Record<string, unknown>,
    })
    .onConflictDoUpdate({
      target: platformSetting.key,
      set: {
        value: normalized as unknown as Record<string, unknown>,
        updatedAt: new Date(),
      },
    });

  revalidatePath("/dashboard/p/tenants", "layout");
  revalidatePath("/dashboard", "layout");

  return { ok: true, data: normalized };
}

export async function updateTenantRuntimeAction(input: {
  tenantId: string;
  maxDraftDemoBusinesses: number | null;
  maxTrialBusinesses: number | null;
  maxPaidBusinesses: number | null;
  sharedCustomersEnabled: boolean;
}): Promise<
  PlatformAdminActionResult<
    TenantQuotaOverrides & { sharedCustomersEnabled: boolean }
  >
> {
  const access = await getPlatformAccess("tenant:manage");
  if (!access) {
    return { ok: false, error: "unauthorized" };
  }

  const parsed = updateTenantRuntimeSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "invalid_input" };
  }

  await db
    .update(tenant)
    .set({
      maxDraftDemoBusinesses: parsed.data.maxDraftDemoBusinesses,
      maxTrialBusinesses: parsed.data.maxTrialBusinesses,
      maxPaidBusinesses: parsed.data.maxPaidBusinesses,
      sharedCustomersEnabled: parsed.data.sharedCustomersEnabled,
    })
    .where(eq(tenant.id, parsed.data.tenantId));

  revalidatePath("/dashboard/p/tenants", "layout");
  revalidatePath("/dashboard", "layout");

  return {
    ok: true,
    data: {
      maxDraftDemoBusinesses: parsed.data.maxDraftDemoBusinesses,
      maxTrialBusinesses: parsed.data.maxTrialBusinesses,
      maxPaidBusinesses: parsed.data.maxPaidBusinesses,
      sharedCustomersEnabled: parsed.data.sharedCustomersEnabled,
    },
  };
}

export async function updateBusinessPluginAdminAction(input: {
  businessId: string;
  pluginKey: PluginKey;
  enabledInDraft: boolean;
  enabledInLive: boolean;
  entitlementStatus: PluginEntitlementStatus;
}): Promise<
  PlatformAdminActionResult<{
    enabledInDraft: boolean;
    enabledInLive: boolean;
    entitlementStatus: PluginEntitlementStatus;
  }>
> {
  const access = await getPlatformAccess("tenant:manage");
  if (!access) {
    return { ok: false, error: "unauthorized" };
  }

  const parsed = updateBusinessPluginAdminSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "invalid_input" };
  }

  const effectiveLive =
    parsed.data.enabledInLive &&
    canPublishPlugin(parsed.data.entitlementStatus);

  const [existing] = await db
    .select({ id: businessPlugin.id })
    .from(businessPlugin)
    .where(
      and(
        eq(businessPlugin.businessId, parsed.data.businessId),
        eq(businessPlugin.pluginKey, parsed.data.pluginKey)
      )
    )
    .limit(1);

  if (existing) {
    await db
      .update(businessPlugin)
      .set({
        enabledInDraft: parsed.data.enabledInDraft,
        enabledInLive: effectiveLive,
        entitlementStatus: parsed.data.entitlementStatus,
      })
      .where(eq(businessPlugin.id, existing.id));
  } else {
    await db.insert(businessPlugin).values({
      id: randomUUID(),
      businessId: parsed.data.businessId,
      pluginKey: parsed.data.pluginKey,
      enabledInDraft: parsed.data.enabledInDraft,
      enabledInLive: effectiveLive,
      entitlementStatus: parsed.data.entitlementStatus,
      config: {},
    });
  }

  revalidatePath("/", "layout");

  return {
    ok: true,
    data: {
      enabledInDraft: parsed.data.enabledInDraft,
      enabledInLive: effectiveLive,
      entitlementStatus: parsed.data.entitlementStatus,
    },
  };
}

export async function reviewPluginTrialRequestAction(input: {
  requestId: string;
  decision: "approved" | "rejected";
}): Promise<
  PlatformAdminActionResult<{ status: "approved" | "rejected" }>
> {
  const access = await getPlatformAccess("tenant:manage");
  if (!access) {
    return { ok: false, error: "unauthorized" };
  }

  const parsed = reviewTrialRequestSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "invalid_input" };
  }

  const [existingReq] = await db
    .select()
    .from(pluginTrialRequest)
    .where(eq(pluginTrialRequest.id, parsed.data.requestId))
    .limit(1);

  if (!existingReq) {
    return { ok: false, error: "not_found" };
  }

  if (parsed.data.decision === "approved" && existingReq.pluginKey === "website") {
    const [tenantRow, defaults, otherTrialWebsites] = await Promise.all([
      db
        .select({
          maxDraftDemoBusinesses: tenant.maxDraftDemoBusinesses,
          maxTrialBusinesses: tenant.maxTrialBusinesses,
          maxPaidBusinesses: tenant.maxPaidBusinesses,
        })
        .from(tenant)
        .where(eq(tenant.id, existingReq.tenantId))
        .limit(1),
      getTenantDefaultsSettings(),
      db
        .select({ businessId: business.id })
        .from(business)
        .innerJoin(
          businessPlugin,
          and(
            eq(businessPlugin.businessId, business.id),
            eq(businessPlugin.pluginKey, "website")
          )
        )
        .where(
          and(
            eq(business.tenantId, existingReq.tenantId),
            eq(business.isTemplate, false),
            ne(business.id, existingReq.businessId),
            eq(businessPlugin.entitlementStatus, "trial")
          )
        ),
    ]);

    if (tenantRow[0]) {
      const quotas = resolveTenantQuotas(tenantRow[0], defaults);
      if (otherTrialWebsites.length >= quotas.trial) {
        return { ok: false, error: "trial_quota_exceeded" };
      }
    }
  }

  await db.transaction(async (tx) => {
    await tx
      .update(pluginTrialRequest)
      .set({
        status: parsed.data.decision,
        reviewedByUserId: access.userId,
        reviewedAt: new Date(),
      })
      .where(eq(pluginTrialRequest.id, existingReq.id));

    if (parsed.data.decision === "approved") {
      const [existingPlugin] = await tx
        .select({ id: businessPlugin.id })
        .from(businessPlugin)
        .where(
          and(
            eq(businessPlugin.businessId, existingReq.businessId),
            eq(businessPlugin.pluginKey, existingReq.pluginKey)
          )
        )
        .limit(1);

      if (existingPlugin) {
        await tx
          .update(businessPlugin)
          .set({
            entitlementStatus: "trial",
            enabledInLive: true,
          })
          .where(eq(businessPlugin.id, existingPlugin.id));
      } else {
        await tx.insert(businessPlugin).values({
          id: randomUUID(),
          businessId: existingReq.businessId,
          pluginKey: existingReq.pluginKey,
          enabledInDraft: true,
          enabledInLive: true,
          entitlementStatus: "trial",
          config: {},
        });
      }
    }
  });

  revalidatePath("/", "layout");

  return { ok: true, data: { status: parsed.data.decision } };
}
