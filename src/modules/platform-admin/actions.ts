"use server";

import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { businessPlugin, platformSetting, tenant } from "@/db/schema";
import { getPlatformAccess } from "@/modules/access/access";
import {
  canPublishPlugin,
  type PluginEntitlementStatus,
  type PluginKey,
} from "@/modules/plugins/registry";
import {
  tenantDefaultsSettingsSchema,
  updateBusinessPluginAdminSchema,
  updateTenantRuntimeSchema,
  type TenantDefaultsSettings,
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

  await db
    .insert(platformSetting)
    .values({
      key: TENANT_DEFAULTS_KEY,
      value: parsed.data,
    })
    .onConflictDoUpdate({
      target: platformSetting.key,
      set: {
        value: parsed.data,
        updatedAt: new Date(),
      },
    });

  revalidatePath("/dashboard/tenants", "layout");

  return { ok: true, data: parsed.data };
}

export async function updateTenantRuntimeAction(input: {
  tenantId: string;
  maxBusinesses: number;
  sharedCustomersEnabled: boolean;
}): Promise<
  PlatformAdminActionResult<{
    maxBusinesses: number;
    sharedCustomersEnabled: boolean;
  }>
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
      maxBusinesses: parsed.data.maxBusinesses,
      sharedCustomersEnabled: parsed.data.sharedCustomersEnabled,
    })
    .where(eq(tenant.id, parsed.data.tenantId));

  revalidatePath("/dashboard/tenants", "layout");
  revalidatePath("/dashboard", "layout");

  return {
    ok: true,
    data: {
      maxBusinesses: parsed.data.maxBusinesses,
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
