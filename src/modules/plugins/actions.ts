"use server";

import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { businessPlugin } from "@/db/schema";
import { getTenantAccess } from "@/modules/access/access";
import {
  canPublishPlugin,
  DEFAULT_BUSINESS_PLUGINS,
  PLUGIN_KEYS,
  type PluginEntitlementStatus,
} from "./registry";

const togglePluginSchema = z.object({
  businessId: z.string().min(1),
  pluginKey: z.enum(PLUGIN_KEYS),
  enabledInDraft: z.boolean(),
  enabledInLive: z.boolean(),
});

export type PluginActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export async function toggleBusinessPluginAction(input: {
  businessId: string;
  pluginKey: (typeof PLUGIN_KEYS)[number];
  enabledInDraft: boolean;
  enabledInLive: boolean;
}): Promise<
  PluginActionResult<{
    enabledInDraft: boolean;
    enabledInLive: boolean;
    entitlementStatus: PluginEntitlementStatus;
  }>
> {
  const parsed = togglePluginSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "invalid_input" };
  }

  const access = await getTenantAccess("business:update", {
    businessId: parsed.data.businessId,
  });
  if (!access) {
    return { ok: false, error: "unauthorized" };
  }

  const [existing] = await db
    .select()
    .from(businessPlugin)
    .where(
      and(
        eq(businessPlugin.businessId, parsed.data.businessId),
        eq(businessPlugin.pluginKey, parsed.data.pluginKey)
      )
    )
    .limit(1);

  const def = DEFAULT_BUSINESS_PLUGINS.find(
    (item) => item.key === parsed.data.pluginKey
  )!;
  const entitlement: PluginEntitlementStatus =
    existing?.entitlementStatus ?? def.defaultEntitlement;

  if (parsed.data.enabledInLive && !canPublishPlugin(entitlement)) {
    return { ok: false, error: "entitlement_required" };
  }

  if (existing) {
    await db
      .update(businessPlugin)
      .set({
        enabledInDraft: parsed.data.enabledInDraft,
        enabledInLive: parsed.data.enabledInLive,
      })
      .where(eq(businessPlugin.id, existing.id));
  } else {
    await db.insert(businessPlugin).values({
      id: randomUUID(),
      businessId: parsed.data.businessId,
      pluginKey: parsed.data.pluginKey,
      enabledInDraft: parsed.data.enabledInDraft,
      enabledInLive: parsed.data.enabledInLive,
      entitlementStatus: entitlement,
      config: {},
    });
  }

  revalidatePath("/", "layout");

  return {
    ok: true,
    data: {
      enabledInDraft: parsed.data.enabledInDraft,
      enabledInLive: parsed.data.enabledInLive,
      entitlementStatus: entitlement,
    },
  };
}
