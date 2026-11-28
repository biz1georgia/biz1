export const BUSINESS_USER_TYPES = ["customer", "staff"] as const;

export type BusinessUserType = (typeof BUSINESS_USER_TYPES)[number];

export const BUSINESS_USER_ROLES = [
  "customer",
  "vip",
  "manager",
  "admin",
] as const;

export type BusinessUserRole = (typeof BUSINESS_USER_ROLES)[number];

export const DEFAULT_BUSINESS_USER_ROLE: BusinessUserRole = "customer";

export const TENANT_USER_ROLES = ["admin", "reviewer"] as const;

export type TenantUserRole = (typeof TENANT_USER_ROLES)[number];

export const DEFAULT_TENANT_USER_ROLE: TenantUserRole = "reviewer";

export function isBusinessUserType(value: unknown): value is BusinessUserType {
  return (BUSINESS_USER_TYPES as readonly unknown[]).includes(value);
}

export function isBusinessUserRole(value: unknown): value is BusinessUserRole {
  return (BUSINESS_USER_ROLES as readonly unknown[]).includes(value);
}

export function isTenantUserRole(value: unknown): value is TenantUserRole {
  return (TENANT_USER_ROLES as readonly unknown[]).includes(value);
}

export const BUSINESS_USER_SESSION_COOKIE = "biz1_business_session";
export const BUSINESS_USER_SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;