import type { FontPreset } from "@/config/fonts";
import type { LocalizedText } from "@/db/schema";

export type SiteColorScheme = "light" | "dark";

export type ButtonShape = "default" | "pill" | "square";
export type CardBehavior = "outline" | "lifted" | "flat";
export type ImageFrame = "sharp" | "soft";
export type HoverBehavior = "none" | "tint" | "lift";
export type SiteDensity = "compact" | "regular" | "roomy";

export interface ThemeColorTokens {
  background: string;
  foreground: string;
  card: string;
  cardForeground: string;
  primary: string;
  primaryForeground: string;
  secondary: string;
  secondaryForeground: string;
  muted: string;
  mutedForeground: string;
  accent: string;
  accentForeground: string;
  border: string;
  input: string;
  ring: string;
  radius: string;
  borderWidth: string;
  headingTracking: string;
  sectionPy: string;
}

export interface ThemeBehavior {
  buttonShape: ButtonShape;
  card: CardBehavior;
  imageFrame: ImageFrame;
  hover: HoverBehavior;
  density: SiteDensity;
}

export interface ThemePack {
  key: string;
  templateKeys: readonly string[];
  name: LocalizedText;
  fontPreset: FontPreset;
  tokens: Record<SiteColorScheme, ThemeColorTokens>;
  behavior: ThemeBehavior;
}
