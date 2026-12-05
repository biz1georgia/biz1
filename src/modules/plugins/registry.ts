export const PLUGIN_KEYS = [
  "website",
  "users",
  "ai_assistant",
  "booking",
] as const;

export type PluginKey = (typeof PLUGIN_KEYS)[number];

export const TEMPLATE_KINDS = ["website", "ai_assistant", "booking"] as const;

export type TemplateKind = (typeof TEMPLATE_KINDS)[number];

export type PluginEntitlementStatus = "free" | "trial" | "paid" | "locked";

export interface PluginDefinition {
  key: PluginKey;
  navSegment: string;
  defaultEnabledInDraft: boolean;
  defaultEnabledInLive: boolean;
  defaultEntitlement: PluginEntitlementStatus;
}

export const DEFAULT_BUSINESS_PLUGINS: readonly PluginDefinition[] = [
  {
    key: "website",
    navSegment: "website",
    defaultEnabledInDraft: true,
    defaultEnabledInLive: true,
    defaultEntitlement: "free",
  },
  {
    key: "users",
    navSegment: "users",
    defaultEnabledInDraft: true,
    defaultEnabledInLive: true,
    defaultEntitlement: "free",
  },
  {
    key: "ai_assistant",
    navSegment: "ai-assistant",
    defaultEnabledInDraft: true,
    defaultEnabledInLive: true,
    defaultEntitlement: "free",
  },
  {
    key: "booking",
    navSegment: "booking",
    defaultEnabledInDraft: true,
    defaultEnabledInLive: true,
    defaultEntitlement: "free",
  },
] as const;

export function canPublishPlugin(status: PluginEntitlementStatus): boolean {
  return status === "free" || status === "trial" || status === "paid";
}

export function isPluginActiveOnSite(
  plugin: {
    enabledInDraft: boolean;
    enabledInLive: boolean;
    entitlementStatus: PluginEntitlementStatus;
  },
  mode: "draft" | "live"
): boolean {
  if (mode === "draft") {
    return plugin.enabledInDraft;
  }
  return plugin.enabledInLive && canPublishPlugin(plugin.entitlementStatus);
}
