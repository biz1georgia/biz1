import { DEMO_RESTAURANT_CONTENT } from "@/modules/websites/seed-data/restaurant-demo";
import type { WebsiteTemplateDefinition } from "../../../types";

export const classicWarmRestaurantTemplate: WebsiteTemplateDefinition = {
  key: "classic-warm",
  demoSlug: "demo",
  name: {
    ka: "კლასიკური თბილი",
    en: "Classic Warm",
    ru: "Классический тёплый",
  },
  description: {
    ka: "4-სექციანი რესტორნის შაბლონი სივრცეებით, QR მენიუთი, ჯავშნით და რუკით.",
    en: "4-section restaurant template with spaces gallery, QR menu, booking, and map.",
    ru: "4-секционный шаблон ресторана с залами, QR-меню, бронированием и картой.",
  },
  themes: ["restaurant-warm", "ink"],
  defaultThemeKey: "restaurant-warm",
  defaultContent: DEMO_RESTAURANT_CONTENT,
};
