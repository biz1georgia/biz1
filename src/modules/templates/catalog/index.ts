import { beautySalonsCatalog } from "./beauty-salons";
import { cafeBarsCatalog } from "./cafe-bars";
import { restaurantsCatalog } from "./restaurants";
import type { BusinessTypeCatalogEntry } from "../types";

export const TEMPLATE_CATALOG: readonly BusinessTypeCatalogEntry[] = [
  restaurantsCatalog,
  cafeBarsCatalog,
  beautySalonsCatalog,
] as const;

export function getBusinessTypeCatalog(
  businessTypeId: string
): BusinessTypeCatalogEntry | undefined {
  return TEMPLATE_CATALOG.find((entry) => entry.id === businessTypeId);
}
