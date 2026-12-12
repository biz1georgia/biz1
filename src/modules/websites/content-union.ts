import { z } from "zod";
import {
  isTourSiteContent,
  tourSiteContentSchema,
  type TourSiteContent,
} from "@/modules/tours/schemas";
import {
  restaurantContentSchema,
  type RestaurantContent,
} from "./schemas";

export const anyWebsiteContentSchema = z.union([
  tourSiteContentSchema,
  restaurantContentSchema,
]);

export type AnyWebsiteContent = TourSiteContent | RestaurantContent;

export function parseAnyWebsiteContent(raw: unknown) {
  if (isTourSiteContent(raw)) {
    return tourSiteContentSchema.safeParse(raw);
  }
  return restaurantContentSchema.safeParse(raw);
}
