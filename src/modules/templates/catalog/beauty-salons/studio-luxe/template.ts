import type { RestaurantContent } from "@/modules/websites/schemas";
import type { WebsiteTemplateDefinition } from "../../../types";
import studioLuxeContent from "./content.json";

export const studioLuxeSalonTemplate: WebsiteTemplateDefinition = {
  key: "studio-luxe",
  demoSlug: "salon-demo",
  name: {
    ka: "სტუდიო ლუქსი",
    en: "Studio Luxe",
    ru: "Студио Люкс",
  },
  description: {
    ka: "სილამაზის სალონის შაბლონი სერვისების პრაის-ლისტით, სივრცეებით, ჩაწერით და რუკით.",
    en: "Beauty salon template with service price list, studio spaces, booking, and map.",
    ru: "Шаблон салона красоты с прайс-листом, зонами студии, записью и картой.",
  },
  themes: ["salon-luxe"],
  defaultThemeKey: "salon-luxe",
  defaultContent: studioLuxeContent as RestaurantContent,
};
