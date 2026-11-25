import type { BrandConfig, NavItem } from "@/components/global-header";

export const SITE_BRAND: BrandConfig = {
  label: "AppTemplate",
  href: "/",
};

export const MAIN_NAV_ITEMS: readonly NavItem[] = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];
