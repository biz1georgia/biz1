export const ROLES_BY_USER_TYPE = {
  platformAdmin: ["super_admin"],
  tenant: ["owner"],
  appUser: ["customer"],
} as const;

export const USER_TYPES = [
  "platformAdmin",
  "tenant",
  "appUser",
] as const;

export type UserType = (typeof USER_TYPES)[number];

export type RoleForUserType<T extends UserType> =
  (typeof ROLES_BY_USER_TYPE)[T][number];

export type UserRole = RoleForUserType<UserType>;

export type ScopedUserIdentity = {
  [K in UserType]: { userType: K; role: RoleForUserType<K> };
}[UserType];

export const SELECTABLE_USER_TYPES = ["tenant", "appUser"] as const;

export type SelectableUserType = (typeof SELECTABLE_USER_TYPES)[number];

export const DEFAULT_ROLE_BY_USER_TYPE: {
  [K in UserType]: RoleForUserType<K>;
} = {
  platformAdmin: "super_admin",
  tenant: "owner",
  appUser: "customer",
};

export const HOME_PATH_BY_USER_TYPE: Record<UserType, string> = {
  platformAdmin: "/dashboard",
  tenant: "/dashboard",
  appUser: "/dashboard",
};

export function isRoleAllowedForUserType<T extends UserType>(
  userType: T,
  role: unknown
): role is RoleForUserType<T> {
  return (ROLES_BY_USER_TYPE[userType] as readonly unknown[]).includes(role);
}

export function hasScopedRole<T extends UserType>(
  user: { userType: UserType; role: UserRole },
  scope: T,
  allowedRoles: readonly RoleForUserType<T>[]
): boolean {
  return (
    user.userType === scope &&
    (allowedRoles as readonly UserRole[]).includes(user.role)
  );
}

export function hasDashboardAccess(userType: UserType): boolean {
  return USER_TYPES.includes(userType);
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
