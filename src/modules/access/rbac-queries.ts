import "server-only";

import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  business,
  businessCustomer,
  businessStaff,
  permission,
  platformMember,
  role,
  rolePermission,
  tenant,
  tenantMember,
  userScope,
} from "@/db/schema";
import type {
  PermissionRow,
  RbacTargetOption,
  RoleTargetInput,
  RoleWithPermissions,
  UserScopeRow,
} from "./rbac-types";

export async function listUserScopes(): Promise<UserScopeRow[]> {
  const [scopes, permCounts, roleCounts] = await Promise.all([
    db
      .select({
        key: userScope.key,
        name: userScope.name,
        description: userScope.description,
        isSystem: userScope.isSystem,
      })
      .from(userScope)
      .orderBy(asc(userScope.createdAt), asc(userScope.key)),
    db
      .select({
        scopeKey: permission.scopeKey,
        count: sql<number>`count(*)::int`,
      })
      .from(permission)
      .groupBy(permission.scopeKey),
    db
      .select({
        scopeKey: role.scope,
        count: sql<number>`count(*)::int`,
      })
      .from(role)
      .groupBy(role.scope),
  ]);

  const permMap = new Map(permCounts.map((r) => [r.scopeKey, r.count]));
  const roleMap = new Map(roleCounts.map((r) => [r.scopeKey, r.count]));

  return scopes.map((s) => ({
    ...s,
    permissionCount: permMap.get(s.key) ?? 0,
    roleCount: roleMap.get(s.key) ?? 0,
  }));
}

export async function listPermissionsByScope(
  scopeKey?: string
): Promise<PermissionRow[]> {
  const baseQuery = db
    .select({
      scopeKey: permission.scopeKey,
      key: permission.key,
      category: permission.category,
      name: permission.name,
      isSystem: permission.isSystem,
    })
    .from(permission);

  const rows = scopeKey
    ? await baseQuery
        .where(eq(permission.scopeKey, scopeKey))
        .orderBy(asc(permission.category), asc(permission.key))
    : await baseQuery.orderBy(
        asc(permission.scopeKey),
        asc(permission.category),
        asc(permission.key)
      );

  return rows;
}

export async function listRolesWithPermissions(
  target: RoleTargetInput
): Promise<RoleWithPermissions[]> {
  const conditions = [eq(role.scope, target.scopeKey)];

  if (target.scopeKey === "tenant") {
    if (!target.tenantId) return [];
    conditions.push(eq(role.tenantId, target.tenantId));
  } else if (target.scopeKey === "business") {
    if (!target.businessId) return [];
    conditions.push(eq(role.businessId, target.businessId));
  } else {
    conditions.push(isNull(role.tenantId), isNull(role.businessId));
  }

  const roles = await db
    .select({
      id: role.id,
      scope: role.scope,
      tenantId: role.tenantId,
      businessId: role.businessId,
      key: role.key,
      name: role.name,
    })
    .from(role)
    .where(and(...conditions))
    .orderBy(asc(role.createdAt), asc(role.name));

  if (roles.length === 0) return [];

  const roleIds = roles.map((r) => r.id);

  const [grants, pmCounts, tmCounts, bsCounts, bcCounts] = await Promise.all([
    db
      .select({
        roleId: rolePermission.roleId,
        permission: rolePermission.permission,
      })
      .from(rolePermission)
      .where(inArray(rolePermission.roleId, roleIds)),
    db
      .select({
        roleId: platformMember.roleId,
        count: sql<number>`count(*)::int`,
      })
      .from(platformMember)
      .where(inArray(platformMember.roleId, roleIds))
      .groupBy(platformMember.roleId),
    db
      .select({
        roleId: tenantMember.roleId,
        count: sql<number>`count(*)::int`,
      })
      .from(tenantMember)
      .where(inArray(tenantMember.roleId, roleIds))
      .groupBy(tenantMember.roleId),
    db
      .select({
        roleId: businessStaff.roleId,
        count: sql<number>`count(*)::int`,
      })
      .from(businessStaff)
      .where(inArray(businessStaff.roleId, roleIds))
      .groupBy(businessStaff.roleId),
    db
      .select({
        roleId: businessCustomer.roleId,
        count: sql<number>`count(*)::int`,
      })
      .from(businessCustomer)
      .where(inArray(businessCustomer.roleId, roleIds))
      .groupBy(businessCustomer.roleId),
  ]);

  const grantsByRole = new Map<string, string[]>();
  for (const grant of grants) {
    const existing = grantsByRole.get(grant.roleId);
    if (existing) {
      existing.push(grant.permission);
    } else {
      grantsByRole.set(grant.roleId, [grant.permission]);
    }
  }

  const memberCountByRole = new Map<string, number>();
  const addCounts = (rows: { roleId: string | null; count: number }[]) => {
    for (const row of rows) {
      if (!row.roleId) continue;
      memberCountByRole.set(
        row.roleId,
        (memberCountByRole.get(row.roleId) ?? 0) + row.count
      );
    }
  };
  addCounts(pmCounts);
  addCounts(tmCounts);
  addCounts(bsCounts);
  addCounts(bcCounts);

  return roles.map((r) => ({
    ...r,
    permissions: (grantsByRole.get(r.id) ?? []).sort(),
    assignedMemberCount: memberCountByRole.get(r.id) ?? 0,
  }));
}

export async function listAdminScopeTargets(): Promise<{
  tenants: RbacTargetOption[];
  businesses: RbacTargetOption[];
}> {
  const [tenantRows, businessRows] = await Promise.all([
    db
      .select({
        id: tenant.id,
        name: tenant.name,
      })
      .from(tenant)
      .orderBy(asc(tenant.name)),
    db
      .select({
        id: business.id,
        slug: business.slug,
        tenantName: tenant.name,
        isTemplate: business.isTemplate,
      })
      .from(business)
      .innerJoin(tenant, eq(business.tenantId, tenant.id))
      .orderBy(asc(business.isTemplate), asc(business.slug)),
  ]);

  return {
    tenants: tenantRows.map((t) => ({
      id: t.id,
      label: t.name,
    })),
    businesses: businessRows.map((b) => ({
      id: b.id,
      label: b.slug,
      sublabel: b.isTemplate ? `${b.tenantName} (Demo)` : b.tenantName,
    })),
  };
}
