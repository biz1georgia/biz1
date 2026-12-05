import "server-only";

import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  business,
  businessCustomer,
  businessStaff,
  platformMember,
  role,
  rolePermission,
  tenantCustomer,
  tenantMember,
  tenantMemberBusiness,
  tenant,
} from "@/db/schema";
import {
  isPermissionForScope,
  type PermissionForScope,
} from "./permissions";
import { getHostSession } from "./session";

type RoleScope =
  | { scope: "platform" }
  | { scope: "tenant"; tenantId: string }
  | { scope: "business"; businessId: string };

export type TenantAccessTarget =
  | { tenantId: string; businessId?: never }
  | { businessId: string; tenantId?: never };

export type BusinessManagePermission =
  | "business:read"
  | "business:update"
  | "business:delete";

export interface MyBusinessMembership {
  businessId: string;
  slug: string;
  staff: { roleName: string } | null;
  customerStatus: "active" | "blocked" | null;
}

export async function listMyMemberships() {
  const current = await getHostSession();
  if (!current || current.context.type !== "platform") return null;

  const [platformMembership, tenantMemberships] = await Promise.all([
    db
      .select({
        isSuperAdmin: platformMember.isSuperAdmin,
        roleId: platformMember.roleId,
      })
      .from(platformMember)
      .where(eq(platformMember.userId, current.user.id))
      .limit(1),
    db
      .select({
        tenantId: tenantMember.tenantId,
        tenantName: tenant.name,
        isSuperAdmin: tenantMember.isSuperAdmin,
        roleId: tenantMember.roleId,
        businessScope: tenantMember.businessScope,
      })
      .from(tenantMember)
      .innerJoin(tenant, eq(tenantMember.tenantId, tenant.id))
      .where(eq(tenantMember.userId, current.user.id))
      .orderBy(asc(tenant.createdAt)),
  ]);

  return {
    platform: platformMembership[0] ?? null,
    tenants: tenantMemberships,
  };
}

export async function getPlatformAccess(
  permission: PermissionForScope<"platform">
) {
  if (!isPermissionForScope("platform", permission)) return null;

  const current = await getHostSession();
  if (!current || current.context.type !== "platform") return null;

  const [member] = await db
    .select()
    .from(platformMember)
    .where(eq(platformMember.userId, current.user.id))
    .limit(1);
  if (!member) return null;
  if (member.isSuperAdmin) return { userId: current.user.id, member };
  if (!member.roleId || member.roleScope !== "platform") return null;

  const allowed = await roleHasPermission(
    member.roleId,
    permission,
    { scope: "platform" }
  );
  return allowed ? { userId: current.user.id, member } : null;
}

export async function getBusinessManageAccess(
  permission: BusinessManagePermission,
  businessId: string
) {
  const [targetBusiness] = await db
    .select({
      id: business.id,
      tenantId: business.tenantId,
      isTemplate: business.isTemplate,
    })
    .from(business)
    .where(eq(business.id, businessId))
    .limit(1);
  if (!targetBusiness) return null;

  if (targetBusiness.isTemplate) {
    const access = await getPlatformAccess("template:manage");
    return access
      ? {
          ...access,
          businessId: targetBusiness.id,
          tenantId: targetBusiness.tenantId,
          isTemplate: true as const,
        }
      : null;
  }

  const access = await getTenantAccess(permission, { businessId });
  return access ? { ...access, isTemplate: false as const } : null;
}

export async function hasDraftPreviewAccess(
  userId: string,
  businessId: string
): Promise<boolean> {
  const [targetBusiness] = await db
    .select({
      id: business.id,
      tenantId: business.tenantId,
      isTemplate: business.isTemplate,
    })
    .from(business)
    .where(eq(business.id, businessId))
    .limit(1);
  if (!targetBusiness) return false;

  if (targetBusiness.isTemplate) {
    const [member] = await db
      .select()
      .from(platformMember)
      .where(eq(platformMember.userId, userId))
      .limit(1);
    if (!member) return false;
    if (member.isSuperAdmin) return true;
    if (!member.roleId || member.roleScope !== "platform") return false;
    return roleHasPermission(member.roleId, "template:manage", {
      scope: "platform",
    });
  }

  const member = await getTenantMemberWithPermission(
    targetBusiness.tenantId,
    userId,
    "business:update"
  );
  if (!member) return false;
  if (member.businessScope === "all") return true;

  const [scope] = await db
    .select({ businessId: tenantMemberBusiness.businessId })
    .from(tenantMemberBusiness)
    .where(
      and(
        eq(tenantMemberBusiness.tenantId, targetBusiness.tenantId),
        eq(tenantMemberBusiness.userId, userId),
        eq(tenantMemberBusiness.businessId, businessId)
      )
    )
    .limit(1);
  return Boolean(scope);
}

export async function getTenantAccess(
  permission: PermissionForScope<"tenant">,
  target: TenantAccessTarget
) {
  if (!isPermissionForScope("tenant", permission)) return null;

  const current = await getHostSession();
  if (!current || current.context.type !== "platform") return null;

  if ("businessId" in target && target.businessId) {
    const [targetBusiness] = await db
      .select({ id: business.id, tenantId: business.tenantId })
      .from(business)
      .where(eq(business.id, target.businessId))
      .limit(1);
    if (!targetBusiness) return null;

    const member = await getTenantMemberWithPermission(
      targetBusiness.tenantId,
      current.user.id,
      permission
    );
    if (!member) return null;

    if (member.businessScope === "selected") {
      const [scope] = await db
        .select({ businessId: tenantMemberBusiness.businessId })
        .from(tenantMemberBusiness)
        .where(
          and(
            eq(tenantMemberBusiness.tenantId, targetBusiness.tenantId),
            eq(tenantMemberBusiness.userId, current.user.id),
            eq(tenantMemberBusiness.businessId, targetBusiness.id)
          )
        )
        .limit(1);
      if (!scope) return null;
    }

    return {
      userId: current.user.id,
      tenantId: targetBusiness.tenantId,
      businessId: targetBusiness.id,
      member,
    };
  }

  if (!("tenantId" in target) || !target.tenantId) return null;
  const member = await getTenantMemberWithPermission(
    target.tenantId,
    current.user.id,
    permission
  );
  if (!member || member.businessScope !== "all") return null;

  return {
    userId: current.user.id,
    tenantId: target.tenantId,
    businessId: null,
    member,
  };
}

export async function listAccessibleBusinesses(tenantId: string) {
  if (!isPermissionForScope("tenant", "business:read")) return null;

  const current = await getHostSession();
  if (!current || current.context.type !== "platform") return null;

  const member = await getTenantMemberWithPermission(
    tenantId,
    current.user.id,
    "business:read"
  );
  if (!member) return null;

  const businessColumns = {
    id: business.id,
    tenantId: business.tenantId,
    slug: business.slug,
    status: business.status,
    isTemplate: business.isTemplate,
  };

  if (member.businessScope === "all") {
    return db
      .select(businessColumns)
      .from(business)
      .where(eq(business.tenantId, tenantId));
  }

  const scopes = await db
    .select({ businessId: tenantMemberBusiness.businessId })
    .from(tenantMemberBusiness)
    .where(
      and(
        eq(tenantMemberBusiness.tenantId, tenantId),
        eq(tenantMemberBusiness.userId, current.user.id)
      )
    );
  const businessIds = scopes.map((scope) => scope.businessId);
  if (businessIds.length === 0) return [];

  return db
    .select(businessColumns)
    .from(business)
    .where(
      and(
        eq(business.tenantId, tenantId),
        inArray(business.id, businessIds)
      )
    );
}

export async function getBusinessStaffAccess(
  permission: PermissionForScope<"business">
) {
  if (!isPermissionForScope("business", permission)) return null;

  const current = await getHostSession();
  if (!current || current.context.type !== "business") return null;

  const [staff] = await db
    .select()
    .from(businessStaff)
    .where(
      and(
        eq(businessStaff.businessId, current.context.businessId),
        eq(businessStaff.userId, current.user.id)
      )
    )
    .limit(1);
  if (!staff) return null;

  const allowed = await roleHasPermission(staff.roleId, permission, {
    scope: "business",
    businessId: current.context.businessId,
  });
  return allowed
    ? {
        userId: current.user.id,
        businessId: current.context.businessId,
        staff,
      }
    : null;
}

export async function getBusinessCustomerAccess() {
  const current = await getHostSession();
  if (!current || current.context.type !== "business") return null;

  const [membership] = await db
    .select({
      businessCustomerId: businessCustomer.id,
      businessId: businessCustomer.businessId,
      tenantId: businessCustomer.tenantId,
      userId: businessCustomer.userId,
    })
    .from(businessCustomer)
    .innerJoin(
      tenantCustomer,
      and(
        eq(tenantCustomer.tenantId, businessCustomer.tenantId),
        eq(tenantCustomer.userId, businessCustomer.userId)
      )
    )
    .where(
      and(
        eq(businessCustomer.businessId, current.context.businessId),
        eq(businessCustomer.userId, current.user.id),
        eq(businessCustomer.status, "active"),
        eq(tenantCustomer.status, "active")
      )
    )
    .limit(1);

  return membership ?? null;
}

export async function getMyBusinessMembership(): Promise<
  MyBusinessMembership | null
> {
  const current = await getHostSession();
  if (!current || current.context.type !== "business") return null;

  const businessId = current.context.businessId;
  const [targetBusiness] = await db
    .select({ slug: business.slug, tenantId: business.tenantId })
    .from(business)
    .where(eq(business.id, businessId))
    .limit(1);
  if (!targetBusiness) return null;

  const [staffRows, customerRows] = await Promise.all([
    db
      .select({ roleName: role.name })
      .from(businessStaff)
      .innerJoin(
        role,
        and(
          eq(role.id, businessStaff.roleId),
          eq(role.scope, "business"),
          eq(role.businessId, businessId)
        )
      )
      .where(
        and(
          eq(businessStaff.businessId, businessId),
          eq(businessStaff.userId, current.user.id)
        )
      )
      .limit(1),
    db
      .select({
        businessStatus: businessCustomer.status,
        tenantStatus: tenantCustomer.status,
      })
      .from(tenantCustomer)
      .leftJoin(
        businessCustomer,
        and(
          eq(tenantCustomer.tenantId, businessCustomer.tenantId),
          eq(tenantCustomer.userId, businessCustomer.userId),
          eq(businessCustomer.businessId, businessId)
        )
      )
      .where(
        and(
          eq(tenantCustomer.tenantId, targetBusiness.tenantId),
          eq(tenantCustomer.userId, current.user.id)
        )
      )
      .limit(1),
  ]);

  const staff = staffRows[0] ?? null;
  const customer = customerRows[0] ?? null;

  return {
    businessId,
    slug: targetBusiness.slug,
    staff: staff ? { roleName: staff.roleName } : null,
    customerStatus:
      customer?.tenantStatus === "blocked" ||
      customer?.businessStatus === "blocked"
        ? "blocked"
        : customer?.tenantStatus === "active" &&
            customer.businessStatus === "active"
          ? "active"
          : null,
  };
}

async function getTenantMemberWithPermission(
  tenantId: string,
  userId: string,
  permission: string
) {
  const [member] = await db
    .select()
    .from(tenantMember)
    .where(
      and(
        eq(tenantMember.tenantId, tenantId),
        eq(tenantMember.userId, userId)
      )
    )
    .limit(1);
  if (!member) return null;
  if (member.isSuperAdmin) return member;
  if (!member.roleId) return null;

  const allowed = await roleHasPermission(member.roleId, permission, {
    scope: "tenant",
    tenantId,
  });
  return allowed ? member : null;
}

async function roleHasPermission(
  roleId: string,
  permission: string,
  roleScope: RoleScope
): Promise<boolean> {
  const conditions = [
    eq(rolePermission.roleId, roleId),
    eq(rolePermission.permission, permission),
    eq(role.scope, roleScope.scope),
  ];

  if (roleScope.scope === "tenant") {
    conditions.push(eq(role.tenantId, roleScope.tenantId));
  } else if (roleScope.scope === "business") {
    conditions.push(eq(role.businessId, roleScope.businessId));
  }

  const [grant] = await db
    .select({ roleId: rolePermission.roleId })
    .from(rolePermission)
    .innerJoin(role, eq(rolePermission.roleId, role.id))
    .where(and(...conditions))
    .limit(1);
  return Boolean(grant);
}

export type AccessSummaryUserType =
  | "platformAdmin"
  | "tenant"
  | "appUser"
  | "businessStaff"
  | "businessCustomer";

export type AccessSummaryRoleKey = "super_admin" | "owner" | "customer";

export interface MyAccessSummary {
  userType: AccessSummaryUserType;
  roleKey: AccessSummaryRoleKey | null;
  roleName: string | null;
}

export async function getMyAccessSummary(): Promise<MyAccessSummary | null> {
  const current = await getHostSession();
  if (!current) return null;

  if (current.context.type === "business") {
    const membership = await getMyBusinessMembership();
    if (membership?.staff) {
      return {
        userType: "businessStaff",
        roleKey: null,
        roleName: membership.staff.roleName,
      };
    }
    return {
      userType: "businessCustomer",
      roleKey: "customer",
      roleName: null,
    };
  }

  const [pm] = await db
    .select({
      isSuperAdmin: platformMember.isSuperAdmin,
      roleName: role.name,
    })
    .from(platformMember)
    .leftJoin(role, eq(platformMember.roleId, role.id))
    .where(eq(platformMember.userId, current.user.id))
    .limit(1);

  if (pm) {
    return {
      userType: "platformAdmin",
      roleKey: pm.isSuperAdmin ? "super_admin" : null,
      roleName: pm.isSuperAdmin ? null : pm.roleName,
    };
  }

  const [tm] = await db
    .select({
      isSuperAdmin: tenantMember.isSuperAdmin,
      roleName: role.name,
    })
    .from(tenantMember)
    .leftJoin(role, eq(tenantMember.roleId, role.id))
    .where(eq(tenantMember.userId, current.user.id))
    .orderBy(asc(tenantMember.createdAt))
    .limit(1);

  if (tm) {
    return {
      userType: "tenant",
      roleKey: tm.isSuperAdmin ? "owner" : null,
      roleName: tm.isSuperAdmin ? null : tm.roleName,
    };
  }

  return {
    userType: "appUser",
    roleKey: "customer",
    roleName: null,
  };
}
