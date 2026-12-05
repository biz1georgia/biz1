import type { BusinessTypeCatalogEntry } from "../../types";
import { classicWarmRestaurantTemplate } from "./classic-warm/template";

export const restaurantsCatalog: BusinessTypeCatalogEntry = {
  id: "restaurants",
  name: {
    ka: "რესტორნები",
    en: "Restaurants",
    ru: "Рестораны",
  },
  description: {
    ka: "რესტორნის ვიტრინა, ციფრული QR მენიუ, მაგიდის ჯავშანი და AI ასისტენტი.",
    en: "Restaurant showcase, digital QR menu, table booking, and AI assistant.",
    ru: "Витрина ресторана, цифровое QR-меню, бронирование столиков и AI-ассистент.",
  },
  websiteTemplates: [classicWarmRestaurantTemplate],
  serviceTemplates: [
    {
      kind: "ai_assistant",
      key: "default",
      name: {
        ka: "რესტორნის AI ასისტენტი",
        en: "Restaurant AI Assistant",
        ru: "AI-ассистент ресторана",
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
        en: "Table Booking",
        ru: "Бронирование столиков",
      },
      defaultConfig: {
        defaultGuestOptions: ["2", "3", "4", "6", "8", "10+"],
        defaultTime: "19:00",
      },
    },
  ],
};
