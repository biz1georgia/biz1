export const USER_TYPES = [
  "platformAdmin",
  "businessOwner",
  "appUser",
] as const;

export type UserType = (typeof USER_TYPES)[number];

export const SELECTABLE_USER_TYPES = ["businessOwner", "appUser"] as const;

export type SelectableUserType = (typeof SELECTABLE_USER_TYPES)[number];

export const USER_ROLES = ["super_admin", "owner", "customer"] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const DEFAULT_ROLE_BY_USER_TYPE: Record<UserType, UserRole> = {
  platformAdmin: "super_admin",
  businessOwner: "owner",
  appUser: "customer",
};

export const HOME_PATH_BY_USER_TYPE: Record<UserType, string> = {
  platformAdmin: "/dashboard",
  businessOwner: "/dashboard",
  appUser: "/profile",
};

export function hasDashboardAccess(userType: UserType): boolean {
  return userType === "platformAdmin" || userType === "businessOwner";
}

export function isPlatformAdminEmail(email: string): boolean {
  const raw = process.env.PLATFORM_ADMIN_EMAILS ?? "";
  if (!raw.trim()) return false;

  const normalized = email.trim().toLowerCase();
  return raw
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean)
    .includes(normalized);
}
