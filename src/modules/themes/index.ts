export { SiteThemeRoot } from "./components/SiteThemeRoot";
export { assertCatalogThemeIntegrity } from "./integrity";
export {
  assertThemeAllowed,
  getThemePack,
  isThemeAllowed,
  listThemesForTemplate,
  resolveThemeForTemplate,
  themeLabel,
  THEME_PACKS,
} from "./registry";
export type {
  SiteColorScheme,
  ThemeBehavior,
  ThemePack,
} from "./types";
