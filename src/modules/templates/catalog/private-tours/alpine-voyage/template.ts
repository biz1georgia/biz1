import type { TourSiteContent } from "@/modules/tours/schemas";
import type { WebsiteTemplateDefinition } from "../../../types";
import alpineVoyageContent from "./content.json";

export const alpineVoyageTemplate: WebsiteTemplateDefinition = {
  key: "alpine-voyage",
  demoSlug: "tours-demo",
  name: {
    ka: "ალპური მოგზაურობა",
    en: "Alpine Voyage",
    ru: "Альпийское путешествие",
  },
  description: {
    ka: "კერძო მძღოლის ავტოპარკი, ტურების პაკეტები და მანქანების თავისუფლების ჭკვიანი ჯავშანი.",
    en: "Private chauffeur fleet showcase, guided tour packages, and real-time vehicle availability booking.",
    ru: "Автопарк с водителем, авторские туры и умное бронирование с календарём занятости машин.",
  },
  themes: ["tours-alpine"],
  defaultThemeKey: "tours-alpine",
  defaultContent: alpineVoyageContent as unknown as TourSiteContent,
};
