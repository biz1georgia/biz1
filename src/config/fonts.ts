import {
  Geist_Mono,
  Inter,
  Noto_Sans_Georgian,
  Noto_Serif_Georgian,
} from "next/font/google";
import "@fontsource/firago/400.css";
import "@fontsource/firago/500.css";
import "@fontsource/firago/600.css";
import "@fontsource/firago/700.css";

export const inter = Inter({
  subsets: ["latin", "cyrillic"],
  variable: "--font-inter",
  display: "swap",
});

export const notoSansGeorgian = Noto_Sans_Georgian({
  subsets: ["georgian", "latin"],
  variable: "--font-noto-georgian",
  display: "swap",
});

export const notoSerifGeorgian = Noto_Serif_Georgian({
  subsets: ["georgian", "latin"],
  variable: "--font-noto-serif-georgian",
  display: "swap",
});

export const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

export type FontPreset = "inter-noto" | "firago";

/**
 * Switch active EN / KA / RU font preset in one place:
 * - "inter-noto" : Inter (EN + RU) + Noto Sans Georgian (KA)
 * - "firago"     : FiraGO (self-hosted via @fontsource/firago, EN + KA + RU)
 */
export const ACTIVE_FONT_PRESET: FontPreset = "inter-noto";

export const fontVariablesClass = [
  inter.variable,
  notoSansGeorgian.variable,
  notoSerifGeorgian.variable,
  geistMono.variable,
].join(" ");
