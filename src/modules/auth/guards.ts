import { notFound } from "next/navigation";
import { redirect } from "@/i18n/navigation";
import {
  getBusinessManageAccess,
  getBusinessStaffAccess,
  getPlatformAccess,
  getTenantAccess,
  type BusinessManagePermission,
  type TenantAccessTarget,
} from "@/modules/access/access";
import type { PermissionForScope } from "@/modules/access/permissions";
import { getHostSession } from "@/modules/access/session";

export async function requireAuth(locale: string) {
  const current = await getHostSession();
  if (!current) {
    redirect({ href: "/signin", locale });
  }
  return current!;
}

export async function requirePlatformPermission(
  locale: string,
  permission: PermissionForScope<"platform">
) {
  const current = await requireAuth(locale);
  if (
    current.context.type !== "platform" ||
    !(await getPlatformAccess(permission))
  ) {
    notFound();
  }
  return current;
}

export async function requireBusinessPermission(
  locale: string,
  permission: PermissionForScope<"business">
) {
  const current = await requireAuth(locale);
  if (
    current.context.type !== "business" ||
    !(await getBusinessStaffAccess(permission))
  ) {
    notFound();
  }
  return current;
}

export async function requireTenantPermission(
  locale: string,
  permission: PermissionForScope<"tenant">,
  target: TenantAccessTarget
) {
  const current = await requireAuth(locale);
  if (current.context.type !== "platform") {
    notFound();
  }

  const access =
    "businessId" in target &&
    target.businessId &&
    isBusinessManagePermission(permission)
      ? await getBusinessManageAccess(permission, target.businessId)
      : await getTenantAccess(permission, target);
  if (!access) notFound();

  return current;
}

function isBusinessManagePermission(
  permission: PermissionForScope<"tenant">
): permission is BusinessManagePermission {
  return (
    permission === "business:read" ||
    permission === "business:update" ||
    permission === "business:delete"
  );
}
