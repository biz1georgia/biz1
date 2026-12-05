import type { BusinessTypeCatalogEntry } from "../../types";
import { cozyBistroCafeTemplate } from "./cozy-bistro/template";

export const cafeBarsCatalog: BusinessTypeCatalogEntry = {
  id: "cafe-bars",
  name: {
    ka: "კაფე-ბარები",
    en: "Cafe & Bars",
    ru: "Кафе и бары",
  },
  description: {
    ka: "კაფესა და ბარის ციფრული მენიუ, ზონების პრეზენტაცია, ჯავშანი და AI ასისტენტი.",
    en: "Cafe & bar digital menu, space showcase, booking, and AI assistant.",
    ru: "Цифровое меню кафе-бара, витрина залов, бронирование и AI-ассистент.",
  },
  websiteTemplates: [cozyBistroCafeTemplate],
  serviceTemplates: [
    {
      kind: "ai_assistant",
      key: "default",
      name: {
        ka: "კაფე-ბარის AI ასისტენტი",
        en: "Cafe & Bar AI Assistant",
        ru: "AI-ассистент кафе-бара",
      },
      defaultConfig: {
        mode: "demo_context",
        moderation: { maxWarnings: 3, cooldownMinutes: 5 },
      },
    },
    {
      kind: "booking",
      key: "default",
      name: {
        ka: "მაგიდის დაჯავშნა",
        en: "Table & Lounge Booking",
        ru: "Бронирование столиков",
      },
      defaultConfig: {
        defaultGuestOptions: ["2", "3", "4", "6", "8+"],
        defaultTime: "20:00",
      },
    },
  ],
};
