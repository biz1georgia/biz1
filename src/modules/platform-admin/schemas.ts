import { z } from "zod";
import {
  PLUGIN_KEYS,
  type PluginEntitlementStatus,
} from "@/modules/plugins/registry";

export const entitlementStatusSchema = z.enum([
  "free",
  "trial",
  "paid",
  "locked",
]);

export const pluginPricingModelSchema = z.enum([
  "free",
  "trial_monthly",
  "trial_yearly",
  "paid_only",
]);

export type PluginPricingModel = z.infer<typeof pluginPricingModelSchema>;

export const PLUGIN_PRICING_MODELS: readonly PluginPricingModel[] = [
  "free",
  "trial_monthly",
  "trial_yearly",
  "paid_only",
] as const;

export const pluginLivePolicySchema = z.object({
  model: pluginPricingModelSchema,
  trialDays: z.number().int().min(0).max(90),
  priceAmount: z.number().min(0).max(100000),
  currency: z.string().trim().min(1).max(8),
});

export type PluginLivePolicy = z.infer<typeof pluginLivePolicySchema>;

export const DEFAULT_PLUGIN_LIVE_POLICY: PluginLivePolicy = {
  model: "free",
  trialDays: 14,
  priceAmount: 0,
  currency: "₾",
};

export const tenantDefaultsSettingsSchema = z.object({
  defaultMaxBusinessesPerTenant: z.number().int().min(1).max(100),
  defaultSharedCustomersEnabled: z.boolean(),
  defaultPluginEntitlements: z.object({
    website: entitlementStatusSchema,
    users: entitlementStatusSchema,
    ai_assistant: entitlementStatusSchema,
    booking: entitlementStatusSchema,
  }),
  pluginLivePolicies: z
    .object({
      website: pluginLivePolicySchema,
      users: pluginLivePolicySchema,
      ai_assistant: pluginLivePolicySchema,
      booking: pluginLivePolicySchema,
    })
    .optional(),
});

export interface TenantDefaultsSettings {
  defaultMaxBusinessesPerTenant: number;
  defaultSharedCustomersEnabled: boolean;
  defaultPluginEntitlements: Record<
    (typeof PLUGIN_KEYS)[number],
    PluginEntitlementStatus
  >;
  pluginLivePolicies: Record<(typeof PLUGIN_KEYS)[number], PluginLivePolicy>;
}

export const DEFAULT_TENANT_SETTINGS: TenantDefaultsSettings = {
  defaultMaxBusinessesPerTenant: 1,
  defaultSharedCustomersEnabled: false,
  defaultPluginEntitlements: {
    website: "free",
    users: "free",
    ai_assistant: "free",
    booking: "free",
  },
  pluginLivePolicies: {
    website: { ...DEFAULT_PLUGIN_LIVE_POLICY },
    users: { ...DEFAULT_PLUGIN_LIVE_POLICY },
    ai_assistant: { ...DEFAULT_PLUGIN_LIVE_POLICY },
    booking: { ...DEFAULT_PLUGIN_LIVE_POLICY },
  },
};

export function policyToDefaultEntitlement(
  policy: PluginLivePolicy
): PluginEntitlementStatus {
  return policy.model === "free" ? "free" : "locked";
}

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

export const reviewTrialRequestSchema = z.object({
  requestId: z.string().min(1),
  decision: z.enum(["approved", "rejected"]),
});

export const ENTITLEMENT_OPTIONS: readonly PluginEntitlementStatus[] = [
  "free",
  "trial",
  "paid",
  "locked",
] as const;
