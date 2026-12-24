import { cafeBistroPack } from "./packs/cafe-bistro";
import { inkPack } from "./packs/ink";
import { restaurantWarmPack } from "./packs/restaurant-warm";
import { salonLuxePack } from "./packs/salon-luxe";
import { toursAlpinePack } from "./packs/tours-alpine";
import type { SiteColorScheme, ThemeColorTokens, ThemePack } from "./types";

const THEME_KEY_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const THEME_PACKS: readonly ThemePack[] = [
  restaurantWarmPack,
  inkPack,
  cafeBistroPack,
  salonLuxePack,
  toursAlpinePack,
];

const packByKey = new Map(THEME_PACKS.map((pack) => [pack.key, pack]));

const warnedFallbacks = new Set<string>();

export function getThemePack(themeKey: string): ThemePack | undefined {
  return packByKey.get(themeKey);
}

export function isThemeAllowed(templateKey: string, themeKey: string): boolean {
  const pack = packByKey.get(themeKey);
  return Boolean(pack && pack.templateKeys.includes(templateKey));
}

export function listThemesForTemplate(templateKey: string): ThemePack[] {
  return THEME_PACKS.filter((pack) => pack.templateKeys.includes(templateKey));
}

export function assertThemeAllowed(templateKey: string, themeKey: string): ThemePack {
  const pack = packByKey.get(themeKey);
  if (!pack || !pack.templateKeys.includes(templateKey)) {
    throw new Error(`theme_not_allowed:${templateKey}:${themeKey}`);
  }
  return pack;
}

export function resolveThemeForTemplate(
  templateKey: string,
  themeKey: string | null | undefined
): ThemePack {
  const requested = themeKey?.trim() ?? "";
  if (requested && isThemeAllowed(templateKey, requested)) {
    return packByKey.get(requested)!;
  }

  const fallback = listThemesForTemplate(templateKey)[0] ?? restaurantWarmPack;
  const warningKey = `${templateKey}:${requested || "missing"}`;
  if (!warnedFallbacks.has(warningKey)) {
    warnedFallbacks.add(warningKey);
    console.warn(
      `[Themes] Theme "${requested || "missing"}" is not allowed for template "${templateKey}". Using "${fallback.key}".`
    );
  }
  return fallback;
}

function fontFamily(pack: ThemePack): string {
  return pack.fontPreset === "firago"
    ? '"FiraGO", sans-serif'
    : "var(--font-inter), var(--font-noto-georgian), sans-serif";
}

function tokenBlock(tokens: ThemeColorTokens): string {
  return [
    `--background: ${tokens.background};`,
    `--foreground: ${tokens.foreground};`,
    `--card: ${tokens.card};`,
    `--card-foreground: ${tokens.cardForeground};`,
    `--popover: ${tokens.card};`,
    `--popover-foreground: ${tokens.cardForeground};`,
    `--primary: ${tokens.primary};`,
    `--primary-foreground: ${tokens.primaryForeground};`,
    `--secondary: ${tokens.secondary};`,
    `--secondary-foreground: ${tokens.secondaryForeground};`,
    `--muted: ${tokens.muted};`,
    `--muted-foreground: ${tokens.mutedForeground};`,
    `--accent: ${tokens.accent};`,
    `--accent-foreground: ${tokens.accentForeground};`,
    `--border: ${tokens.border};`,
    `--input: ${tokens.input};`,
    `--ring: ${tokens.ring};`,
    `--radius: ${tokens.radius};`,
    `--site-border-width: ${tokens.borderWidth};`,
    `--site-heading-tracking: ${tokens.headingTracking};`,
    `--site-section-py: ${tokens.sectionPy};`,
  ].join(" ");
}

export function buildThemeCss(pack: ThemePack, scheme: SiteColorScheme): string {
  if (!THEME_KEY_PATTERN.test(pack.key)) {
    throw new Error(`invalid_theme_key:${pack.key}`);
  }

  const selector = `.site-theme[data-site-theme="${pack.key}"][data-site-scheme="${scheme}"]`;
  const behavior = [
    `${selector} { ${tokenBlock(pack.tokens[scheme])} --font-app-sans: ${fontFamily(pack)}; }`,
    `.site-theme[data-button-shape="pill"] :is([data-slot="button"], a[class*="rounded-lg"]) { border-radius: 999px; }`,
    `.site-theme[data-button-shape="square"] :is([data-slot="button"], a[class*="rounded-lg"]) { border-radius: 0.125rem; }`,
    `.site-theme[data-card="flat"] [data-slot="card"] { box-shadow: none; --tw-ring-shadow: 0 0 #0000; border: var(--site-border-width) solid var(--border); }`,
    `.site-theme[data-card="outline"] [data-slot="card"] { box-shadow: none; }`,
    `.site-theme[data-card="lifted"] [data-slot="card"] { box-shadow: 0 16px 32px -20px color-mix(in oklch, var(--foreground) 38%, transparent); }`,
    `.site-theme[data-image-frame="sharp"] .site-image-frame { border-radius: 0.125rem; }`,
    `.site-theme[data-image-frame="soft"] .site-image-frame { border-radius: calc(var(--radius) * 1.6); }`,
    `.site-theme[data-hover="lift"] [data-slot="card"] { transition: transform 180ms ease, box-shadow 180ms ease; }`,
    `.site-theme[data-hover="lift"] [data-slot="card"]:hover { transform: translateY(-3px); }`,
    `.site-theme[data-hover="tint"] [data-slot="card"]:hover { background: color-mix(in oklch, var(--card) 86%, var(--primary)); }`,
    `.site-theme .site-heading { letter-spacing: var(--site-heading-tracking); }`,
    `.site-theme .site-section { padding-block: var(--site-section-py); }`,
  ];

  return behavior.join("\n");
}

export function themeLabel(
  themeKey: string,
  locale: keyof ThemePack["name"]
): string {
  return getThemePack(themeKey)?.name[locale] ?? themeKey;
}
