import { headers } from "next/headers";
import { redirect } from "@/i18n/navigation";
import { auth, type AuthSession, type AuthUser } from "./auth";
import {
  DEFAULT_ROLE_BY_USER_TYPE,
  HOME_PATH_BY_USER_TYPE,
  USER_TYPES,
  hasScopedRole,
  isRoleAllowedForUserType,
  type RoleForUserType,
  type UserType,
} from "./roles";

function normalizeUser(raw: AuthSession["user"]): AuthUser {
  const userType: UserType = USER_TYPES.includes(raw.userType as UserType)
    ? (raw.userType as UserType)
    : "appUser";
  const role = isRoleAllowedForUserType(userType, raw.role)
    ? raw.role
    : DEFAULT_ROLE_BY_USER_TYPE[userType];

  return {
    ...raw,
    userType,
    role,
    onboardingCompleted: Boolean(raw.onboardingCompleted),
  };
}

export async function getCurrentSession(): Promise<{
  session: AuthSession["session"];
  user: AuthUser;
} | null> {
  const requestHeaders = await headers();

  try {
    const data = await auth.api.getSession({
      headers: requestHeaders,
    });
    if (!data) return null;

    return {
      session: data.session,
      user: normalizeUser(data.user),
    };
  } catch (error) {
    console.error("[Auth] Failed to resolve current session:", error);
    return null;
  }
}

export function getPostAuthRedirectPath(
  user: Pick<AuthUser, "userType" | "onboardingCompleted">
): string {
  if (!user.onboardingCompleted) {
    return "/onboarding";
  }
  return HOME_PATH_BY_USER_TYPE[user.userType] ?? "/dashboard";
}

export async function requireAuth(locale: string) {
  const current = await getCurrentSession();
  if (!current) {
    redirect({ href: "/signin", locale });
  }
  return current!;
}

export async function requireOnboardedUser(locale: string) {
  const current = await requireAuth(locale);
  if (!current.user.onboardingCompleted) {
    redirect({ href: "/onboarding", locale });
  }
  return current;
}

export async function requireUserType(
  locale: string,
  allowedTypes: readonly UserType[]
) {
  const current = await requireOnboardedUser(locale);
  if (!allowedTypes.includes(current.user.userType)) {
    redirect({
      href: HOME_PATH_BY_USER_TYPE[current.user.userType],
      locale,
    });
  }
  return current;
}

export async function requireScopedRole<T extends UserType>(
  locale: string,
  scope: T,
  allowedRoles: readonly RoleForUserType<T>[]
) {
  const current = await requireOnboardedUser(locale);
  if (!hasScopedRole(current.user, scope, allowedRoles)) {
    redirect({
      href: HOME_PATH_BY_USER_TYPE[current.user.userType],
      locale,
    });
  }
  return current;
}
