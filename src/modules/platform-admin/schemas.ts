import { z } from "zod";
import { PLUGIN_KEYS, type PluginEntitlementStatus } from "@/modules/plugins/registry";

export const entitlementStatusSchema = z.enum([
  "free",
  "trial",
  "paid",
  "locked",
]);

export const tenantDefaultsSettingsSchema = z.object({
  defaultMaxBusinessesPerTenant: z.number().int().min(1).max(100),
  defaultSharedCustomersEnabled: z.boolean(),
  defaultPluginEntitlements: z.object({
    website: entitlementStatusSchema,
    users: entitlementStatusSchema,
    ai_assistant: entitlementStatusSchema,
    booking: entitlementStatusSchema,
  }),
});

export type TenantDefaultsSettings = z.infer<
  typeof tenantDefaultsSettingsSchema
>;

export const DEFAULT_TENANT_SETTINGS: TenantDefaultsSettings = {
  defaultMaxBusinessesPerTenant: 1,
  defaultSharedCustomersEnabled: false,
  defaultPluginEntitlements: {
    website: "free",
    users: "free",
    ai_assistant: "free",
    booking: "free",
  },
};

export const updateTenantRuntimeSchema = z.object({
  tenantId: z.string().min(1),
  maxBusinesses: z.number().int().min(1).max(100),
  sharedCustomersEnabled: z.boolean(),
});

export const updateBusinessPluginAdminSchema = z.object({
  businessId: z.string().min(1),
  pluginKey: z.enum(PLUGIN_KEYS),
  enabledInDraft: z.boolean(),
  enabledInLive: z.boolean(),
  entitlementStatus: entitlementStatusSchema,
});

export const ENTITLEMENT_OPTIONS: readonly PluginEntitlementStatus[] = [
  "free",
  "trial",
  "paid",
  "locked",
] as const;
