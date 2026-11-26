import type { RestaurantContent } from "../schemas";
import rawSeed from "./restaurant-demo.json";

export const DEMO_RESTAURANT_BUSINESS_TYPE = rawSeed.businessType;
export const DEMO_RESTAURANT_CONTENT = rawSeed.content as RestaurantContent;
