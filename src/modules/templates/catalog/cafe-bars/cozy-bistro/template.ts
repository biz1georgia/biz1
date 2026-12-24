import type { RestaurantContent } from "@/modules/websites/schemas";
import type { WebsiteTemplateDefinition } from "../../../types";
import cozyBistroContent from "./content.json";

export const cozyBistroCafeTemplate: WebsiteTemplateDefinition = {
  key: "cozy-bistro",
  demoSlug: "cafe-demo",
  name: {
    ka: "მყუდრო ბისტრო",
    en: "Cozy Bistro",
    ru: "Уютное бистро",
  },
  description: {
    ka: "კაფე-ბარის შაბლონი სასმელების მენიუთი, ლაუნჯ-ზონებით, ჯავშნით და რუკით.",
    en: "Cafe & bar template with drinks menu, lounge spaces, booking, and map.",
    ru: "Шаблон кафе-бара с картой напитков, лаунж-зонами, бронью и картой.",
  },
  themes: ["cafe-bistro"],
  defaultThemeKey: "cafe-bistro",
  defaultContent: cozyBistroContent as RestaurantContent,
};
