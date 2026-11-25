import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["ka", "en", "ru"],
  defaultLocale: "ka",
  localePrefix: "as-needed",
});

export type AppLocale = (typeof routing.locales)[number];

export interface LocaleMeta {
  code: string;
  name: string;
}

export const LOCALE_META: Record<AppLocale, LocaleMeta> = {
  ka: { code: "KA", name: "ქართული" },
  en: { code: "EN", name: "English" },
  ru: { code: "RU", name: "Русский" },
};
