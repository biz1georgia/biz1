import { TEMPLATE_CATALOG } from "@/modules/templates/catalog";
import {
  getThemePack,
  isThemeAllowed,
  listThemesForTemplate,
} from "./registry";

export function assertCatalogThemeIntegrity(): void {
  for (const entry of TEMPLATE_CATALOG) {
    for (const template of entry.websiteTemplates) {
      if (template.themes.length === 0) {
        throw new Error(`template_missing_themes:${template.key}`);
      }
      if (!template.themes.includes(template.defaultThemeKey)) {
        throw new Error(`template_default_theme_not_allowed:${template.key}`);
      }
      for (const themeKey of template.themes) {
        if (!getThemePack(themeKey)) {
          throw new Error(`theme_pack_missing:${themeKey}`);
        }
        if (!isThemeAllowed(template.key, themeKey)) {
          throw new Error(`theme_not_allowed:${template.key}:${themeKey}`);
        }
      }
      const registered = listThemesForTemplate(template.key).map((pack) => pack.key);
      for (const themeKey of registered) {
        if (!template.themes.includes(themeKey)) {
          throw new Error(`theme_not_declared:${template.key}:${themeKey}`);
        }
      }
    }
  }
}
