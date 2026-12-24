import { assertCatalogThemeIntegrity } from "@/modules/themes/integrity";

assertCatalogThemeIntegrity();

export {
  getBusinessTypeCatalog,
  getWebsiteTemplate,
  TEMPLATE_CATALOG,
} from "./catalog";
export type {
  BusinessTypeCatalogEntry,
  ServiceTemplateDefinition,
  WebsiteTemplateDefinition,
} from "./types";
