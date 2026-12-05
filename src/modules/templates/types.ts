import type { LocalizedText } from "@/db/schema";
import type { TemplateKind } from "@/modules/plugins/registry";
import type { RestaurantContent } from "@/modules/websites/schemas";

export interface WebsiteTemplateDefinition {
  key: string;
  demoSlug: string;
  name: LocalizedText;
  description: LocalizedText;
  themePreset: string;
  defaultContent: RestaurantContent;
}

export interface ServiceTemplateDefinition {
  kind: Exclude<TemplateKind, "website">;
  key: string;
  name: LocalizedText;
  defaultConfig: Record<string, unknown>;
}

export interface BusinessTypeCatalogEntry {
  id: string;
  name: LocalizedText;
  description: LocalizedText;
  websiteTemplates: WebsiteTemplateDefinition[];
  serviceTemplates: ServiceTemplateDefinition[];
}
