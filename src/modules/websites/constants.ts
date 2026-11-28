export const DRAFT_SUBDOMAIN_SUFFIX = "-draft";
export const DRAFT_PREVIEW_COOKIE = "biz1_draft_preview";

export const RESERVED_SLUGS = new Set([
  "www",
  "app",
  "admin",
  "api",
  "auth",
  "dashboard",
  "draft",
  "mail",
  "static",
  "assets",
  "docs",
  "onboarding",
  "signin",
  "signup",
  "login",
  "s",
]);

export const SLUG_REGEX = /^[a-z0-9](?:[a-z0-9-]{1,46}[a-z0-9])?$/;

/**
 * Shared character limits enforced on both Live Editor UI and server validation
 * so user-edited copy can never break the viewport-balanced skeleton layout.
 */
export const RESTAURANT_MAX_CHARS = {
  brandShort: 24,
  name: 50,
  badge: 36,
  subtitle: 180,
  address: 120,
  hours: 60,
  ctaLabel: 28,
  spaceTitle: 40,
  spaceDescription: 120,
  categoryLabel: 36,
  itemName: 60,
  itemDescription: 160,
  tag: 24,
} as const;
