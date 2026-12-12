"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  businessCustomer,
  businessStaff,
  permission,
  platformStaff,
  role,
  rolePermission,
  tenantStaff,
  userScope,
} from "@/db/schema";
import { getPlatformAccess, getTenantAccess } from "./access";
import type { RoleTargetInput, RoleWithPermissions } from "./rbac-types";

export type RbacActionResult<T = undefined> =
  | (T extends undefined ? { ok: true } : { ok: true; data: T })
  | { ok: false; error: string };

const scopeKeySchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z][a-z0-9_-]{1,31}$/, "invalid_scope_key");

const permissionKeySchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z][a-z0-9_]{1,24}:[a-z][a-z0-9_]{1,24}$/, "invalid_permission_key");

const roleKeySchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z][a-z0-9_-]{1,39}$/, "invalid_role_key");

const createUserScopeSchema = z.object({
  key: scopeKeySchema,
  label: z.string().trim().min(2).max(60),
  description: z.string().trim().max(200).optional(),
});

const createPermissionSchema = z.object({
  scopeKey: scopeKeySchema,
  key: permissionKeySchema,
  category: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z][a-z0-9_-]{1,24}$/, "invalid_category")
    .optional(),
  label: z.string().trim().min(2).max(80),
});

const createRoleSchema = z.object({
  scopeKey: scopeKeySchema,
  tenantId: z.string().trim().min(1).nullable().optional(),
  businessId: z.string().trim().min(1).nullable().optional(),
  name: z.string().trim().min(2).max(60),
  key: z.string().trim().optional(),
  permissions: z.array(z.string().trim().min(1)).default([]),
});

const updateRolePermissionsSchema = z.object({
  roleId: z.string().trim().min(1),
  permissions: z.array(z.string().trim().min(1)),
});

function slugifyRoleKey(name: string): string {
  const ascii = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 32);

  if (ascii && /^[a-z]/.test(ascii) && ascii.length >= 2) {
    return ascii;
  }

  return `role_${randomUUID().replace(/-/g, "").slice(0, 8)}`;
}

async function canMutateRoleTarget(target: RoleTargetInput): Promise<boolean> {
  const platformAdmin = await getPlatformAccess("role:manage");
  if (platformAdmin) return true;

  if (target.scopeKey === "tenant" && target.tenantId) {
    const [byRole, byStaff] = await Promise.all([
      getTenantAccess("role:manage", { tenantId: target.tenantId }),
      getTenantAccess("staff:manage", { tenantId: target.tenantId }),
    ]);
    return Boolean(byRole || byStaff);
  }

  if (target.scopeKey === "business" && target.businessId) {
    const [byRole, byStaff] = await Promise.all([
      getTenantAccess("role:manage", { businessId: target.businessId }),
      getTenantAccess("staff:manage", { businessId: target.businessId }),
    ]);
    return Boolean(byRole || byStaff);
  }

  return false;
}

function revalidateRbacPaths(businessId?: string | null) {
  revalidatePath("/dashboard/p/roles");
  revalidatePath("/dashboard/t/team");
  if (businessId) {
    revalidatePath(`/dashboard/b/${businessId}/users`);
  }
}

export async function createUserScopeAction(input: {
  key: string;
  label: string;
  description?: string;
}): Promise<RbacActionResult<{ key: string }>> {
  const access = await getPlatformAccess("role:manage");
  if (!access) return { ok: false, error: "unauthorized" };

  const parsed = createUserScopeSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "invalid_input",
    };
  }

  const { key, label, description } = parsed.data;
  const [existing] = await db
    .select({ key: userScope.key })
    .from(userScope)
    .where(eq(userScope.key, key))
    .limit(1);

  if (existing) {
    return { ok: false, error: "scope_exists" };
  }

  const desc = description?.trim() || "";
  await db.insert(userScope).values({
    key,
    name: { ka: label, en: label, ru: label },
    description: { ka: desc, en: desc, ru: desc },
    isSystem: false,
  });

  revalidateRbacPaths();
  return { ok: true, data: { key } };
}

export async function deleteUserScopeAction(
  scopeKey: string
): Promise<RbacActionResult> {
  const access = await getPlatformAccess("role:manage");
  if (!access) return { ok: false, error: "unauthorized" };

  const [scopeRow] = await db
    .select({ key: userScope.key, isSystem: userScope.isSystem })
    .from(userScope)
    .where(eq(userScope.key, scopeKey))
    .limit(1);

  if (!scopeRow) return { ok: false, error: "scope_not_found" };
  if (scopeRow.isSystem) return { ok: false, error: "system_scope_locked" };

  const [usedRole] = await db
    .select({ id: role.id })
    .from(role)
    .where(eq(role.scope, scopeKey))
    .limit(1);

  if (usedRole) return { ok: false, error: "scope_in_use" };

  await db.delete(userScope).where(eq(userScope.key, scopeKey));
  revalidateRbacPaths();
  return { ok: true };
}

export async function createPermissionAction(input: {
  scopeKey: string;
  key: string;
  category?: string;
  label: string;
}): Promise<RbacActionResult<{ scopeKey: string; key: string }>> {
  const access = await getPlatformAccess("role:manage");
  if (!access) return { ok: false, error: "unauthorized" };

  const parsed = createPermissionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "invalid_input",
    };
  }

  const { scopeKey, key, label } = parsed.data;
  const category = parsed.data.category || key.split(":")[0] || "custom";

  const [scopeRow] = await db
    .select({ key: userScope.key })
    .from(userScope)
    .where(eq(userScope.key, scopeKey))
    .limit(1);
  if (!scopeRow) return { ok: false, error: "scope_not_found" };

  const [existing] = await db
    .select({ key: permission.key })
    .from(permission)
    .where(and(eq(permission.scopeKey, scopeKey), eq(permission.key, key)))
    .limit(1);

  if (existing) return { ok: false, error: "permission_exists" };

  await db.insert(permission).values({
    scopeKey,
    key,
    category,
    name: { ka: label, en: label, ru: label },
    isSystem: false,
  });

  revalidateRbacPaths();
  return { ok: true, data: { scopeKey, key } };
}

export async function deletePermissionAction(
  scopeKey: string,
  key: string
): Promise<RbacActionResult> {
  const access = await getPlatformAccess("role:manage");
  if (!access) return { ok: false, error: "unauthorized" };

  const [perm] = await db
    .select({ isSystem: permission.isSystem })
    .from(permission)
    .where(and(eq(permission.scopeKey, scopeKey), eq(permission.key, key)))
    .limit(1);

  if (!perm) return { ok: false, error: "permission_not_found" };
  if (perm.isSystem) return { ok: false, error: "system_permission_locked" };

  await db
    .delete(permission)
    .where(and(eq(permission.scopeKey, scopeKey), eq(permission.key, key)));

  revalidateRbacPaths();
  return { ok: true };
}

export async function createRoleAction(input: {
  scopeKey: string;
  tenantId?: string | null;
  businessId?: string | null;
  name: string;
  key?: string;
  permissions: string[];
}): Promise<RbacActionResult<RoleWithPermissions>> {
  const parsed = createRoleSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "invalid_input",
    };
  }

  const { scopeKey, name } = parsed.data;
  const tenantId = scopeKey === "tenant" ? (parsed.data.tenantId ?? null) : null;
  const businessId =
    scopeKey === "business" ? (parsed.data.businessId ?? null) : null;

  if (scopeKey === "tenant" && !tenantId) {
    return { ok: false, error: "tenant_required" };
  }
  if (scopeKey === "business" && !businessId) {
    return { ok: false, error: "business_required" };
  }

  const allowed = await canMutateRoleTarget({ scopeKey, tenantId, businessId });
  if (!allowed) return { ok: false, error: "unauthorized" };

  const [scopeRow] = await db
    .select({ key: userScope.key })
    .from(userScope)
    .where(eq(userScope.key, scopeKey))
    .limit(1);
  if (!scopeRow) return { ok: false, error: "scope_not_found" };

  const rawKey = parsed.data.key?.trim()
    ? parsed.data.key.trim().toLowerCase()
    : slugifyRoleKey(name);
  const validatedKey = roleKeySchema.safeParse(rawKey);
  if (!validatedKey.success) {
    return { ok: false, error: "invalid_role_key" };
  }

  const uniquePermissions = [...new Set(parsed.data.permissions)];
  let validPermissions: string[] = [];
  if (uniquePermissions.length > 0) {
    const allowedPerms = await db
      .select({ key: permission.key })
      .from(permission)
      .where(
        and(
          eq(permission.scopeKey, scopeKey),
          inArray(permission.key, uniquePermissions)
        )
      );
    validPermissions = allowedPerms.map((p) => p.key).sort();
  }

  const roleId = randomUUID();
  try {
    await db.transaction(async (tx) => {
      await tx.insert(role).values({
        id: roleId,
        scope: scopeKey,
        tenantId,
        businessId,
        key: validatedKey.data,
        name,
      });

      if (validPermissions.length > 0) {
        await tx.insert(rolePermission).values(
          validPermissions.map((permKey) => ({
            roleId,
            scopeKey,
            permission: permKey,
          }))
        );
      }
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("unique") || message.includes("duplicate")) {
      return { ok: false, error: "role_key_exists" };
    }
    throw error;
  }

  revalidateRbacPaths(businessId);
  return {
    ok: true,
    data: {
      id: roleId,
      scope: scopeKey,
      tenantId,
      businessId,
      key: validatedKey.data,
      name,
      permissions: validPermissions,
      assignedMemberCount: 0,
    },
  };
}

export async function updateRolePermissionsAction(input: {
  roleId: string;
  permissions: string[];
}): Promise<RbacActionResult<{ permissions: string[] }>> {
  const parsed = updateRolePermissionsSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "invalid_input" };
  }

  const [targetRole] = await db
    .select({
      id: role.id,
      scope: role.scope,
      tenantId: role.tenantId,
      businessId: role.businessId,
    })
    .from(role)
    .where(eq(role.id, parsed.data.roleId))
    .limit(1);

  if (!targetRole) return { ok: false, error: "role_not_found" };

  const allowed = await canMutateRoleTarget({
    scopeKey: targetRole.scope,
    tenantId: targetRole.tenantId,
    businessId: targetRole.businessId,
  });
  if (!allowed) return { ok: false, error: "unauthorized" };

  const uniquePermissions = [...new Set(parsed.data.permissions)];
  let validPermissions: string[] = [];
  if (uniquePermissions.length > 0) {
    const allowedPerms = await db
      .select({ key: permission.key })
      .from(permission)
      .where(
        and(
          eq(permission.scopeKey, targetRole.scope),
          inArray(permission.key, uniquePermissions)
        )
      );
    validPermissions = allowedPerms.map((p) => p.key).sort();
  }

  await db.transaction(async (tx) => {
    await tx
      .delete(rolePermission)
      .where(eq(rolePermission.roleId, targetRole.id));

    if (validPermissions.length > 0) {
      await tx.insert(rolePermission).values(
        validPermissions.map((permKey) => ({
          roleId: targetRole.id,
          scopeKey: targetRole.scope,
          permission: permKey,
        }))
      );
    }
  });

  revalidateRbacPaths(targetRole.businessId);
  return { ok: true, data: { permissions: validPermissions } };
}

export async function deleteRoleAction(
  roleId: string
): Promise<RbacActionResult> {
  const [targetRole] = await db
    .select({
      id: role.id,
      scope: role.scope,
      tenantId: role.tenantId,
      businessId: role.businessId,
    })
    .from(role)
    .where(eq(role.id, roleId))
    .limit(1);

  if (!targetRole) return { ok: false, error: "role_not_found" };

  const allowed = await canMutateRoleTarget({
    scopeKey: targetRole.scope,
    tenantId: targetRole.tenantId,
    businessId: targetRole.businessId,
  });
  if (!allowed) return { ok: false, error: "unauthorized" };

  const [pmCount, tmCount, bsCount, bcCount] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(platformStaff)
      .where(eq(platformStaff.roleId, roleId)),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(tenantStaff)
      .where(eq(tenantStaff.roleId, roleId)),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(businessStaff)
      .where(eq(businessStaff.roleId, roleId)),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(businessCustomer)
      .where(eq(businessCustomer.roleId, roleId)),
  ]);

  const totalAssigned =
    (pmCount[0]?.count ?? 0) +
    (tmCount[0]?.count ?? 0) +
    (bsCount[0]?.count ?? 0) +
    (bcCount[0]?.count ?? 0);

  if (totalAssigned > 0) {
    return { ok: false, error: "role_in_use" };
  }

  await db.delete(role).where(eq(role.id, roleId));
  revalidateRbacPaths(targetRole.businessId);
  return { ok: true };
}
