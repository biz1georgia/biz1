"use server";

import { createHash, randomBytes, randomUUID } from "node:crypto";
import { hashPassword, verifyPassword } from "better-auth/crypto";
import { and, eq, gt, inArray, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import {
  account,
  business,
  businessCustomer,
  businessStaff,
  platformStaff,
  role,
  staffInvitation,
  tenant,
  tenantStaff,
  tenantStaffBusiness,
  user,
} from "@/db/schema";
import type { AppLocale } from "@/i18n/routing";
import { sendStaffInvitationEmail } from "@/modules/auth/email";
import { getRootHost } from "@/modules/auth/request-context";
import { buildSubdomainUrl } from "@/modules/websites/urls";
import {
  getBusinessStaffAccess,
  getPlatformAccess,
  getTenantAccess,
} from "./access";
import { getHostSession } from "./session";
import type { StaffScope } from "./staff-types";

export type StaffActionResult<T = undefined> =
  | (T extends undefined ? { ok: true } : { ok: true; data: T })
  | { ok: false; error: string };

const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const staffScopeSchema = z.enum(["platform", "tenant", "business"]);
const emailSchema = z
  .string()
  .trim()
  .email("invalid_email")
  .transform((v) => v.toLowerCase());

const createStaffDirectSchema = z.object({
  scope: staffScopeSchema,
  tenantId: z.string().trim().min(1).nullable().optional(),
  businessId: z.string().trim().min(1).nullable().optional(),
  roleId: z.string().trim().min(1),
  name: z.string().trim().min(2, "invalid_name").max(80),
  email: emailSchema,
  temporaryPassword: z.string().min(8, "password_too_short").max(128),
  businessScope: z.enum(["all", "selected"]).default("all"),
  selectedBusinessIds: z.array(z.string().trim().min(1)).default([]),
  locale: z.enum(["ka", "en", "ru"]).default("ka"),
});

const createStaffInviteSchema = z.object({
  scope: staffScopeSchema,
  tenantId: z.string().trim().min(1).nullable().optional(),
  businessId: z.string().trim().min(1).nullable().optional(),
  roleId: z.string().trim().min(1),
  email: emailSchema,
  businessScope: z.enum(["all", "selected"]).default("all"),
  selectedBusinessIds: z.array(z.string().trim().min(1)).default([]),
  locale: z.enum(["ka", "en", "ru"]).default("ka"),
});

const updateStaffRoleSchema = z.object({
  scope: staffScopeSchema,
  tenantId: z.string().trim().min(1).nullable().optional(),
  businessId: z.string().trim().min(1).nullable().optional(),
  userId: z.string().trim().min(1),
  roleId: z.string().trim().min(1),
  businessScope: z.enum(["all", "selected"]).optional(),
  selectedBusinessIds: z.array(z.string().trim().min(1)).optional(),
});

const removeStaffSchema = z.object({
  scope: staffScopeSchema,
  tenantId: z.string().trim().min(1).nullable().optional(),
  businessId: z.string().trim().min(1).nullable().optional(),
  userId: z.string().trim().min(1),
});

const acceptInvitationSchema = z.object({
  token: z.string().trim().min(16),
  name: z.string().trim().max(80).optional(),
  password: z.string().max(128).optional(),
});

const completePasswordChangeSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8, "password_too_short").max(128),
});

function buildPlatformUrl(path: string, locale: string): string {
  const rootHost = getRootHost() ?? "localhost:3000";
  const protocol =
    rootHost.startsWith("localhost") || rootHost.startsWith("127.0.0.1")
      ? "http"
      : "https";
  const localePrefix = locale === "ka" ? "" : `/${locale}`;
  return `${protocol}://${rootHost}${localePrefix}${path}`;
}

function buildTargetUrl(
  scope: StaffScope,
  businessSlug: string | null,
  path: string,
  locale: AppLocale
): string {
  if (scope === "business" && businessSlug) {
    const base = buildSubdomainUrl(businessSlug, locale).replace(/\/$/, "");
    return `${base}${path}`;
  }
  return buildPlatformUrl(path, locale);
}

async function authorizeStaffManager(target: {
  scope: StaffScope;
  tenantId?: string | null;
  businessId?: string | null;
}): Promise<{ userId: string; tenantId: string | null; businessId: string | null } | null> {
  if (target.scope === "platform") {
    const access = await getPlatformAccess("staff:manage");
    return access
      ? { userId: access.userId, tenantId: null, businessId: null }
      : null;
  }

  if (target.scope === "tenant") {
    if (!target.tenantId) return null;
    const access = await getTenantAccess("staff:manage", {
      tenantId: target.tenantId,
    });
    return access
      ? { userId: access.userId, tenantId: access.tenantId, businessId: null }
      : null;
  }

  // scope === "business"
  if (!target.businessId) return null;
  const tenantAccess = await getTenantAccess("staff:manage", {
    businessId: target.businessId,
  });
  if (tenantAccess) {
    return {
      userId: tenantAccess.userId,
      tenantId: tenantAccess.tenantId,
      businessId: target.businessId,
    };
  }

  const businessAccess = await getBusinessStaffAccess("staff:manage");
  if (businessAccess && businessAccess.businessId === target.businessId) {
    const [biz] = await db
      .select({ tenantId: business.tenantId })
      .from(business)
      .where(eq(business.id, target.businessId))
      .limit(1);
    if (!biz) return null;
    return {
      userId: businessAccess.userId,
      tenantId: biz.tenantId,
      businessId: target.businessId,
    };
  }

  return null;
}

async function validateRoleForTarget(params: {
  scope: StaffScope;
  roleId: string;
  tenantId: string | null;
  businessId: string | null;
}): Promise<{ id: string; name: string } | null> {
  const conditions = [eq(role.id, params.roleId), eq(role.scope, params.scope)];
  if (params.scope === "tenant" && params.tenantId) {
    conditions.push(eq(role.tenantId, params.tenantId));
  } else if (params.scope === "business" && params.businessId) {
    conditions.push(eq(role.businessId, params.businessId));
  } else if (params.scope === "platform") {
    conditions.push(isNull(role.tenantId), isNull(role.businessId));
  }

  const [found] = await db
    .select({ id: role.id, name: role.name })
    .from(role)
    .where(and(...conditions))
    .limit(1);
  return found ?? null;
}

async function filterValidTenantBusinessIds(
  tenantId: string,
  ids: string[]
): Promise<string[]> {
  const uniqueIds = [...new Set(ids)];
  if (uniqueIds.length === 0) return [];
  const rows = await db
    .select({ id: business.id })
    .from(business)
    .where(
      and(
        eq(business.tenantId, tenantId),
        eq(business.isTemplate, false),
        inArray(business.id, uniqueIds)
      )
    );
  return rows.map((r) => r.id);
}

function revalidateStaffPaths(businessId?: string | null) {
  revalidatePath("/dashboard/p/staff");
  revalidatePath("/dashboard/t/team");
  if (businessId) {
    revalidatePath(`/dashboard/b/${businessId}/users`);
  }
}

export async function createStaffDirectAction(input: {
  scope: StaffScope;
  tenantId?: string | null;
  businessId?: string | null;
  roleId: string;
  name: string;
  email: string;
  temporaryPassword: string;
  businessScope?: "all" | "selected";
  selectedBusinessIds?: string[];
  locale?: string;
}): Promise<
  StaffActionResult<{
    userId: string;
    email: string;
    signInUrl: string;
    existingAccountReused: boolean;
    temporaryPassword: string | null;
  }>
> {
  const parsed = createStaffDirectSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "invalid_input",
    };
  }

  const authz = await authorizeStaffManager({
    scope: parsed.data.scope,
    tenantId: parsed.data.tenantId,
    businessId: parsed.data.businessId,
  });
  if (!authz) return { ok: false, error: "unauthorized" };

  const validRole = await validateRoleForTarget({
    scope: parsed.data.scope,
    roleId: parsed.data.roleId,
    tenantId: authz.tenantId,
    businessId: authz.businessId,
  });
  if (!validRole) return { ok: false, error: "role_not_found" };

  let businessSlug: string | null = null;
  if (parsed.data.scope === "business" && authz.businessId) {
    const [biz] = await db
      .select({ slug: business.slug })
      .from(business)
      .where(eq(business.id, authz.businessId))
      .limit(1);
    if (!biz) return { ok: false, error: "business_not_found" };
    businessSlug = biz.slug;
  }

  const validSelectedBusinessIds =
    parsed.data.scope === "tenant" &&
    authz.tenantId &&
    parsed.data.businessScope === "selected"
      ? await filterValidTenantBusinessIds(
          authz.tenantId,
          parsed.data.selectedBusinessIds
        )
      : [];

  const passwordHash = await hashPassword(parsed.data.temporaryPassword);

  const txResult = await db.transaction(async (tx) => {
    const [existingUser] = await tx
      .select({ id: user.id })
      .from(user)
      .where(eq(user.email, parsed.data.email))
      .limit(1);

    let targetUserId: string;
    let existingAccountReused = false;

    if (!existingUser) {
      targetUserId = randomUUID();
      await tx.insert(user).values({
        id: targetUserId,
        name: parsed.data.name,
        email: parsed.data.email,
        emailVerified: true,
        mustChangePassword: true,
      });
      await tx.insert(account).values({
        id: randomUUID(),
        accountId: targetUserId,
        providerId: "credential",
        userId: targetUserId,
        password: passwordHash,
      });
    } else {
      targetUserId = existingUser.id;
      const [credAccount] = await tx
        .select({ id: account.id })
        .from(account)
        .where(
          and(
            eq(account.userId, targetUserId),
            eq(account.providerId, "credential")
          )
        )
        .limit(1);

      if (!credAccount) {
        await tx.insert(account).values({
          id: randomUUID(),
          accountId: targetUserId,
          providerId: "credential",
          userId: targetUserId,
          password: passwordHash,
        });
        await tx
          .update(user)
          .set({ mustChangePassword: true })
          .where(eq(user.id, targetUserId));
      } else {
        existingAccountReused = true;
      }
    }

    if (parsed.data.scope === "platform") {
      const [existingStaff] = await tx
        .select({ isSuperAdmin: platformStaff.isSuperAdmin })
        .from(platformStaff)
        .where(eq(platformStaff.userId, targetUserId))
        .limit(1);

      if (existingStaff?.isSuperAdmin) {
        return { ok: false as const, error: "already_super_admin" };
      }
      if (existingStaff) {
        await tx
          .update(platformStaff)
          .set({ roleId: validRole.id })
          .where(eq(platformStaff.userId, targetUserId));
      } else {
        await tx.insert(platformStaff).values({
          userId: targetUserId,
          isSuperAdmin: false,
          roleId: validRole.id,
          roleScope: "platform",
        });
      }
    } else if (parsed.data.scope === "tenant" && authz.tenantId) {
      const [existingStaff] = await tx
        .select({ isSuperAdmin: tenantStaff.isSuperAdmin })
        .from(tenantStaff)
        .where(
          and(
            eq(tenantStaff.tenantId, authz.tenantId),
            eq(tenantStaff.userId, targetUserId)
          )
        )
        .limit(1);

      if (existingStaff?.isSuperAdmin) {
        return { ok: false as const, error: "already_owner" };
      }

      if (existingStaff) {
        await tx
          .update(tenantStaff)
          .set({
            roleId: validRole.id,
            businessScope: parsed.data.businessScope,
          })
          .where(
            and(
              eq(tenantStaff.tenantId, authz.tenantId),
              eq(tenantStaff.userId, targetUserId)
            )
          );
      } else {
        await tx.insert(tenantStaff).values({
          tenantId: authz.tenantId,
          userId: targetUserId,
          isSuperAdmin: false,
          roleId: validRole.id,
          businessScope: parsed.data.businessScope,
        });
      }

      await tx
        .delete(tenantStaffBusiness)
        .where(
          and(
            eq(tenantStaffBusiness.tenantId, authz.tenantId),
            eq(tenantStaffBusiness.userId, targetUserId)
          )
        );

      if (
        parsed.data.businessScope === "selected" &&
        validSelectedBusinessIds.length > 0
      ) {
        await tx.insert(tenantStaffBusiness).values(
          validSelectedBusinessIds.map((bizId) => ({
            tenantId: authz.tenantId!,
            userId: targetUserId,
            businessId: bizId,
          }))
        );
      }
    } else if (parsed.data.scope === "business" && authz.businessId) {
      await tx
        .insert(businessStaff)
        .values({
          businessId: authz.businessId,
          userId: targetUserId,
          roleId: validRole.id,
        })
        .onConflictDoUpdate({
          target: [businessStaff.businessId, businessStaff.userId],
          set: {
            roleId: validRole.id,
            updatedAt: new Date(),
          },
        });
    }

    return {
      ok: true as const,
      userId: targetUserId,
      existingAccountReused,
    };
  });

  if (!txResult.ok) {
    return { ok: false, error: txResult.error };
  }

  revalidateStaffPaths(authz.businessId);

  return {
    ok: true,
    data: {
      userId: txResult.userId,
      email: parsed.data.email,
      signInUrl: buildTargetUrl(
        parsed.data.scope,
        businessSlug,
        "/signin",
        parsed.data.locale
      ),
      existingAccountReused: txResult.existingAccountReused,
      temporaryPassword: txResult.existingAccountReused
        ? null
        : parsed.data.temporaryPassword,
    },
  };
}

export async function createStaffInvitationAction(input: {
  scope: StaffScope;
  tenantId?: string | null;
  businessId?: string | null;
  roleId: string;
  email: string;
  businessScope?: "all" | "selected";
  selectedBusinessIds?: string[];
  locale?: string;
}): Promise<
  StaffActionResult<{
    id: string;
    inviteUrl: string;
    expiresAt: string;
  }>
> {
  const parsed = createStaffInviteSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "invalid_input",
    };
  }

  const authz = await authorizeStaffManager({
    scope: parsed.data.scope,
    tenantId: parsed.data.tenantId,
    businessId: parsed.data.businessId,
  });
  if (!authz) return { ok: false, error: "unauthorized" };

  const validRole = await validateRoleForTarget({
    scope: parsed.data.scope,
    roleId: parsed.data.roleId,
    tenantId: authz.tenantId,
    businessId: authz.businessId,
  });
  if (!validRole) return { ok: false, error: "role_not_found" };

  let targetLabel = "Platform";
  let businessSlug: string | null = null;
  if (parsed.data.scope === "business" && authz.businessId) {
    const [biz] = await db
      .select({ slug: business.slug })
      .from(business)
      .where(eq(business.id, authz.businessId))
      .limit(1);
    if (!biz) return { ok: false, error: "business_not_found" };
    businessSlug = biz.slug;
    targetLabel = biz.slug;
  } else if (parsed.data.scope === "tenant" && authz.tenantId) {
    const [tRow] = await db
      .select({ name: tenant.name })
      .from(tenant)
      .where(eq(tenant.id, authz.tenantId))
      .limit(1);
    targetLabel = tRow?.name ?? "Tenant";
  }

  const validSelectedBusinessIds =
    parsed.data.scope === "tenant" &&
    authz.tenantId &&
    parsed.data.businessScope === "selected"
      ? await filterValidTenantBusinessIds(
          authz.tenantId,
          parsed.data.selectedBusinessIds
        )
      : [];

  const [inviter] = await db
    .select({ name: user.name })
    .from(user)
    .where(eq(user.id, authz.userId))
    .limit(1);

  const rawToken = randomBytes(32).toString("hex");
  const tokenHash = createHash("sha256").update(rawToken).digest("hex");
  const expiresAt = new Date(Date.now() + INVITE_TTL_MS);
  const invitationId = randomUUID();

  await db.insert(staffInvitation).values({
    id: invitationId,
    tenantId: authz.tenantId,
    businessId: authz.businessId,
    email: parsed.data.email,
    roleId: validRole.id,
    businessScope:
      parsed.data.scope === "tenant" ? parsed.data.businessScope : "all",
    selectedBusinessIds: validSelectedBusinessIds,
    tokenHash,
    invitedBy: authz.userId,
    expiresAt,
  });

  const inviteUrl = buildTargetUrl(
    parsed.data.scope,
    businessSlug,
    `/invite/${rawToken}`,
    parsed.data.locale
  );

  await sendStaffInvitationEmail({
    email: parsed.data.email,
    inviterName: inviter?.name ?? "Admin",
    targetLabel,
    roleName: validRole.name,
    inviteUrl,
  });

  revalidateStaffPaths(authz.businessId);

  return {
    ok: true,
    data: {
      id: invitationId,
      inviteUrl,
      expiresAt: expiresAt.toISOString(),
    },
  };
}

export async function revokeStaffInvitationAction(
  invitationId: string
): Promise<StaffActionResult> {
  const [invite] = await db
    .select({
      id: staffInvitation.id,
      tenantId: staffInvitation.tenantId,
      businessId: staffInvitation.businessId,
    })
    .from(staffInvitation)
    .where(eq(staffInvitation.id, invitationId))
    .limit(1);

  if (!invite) return { ok: false, error: "not_found" };

  const scope: StaffScope = invite.businessId
    ? "business"
    : invite.tenantId
      ? "tenant"
      : "platform";

  const authz = await authorizeStaffManager({
    scope,
    tenantId: invite.tenantId,
    businessId: invite.businessId,
  });
  if (!authz) return { ok: false, error: "unauthorized" };

  await db
    .delete(staffInvitation)
    .where(eq(staffInvitation.id, invitationId));

  revalidateStaffPaths(invite.businessId);
  return { ok: true };
}

export async function updateStaffRoleAction(input: {
  scope: StaffScope;
  tenantId?: string | null;
  businessId?: string | null;
  userId: string;
  roleId: string;
  businessScope?: "all" | "selected";
  selectedBusinessIds?: string[];
}): Promise<StaffActionResult> {
  const parsed = updateStaffRoleSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid_input" };

  const authz = await authorizeStaffManager({
    scope: parsed.data.scope,
    tenantId: parsed.data.tenantId,
    businessId: parsed.data.businessId,
  });
  if (!authz) return { ok: false, error: "unauthorized" };

  const validRole = await validateRoleForTarget({
    scope: parsed.data.scope,
    roleId: parsed.data.roleId,
    tenantId: authz.tenantId,
    businessId: authz.businessId,
  });
  if (!validRole) return { ok: false, error: "role_not_found" };

  if (parsed.data.scope === "platform") {
    const [existing] = await db
      .select({ isSuperAdmin: platformStaff.isSuperAdmin })
      .from(platformStaff)
      .where(eq(platformStaff.userId, parsed.data.userId))
      .limit(1);
    if (!existing) return { ok: false, error: "not_found" };
    if (existing.isSuperAdmin) return { ok: false, error: "protected_member" };

    await db
      .update(platformStaff)
      .set({ roleId: validRole.id })
      .where(eq(platformStaff.userId, parsed.data.userId));
  } else if (parsed.data.scope === "tenant" && authz.tenantId) {
    const [existing] = await db
      .select({
        isSuperAdmin: tenantStaff.isSuperAdmin,
        businessScope: tenantStaff.businessScope,
      })
      .from(tenantStaff)
      .where(
        and(
          eq(tenantStaff.tenantId, authz.tenantId),
          eq(tenantStaff.userId, parsed.data.userId)
        )
      )
      .limit(1);
    if (!existing) return { ok: false, error: "not_found" };
    if (existing.isSuperAdmin) return { ok: false, error: "protected_member" };

    const nextScope = parsed.data.businessScope ?? existing.businessScope;
    const validSelectedIds =
      nextScope === "selected" && parsed.data.selectedBusinessIds
        ? await filterValidTenantBusinessIds(
            authz.tenantId,
            parsed.data.selectedBusinessIds
          )
        : null;

    await db.transaction(async (tx) => {
      await tx
        .update(tenantStaff)
        .set({ roleId: validRole.id, businessScope: nextScope })
        .where(
          and(
            eq(tenantStaff.tenantId, authz.tenantId!),
            eq(tenantStaff.userId, parsed.data.userId)
          )
        );

      if (nextScope === "all") {
        await tx
          .delete(tenantStaffBusiness)
          .where(
            and(
              eq(tenantStaffBusiness.tenantId, authz.tenantId!),
              eq(tenantStaffBusiness.userId, parsed.data.userId)
            )
          );
      } else if (validSelectedIds !== null) {
        await tx
          .delete(tenantStaffBusiness)
          .where(
            and(
              eq(tenantStaffBusiness.tenantId, authz.tenantId!),
              eq(tenantStaffBusiness.userId, parsed.data.userId)
            )
          );
        if (validSelectedIds.length > 0) {
          await tx.insert(tenantStaffBusiness).values(
            validSelectedIds.map((bizId) => ({
              tenantId: authz.tenantId!,
              userId: parsed.data.userId,
              businessId: bizId,
            }))
          );
        }
      }
    });
  } else if (parsed.data.scope === "business" && authz.businessId) {
    await db
      .update(businessStaff)
      .set({ roleId: validRole.id })
      .where(
        and(
          eq(businessStaff.businessId, authz.businessId),
          eq(businessStaff.userId, parsed.data.userId)
        )
      );
  }

  revalidateStaffPaths(authz.businessId);
  return { ok: true };
}

export async function removeStaffAction(input: {
  scope: StaffScope;
  tenantId?: string | null;
  businessId?: string | null;
  userId: string;
}): Promise<StaffActionResult> {
  const parsed = removeStaffSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid_input" };

  const authz = await authorizeStaffManager({
    scope: parsed.data.scope,
    tenantId: parsed.data.tenantId,
    businessId: parsed.data.businessId,
  });
  if (!authz) return { ok: false, error: "unauthorized" };

  if (parsed.data.scope === "platform") {
    const [existing] = await db
      .select({ isSuperAdmin: platformStaff.isSuperAdmin })
      .from(platformStaff)
      .where(eq(platformStaff.userId, parsed.data.userId))
      .limit(1);
    if (!existing) return { ok: false, error: "not_found" };
    if (existing.isSuperAdmin) return { ok: false, error: "protected_member" };

    await db
      .delete(platformStaff)
      .where(eq(platformStaff.userId, parsed.data.userId));
  } else if (parsed.data.scope === "tenant" && authz.tenantId) {
    const [existing] = await db
      .select({ isSuperAdmin: tenantStaff.isSuperAdmin })
      .from(tenantStaff)
      .where(
        and(
          eq(tenantStaff.tenantId, authz.tenantId),
          eq(tenantStaff.userId, parsed.data.userId)
        )
      )
      .limit(1);
    if (!existing) return { ok: false, error: "not_found" };
    if (existing.isSuperAdmin) return { ok: false, error: "protected_member" };

    await db
      .delete(tenantStaff)
      .where(
        and(
          eq(tenantStaff.tenantId, authz.tenantId),
          eq(tenantStaff.userId, parsed.data.userId)
        )
      );
  } else if (parsed.data.scope === "business" && authz.businessId) {
    await db
      .delete(businessStaff)
      .where(
        and(
          eq(businessStaff.businessId, authz.businessId),
          eq(businessStaff.userId, parsed.data.userId)
        )
      );
  }

  revalidateStaffPaths(authz.businessId);
  return { ok: true };
}

export async function toggleBusinessCustomerStatusAction(input: {
  businessId: string;
  customerId: string;
  status: "active" | "blocked";
}): Promise<StaffActionResult> {
  const authz = await authorizeStaffManager({
    scope: "business",
    businessId: input.businessId,
  });
  if (!authz) return { ok: false, error: "unauthorized" };

  await db
    .update(businessCustomer)
    .set({ status: input.status })
    .where(
      and(
        eq(businessCustomer.id, input.customerId),
        eq(businessCustomer.businessId, input.businessId)
      )
    );

  revalidateStaffPaths(input.businessId);
  return { ok: true };
}

export async function acceptStaffInvitationAction(input: {
  token: string;
  name?: string;
  password?: string;
}): Promise<StaffActionResult<{ email: string; redirectTo: string }>> {
  const parsed = acceptInvitationSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid_input" };

  const tokenHash = createHash("sha256")
    .update(parsed.data.token)
    .digest("hex");
  const now = new Date();

  const [invite] = await db
    .select()
    .from(staffInvitation)
    .where(
      and(
        eq(staffInvitation.tokenHash, tokenHash),
        isNull(staffInvitation.acceptedAt),
        gt(staffInvitation.expiresAt, now)
      )
    )
    .limit(1);

  if (!invite) return { ok: false, error: "invite_invalid_or_expired" };

  const normalizedEmail = invite.email.trim().toLowerCase();
  const currentSession = await getHostSession();

  const [existingUser] = await db
    .select({ id: user.id, email: user.email })
    .from(user)
    .where(eq(user.email, normalizedEmail))
    .limit(1);

  let targetUserId: string;
  let newPasswordHash: string | null = null;

  if (!existingUser) {
    const cleanName = parsed.data.name?.trim() ?? "";
    const cleanPassword = parsed.data.password ?? "";
    if (cleanName.length < 2) return { ok: false, error: "invalid_name" };
    if (cleanPassword.length < 8) {
      return { ok: false, error: "password_too_short" };
    }
    targetUserId = randomUUID();
    newPasswordHash = await hashPassword(cleanPassword);
  } else {
    targetUserId = existingUser.id;
    const signedInAsInvitedUser =
      currentSession?.user.email.trim().toLowerCase() === normalizedEmail;

    if (!signedInAsInvitedUser) {
      const [credAccount] = await db
        .select({ password: account.password })
        .from(account)
        .where(
          and(
            eq(account.userId, targetUserId),
            eq(account.providerId, "credential")
          )
        )
        .limit(1);

      if (credAccount?.password) {
        const providedPassword = parsed.data.password ?? "";
        if (!providedPassword) {
          return { ok: false, error: "password_required_for_existing_account" };
        }
        const ok = await verifyPassword({
          hash: credAccount.password,
          password: providedPassword,
        });
        if (!ok) return { ok: false, error: "invalid_credentials" };
      } else {
        return { ok: false, error: "signin_required_for_existing_account" };
      }
    }
  }

  await db.transaction(async (tx) => {
    if (!existingUser && newPasswordHash) {
      await tx.insert(user).values({
        id: targetUserId,
        name: parsed.data.name!.trim(),
        email: normalizedEmail,
        emailVerified: true,
        mustChangePassword: false,
      });
      await tx.insert(account).values({
        id: randomUUID(),
        accountId: targetUserId,
        providerId: "credential",
        userId: targetUserId,
        password: newPasswordHash,
      });
    }

    if (invite.businessId) {
      await tx
        .insert(businessStaff)
        .values({
          businessId: invite.businessId,
          userId: targetUserId,
          roleId: invite.roleId,
        })
        .onConflictDoUpdate({
          target: [businessStaff.businessId, businessStaff.userId],
          set: { roleId: invite.roleId, updatedAt: new Date() },
        });
    } else if (invite.tenantId) {
      const [existingTenantStaff] = await tx
        .select({ isSuperAdmin: tenantStaff.isSuperAdmin })
        .from(tenantStaff)
        .where(
          and(
            eq(tenantStaff.tenantId, invite.tenantId),
            eq(tenantStaff.userId, targetUserId)
          )
        )
        .limit(1);

      if (!existingTenantStaff?.isSuperAdmin) {
        if (existingTenantStaff) {
          await tx
            .update(tenantStaff)
            .set({
              roleId: invite.roleId,
              businessScope: invite.businessScope,
            })
            .where(
              and(
                eq(tenantStaff.tenantId, invite.tenantId),
                eq(tenantStaff.userId, targetUserId)
              )
            );
        } else {
          await tx.insert(tenantStaff).values({
            tenantId: invite.tenantId,
            userId: targetUserId,
            isSuperAdmin: false,
            roleId: invite.roleId,
            businessScope: invite.businessScope,
          });
        }

        await tx
          .delete(tenantStaffBusiness)
          .where(
            and(
              eq(tenantStaffBusiness.tenantId, invite.tenantId),
              eq(tenantStaffBusiness.userId, targetUserId)
            )
          );

        if (
          invite.businessScope === "selected" &&
          invite.selectedBusinessIds.length > 0
        ) {
          const validIds = await filterValidTenantBusinessIds(
            invite.tenantId,
            invite.selectedBusinessIds
          );
          if (validIds.length > 0) {
            await tx.insert(tenantStaffBusiness).values(
              validIds.map((bizId) => ({
                tenantId: invite.tenantId!,
                userId: targetUserId,
                businessId: bizId,
              }))
            );
          }
        }
      }
    } else {
      const [existingPlatformStaff] = await tx
        .select({ isSuperAdmin: platformStaff.isSuperAdmin })
        .from(platformStaff)
        .where(eq(platformStaff.userId, targetUserId))
        .limit(1);

      if (!existingPlatformStaff?.isSuperAdmin) {
        if (existingPlatformStaff) {
          await tx
            .update(platformStaff)
            .set({ roleId: invite.roleId })
            .where(eq(platformStaff.userId, targetUserId));
        } else {
          await tx.insert(platformStaff).values({
            userId: targetUserId,
            isSuperAdmin: false,
            roleId: invite.roleId,
            roleScope: "platform",
          });
        }
      }
    }

    await tx
      .update(staffInvitation)
      .set({ acceptedAt: new Date() })
      .where(eq(staffInvitation.id, invite.id));
  });

  revalidateStaffPaths(invite.businessId);

  const isAlreadySignedIn =
    currentSession?.user.email.trim().toLowerCase() === normalizedEmail;

  return {
    ok: true,
    data: {
      email: normalizedEmail,
      redirectTo: isAlreadySignedIn ? "/dashboard" : "/signin",
    },
  };
}

export async function completeFirstPasswordChangeAction(input: {
  currentPassword: string;
  newPassword: string;
}): Promise<StaffActionResult> {
  const current = await getHostSession();
  if (!current) return { ok: false, error: "unauthorized" };

  const parsed = completePasswordChangeSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "invalid_input",
    };
  }

  const [credAccount] = await db
    .select({ id: account.id, password: account.password })
    .from(account)
    .where(
      and(
        eq(account.userId, current.user.id),
        eq(account.providerId, "credential")
      )
    )
    .limit(1);

  if (!credAccount?.password) {
    return { ok: false, error: "no_credential_account" };
  }

  const valid = await verifyPassword({
    hash: credAccount.password,
    password: parsed.data.currentPassword,
  });
  if (!valid) {
    return { ok: false, error: "invalid_current_password" };
  }

  const nextHash = await hashPassword(parsed.data.newPassword);

  await db.transaction(async (tx) => {
    await tx
      .update(account)
      .set({ password: nextHash })
      .where(eq(account.id, credAccount.id));
    await tx
      .update(user)
      .set({ mustChangePassword: false })
      .where(eq(user.id, current.user.id));
  });

  revalidatePath("/", "layout");
  return { ok: true };
}
