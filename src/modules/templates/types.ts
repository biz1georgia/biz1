import type { LocalizedText } from "@/db/schema";
import type { TemplateKind } from "@/modules/plugins/registry";
import type { TourSiteContent } from "@/modules/tours/schemas";
import type { RestaurantContent } from "@/modules/websites/schemas";

export type WebsiteContentPayload = RestaurantContent | TourSiteContent;

export interface WebsiteTemplateDefinition {
  key: string;
  demoSlug: string;
  name: LocalizedText;
  description: LocalizedText;
  themes: readonly string[];
  defaultThemeKey: string;
  defaultContent: WebsiteContentPayload;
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
