import { beautySalonsCatalog } from "./beauty-salons";
import { cafeBarsCatalog } from "./cafe-bars";
import { privateToursCatalog } from "./private-tours";
import { restaurantsCatalog } from "./restaurants";
import type { BusinessTypeCatalogEntry } from "../types";

export const TEMPLATE_CATALOG: readonly BusinessTypeCatalogEntry[] = [
  restaurantsCatalog,
  cafeBarsCatalog,
  beautySalonsCatalog,
  privateToursCatalog,
] as const;

export function getBusinessTypeCatalog(
  businessTypeId: string
): BusinessTypeCatalogEntry | undefined {
  return TEMPLATE_CATALOG.find((entry) => entry.id === businessTypeId);
}

export function getWebsiteTemplate(businessTypeId: string, templateKey: string) {
  return getBusinessTypeCatalog(businessTypeId)?.websiteTemplates.find(
    (template) => template.key === templateKey
  );
}
