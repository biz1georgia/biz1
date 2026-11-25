export type ThemeIconName = "sun" | "moon" | "monitor" | "palette";

export interface ThemeOption {
  id: string;
  labelKey: string;
  icon: ThemeIconName;
}

/**
 * Central theme registry for `next-themes`.
 * To add a custom theme (e.g. "rose", "emerald"):
 * 1. Add an entry here (and matching translation key in messages/{ka,en,ru}.json).
 * 2. Define its CSS token overrides in `src/app/globals.css` (e.g. `.rose { --primary: ...; }`).
 */
export const APP_THEMES: readonly ThemeOption[] = [
  { id: "light", labelKey: "light", icon: "sun" },
  { id: "dark", labelKey: "dark", icon: "moon" },
  { id: "system", labelKey: "system", icon: "monitor" },
];

/** Theme class names passed to `next-themes` (`system` is handled automatically). */
export const THEME_IDS: string[] = APP_THEMES.filter(
  (theme) => theme.id !== "system"
).map((theme) => theme.id);
