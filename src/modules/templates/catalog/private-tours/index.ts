import type { BusinessTypeCatalogEntry } from "../../types";
import { alpineVoyageTemplate } from "./alpine-voyage/template";

export const privateToursCatalog: BusinessTypeCatalogEntry = {
  id: "private-tours",
  name: {
    ka: "ტურები და კერძო მძღოლი",
    en: "Private Tours & Driver",
    ru: "Частные туры и водитель",
  },
  description: {
    ka: "კერძო მძღოლისა და ტურების ვიტრინა — მანქანის დაქირავება მძღოლით, საავტორო ტურები და თავისუფალი თარიღების კონტროლი.",
    en: "Private driver & guided tours storefront — vehicle + driver hire, tour packages, and live vehicle availability.",
    ru: "Витрина частного водителя и туров — аренда авто с водителем, туры и контроль занятости машин.",
  },
  websiteTemplates: [alpineVoyageTemplate],
  serviceTemplates: [
    {
      kind: "ai_assistant",
      key: "default",
      name: {
        ka: "ტურების AI ასისტენტი",
        en: "Tours & Fleet AI Assistant",
        ru: "AI-ассистент туров",
      },
      defaultConfig: {
        mode: "demo_context",
        moderation: { maxWarnings: 3, cooldownMinutes: 5 },
      },
    },
    {
      kind: "booking",
      key: "dual_fleet",
      name: {
        ka: "ორმაგი ჯავშანი (მანქანა + ტურები)",
        en: "Dual Fleet & Tour Booking",
        ru: "Двойное бронирование (авто + туры)",
      },
      defaultConfig: {
        modes: ["vehicle_only", "tour_package"],
        enforceVehicleAvailability: true,
      },
    },
  ],
};
