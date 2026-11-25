import type { ReactNode } from "react";

export interface NavItem {
  label: string;
  href: string;
  external?: boolean;
}

export interface BrandConfig {
  label: string;
  href?: string;
}

export interface GlobalHeaderProps {
  brand?: BrandConfig;
  navItems?: readonly NavItem[];
  actions?: ReactNode;
  sticky?: boolean;
  showLanguageSwitcher?: boolean;
  showThemeToggle?: boolean;
  showUserMenu?: boolean;
  menuLabel?: string;
}
