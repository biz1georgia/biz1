import "server-only";

import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  businessPlugin,
  businessTypeTemplate,
  type LocalizedText,
} from "@/db/schema";
import {
  DEFAULT_BUSINESS_PLUGINS,
  type PluginEntitlementStatus,
  type PluginKey,
} from "./registry";

export interface BusinessPluginRecord {
  pluginKey: PluginKey;
  enabledInDraft: boolean;
  enabledInLive: boolean;
  entitlementStatus: PluginEntitlementStatus;
  config: Record<string, unknown>;
}

export async function listBusinessPlugins(
  businessId: string
): Promise<BusinessPluginRecord[]> {
  const rows = await db
    .select()
    .from(businessPlugin)
    .where(eq(businessPlugin.businessId, businessId));

  const byKey = new Map(rows.map((row) => [row.pluginKey, row]));

  return DEFAULT_BUSINESS_PLUGINS.map((def) => {
    const existing = byKey.get(def.key);
    return {
      pluginKey: def.key,
      enabledInDraft: existing?.enabledInDraft ?? def.defaultEnabledInDraft,
      enabledInLive: existing?.enabledInLive ?? def.defaultEnabledInLive,
      entitlementStatus:
        existing?.entitlementStatus ?? def.defaultEntitlement,
      config: existing?.config ?? {},
    };
  });
}

export interface BusinessTypeTemplateItem {
  id: string;
  businessTypeId: string;
  templateKind: string;
  templateKey: string;
  name: LocalizedText | null;
  defaultConfig: Record<string, unknown>;
}

export async function listBusinessTypeTemplates(): Promise<
  BusinessTypeTemplateItem[]
> {
  const rows = await db
    .select()
    .from(businessTypeTemplate)
    .orderBy(
      asc(businessTypeTemplate.businessTypeId),
      asc(businessTypeTemplate.templateKind),
      asc(businessTypeTemplate.templateKey)
    );

  return rows.map((row) => ({
    id: row.id,
    businessTypeId: row.businessTypeId,
    templateKind: row.templateKind,
    templateKey: row.templateKey,
    name: row.name ?? null,
    defaultConfig: row.defaultConfig,
  }));
}
