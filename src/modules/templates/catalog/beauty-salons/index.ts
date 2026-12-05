import type { BusinessTypeCatalogEntry } from "../../types";
import { studioLuxeSalonTemplate } from "./studio-luxe/template";

export const beautySalonsCatalog: BusinessTypeCatalogEntry = {
  id: "beauty-salons",
  name: {
    ka: "სილამაზის სალონები",
    en: "Beauty Salons",
    ru: "Салоны красоты",
  },
  description: {
    ka: "სილამაზის სალონის ვიტრინა, სერვისების კატალოგი, ონლაინ ჩაწერა და AI ასისტენტი.",
    en: "Beauty salon showcase, services catalog, online booking, and AI assistant.",
    ru: "Витрина салона красоты, каталог услуг, онлайн-запись и AI-ассистент.",
  },
  websiteTemplates: [studioLuxeSalonTemplate],
  serviceTemplates: [
    {
      kind: "ai_assistant",
      key: "default",
      name: {
        ka: "სალონის AI ასისტენტი",
        en: "Salon AI Assistant",
        ru: "AI-ассистент салона",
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
        ka: "ვიზიტზე ჩაწერა",
        en: "Appointment Booking",
        ru: "Запись на приём",
      },
      defaultConfig: {
        defaultGuestOptions: ["1", "2"],
        defaultTime: "14:00",
      },
    },
  ],
};
