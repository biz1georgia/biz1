import "server-only";

import { createHash } from "node:crypto";
import { and, asc, desc, eq, gt, inArray, isNull } from "drizzle-orm";
import { db } from "@/db";
import {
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
import type {
  BusinessCustomerRow,
  BusinessStaffRow,
  PendingInvitationRow,
  PlatformStaffRow,
  PublicInvitationDetails,
  StaffBusinessOption,
  StaffRoleOption,
  StaffScope,
  TenantStaffRow,
} from "./staff-types";

export async function doesUserRequirePasswordChange(
  userId: string
): Promise<boolean> {
  const [row] = await db
    .select({ mustChangePassword: user.mustChangePassword })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);
  return Boolean(row?.mustChangePassword);
}

export async function listPlatformStaffData(): Promise<{
  staff: PlatformStaffRow[];
  roles: StaffRoleOption[];
  invitations: PendingInvitationRow[];
}> {
  const now = new Date();
  const [staffRows, roleRows, inviteRows] = await Promise.all([
    db
      .select({
        userId: platformStaff.userId,
        name: user.name,
        email: user.email,
        isSuperAdmin: platformStaff.isSuperAdmin,
        roleId: platformStaff.roleId,
        roleName: role.name,
        mustChangePassword: user.mustChangePassword,
        createdAt: platformStaff.createdAt,
      })
      .from(platformStaff)
      .innerJoin(user, eq(platformStaff.userId, user.id))
      .leftJoin(role, eq(platformStaff.roleId, role.id))
      .orderBy(desc(platformStaff.isSuperAdmin), asc(platformStaff.createdAt)),
    db
      .select({
        id: role.id,
        key: role.key,
        name: role.name,
        scope: role.scope,
        businessId: role.businessId,
      })
      .from(role)
      .where(eq(role.scope, "platform"))
      .orderBy(asc(role.name)),
    db
      .select({
        id: staffInvitation.id,
        email: staffInvitation.email,
        tenantId: staffInvitation.tenantId,
        businessId: staffInvitation.businessId,
        roleId: staffInvitation.roleId,
        roleName: role.name,
        businessScope: staffInvitation.businessScope,
        selectedBusinessIds: staffInvitation.selectedBusinessIds,
        inviterName: user.name,
        expiresAt: staffInvitation.expiresAt,
        createdAt: staffInvitation.createdAt,
      })
      .from(staffInvitation)
      .innerJoin(role, eq(staffInvitation.roleId, role.id))
      .innerJoin(user, eq(staffInvitation.invitedBy, user.id))
      .where(
        and(
          isNull(staffInvitation.tenantId),
          isNull(staffInvitation.businessId),
          isNull(staffInvitation.acceptedAt),
          gt(staffInvitation.expiresAt, now)
        )
      )
      .orderBy(desc(staffInvitation.createdAt)),
  ]);

  return {
    staff: staffRows.map((row) => ({
      ...row,
      roleName: row.roleName ?? null,
      createdAt: row.createdAt.toISOString(),
    })),
    roles: roleRows,
    invitations: inviteRows.map((row) => ({
      id: row.id,
      email: row.email,
      scope: "platform",
      tenantId: null,
      businessId: null,
      businessSlug: null,
      roleId: row.roleId,
      roleName: row.roleName,
      businessScope: row.businessScope,
      selectedBusinessIds: row.selectedBusinessIds ?? [],
      inviterName: row.inviterName,
      expiresAt: row.expiresAt.toISOString(),
      createdAt: row.createdAt.toISOString(),
    })),
  };
}

export async function listTenantTeamData(tenantId: string): Promise<{
  tenantId: string;
  tenantName: string;
  tenantStaff: TenantStaffRow[];
  businessStaff: BusinessStaffRow[];
  businesses: StaffBusinessOption[];
  tenantRoles: StaffRoleOption[];
  businessRolesByBusinessId: Record<string, StaffRoleOption[]>;
  invitations: PendingInvitationRow[];
} | null> {
  const [tenantRow] = await db
    .select({ id: tenant.id, name: tenant.name })
    .from(tenant)
    .where(eq(tenant.id, tenantId))
    .limit(1);
  if (!tenantRow) return null;

  const now = new Date();
  const [
    tStaffRows,
    tStaffBizRows,
    bizRows,
    tenantRoleRows,
    inviteRows,
  ] = await Promise.all([
    db
      .select({
        tenantId: tenantStaff.tenantId,
        userId: tenantStaff.userId,
        name: user.name,
        email: user.email,
        isSuperAdmin: tenantStaff.isSuperAdmin,
        roleId: tenantStaff.roleId,
        roleName: role.name,
        businessScope: tenantStaff.businessScope,
        mustChangePassword: user.mustChangePassword,
        createdAt: tenantStaff.createdAt,
      })
      .from(tenantStaff)
      .innerJoin(user, eq(tenantStaff.userId, user.id))
      .leftJoin(role, eq(tenantStaff.roleId, role.id))
      .where(eq(tenantStaff.tenantId, tenantId))
      .orderBy(desc(tenantStaff.isSuperAdmin), asc(tenantStaff.createdAt)),
    db
      .select({
        userId: tenantStaffBusiness.userId,
        businessId: tenantStaffBusiness.businessId,
      })
      .from(tenantStaffBusiness)
      .where(eq(tenantStaffBusiness.tenantId, tenantId)),
    db
      .select({
        id: business.id,
        slug: business.slug,
        status: business.status,
      })
      .from(business)
      .where(
        and(eq(business.tenantId, tenantId), eq(business.isTemplate, false))
      )
      .orderBy(asc(business.createdAt)),
    db
      .select({
        id: role.id,
        key: role.key,
        name: role.name,
        scope: role.scope,
        businessId: role.businessId,
      })
      .from(role)
      .where(and(eq(role.scope, "tenant"), eq(role.tenantId, tenantId)))
      .orderBy(asc(role.name)),
    db
      .select({
        id: staffInvitation.id,
        email: staffInvitation.email,
        tenantId: staffInvitation.tenantId,
        businessId: staffInvitation.businessId,
        businessSlug: business.slug,
        roleId: staffInvitation.roleId,
        roleName: role.name,
        businessScope: staffInvitation.businessScope,
        selectedBusinessIds: staffInvitation.selectedBusinessIds,
        inviterName: user.name,
        expiresAt: staffInvitation.expiresAt,
        createdAt: staffInvitation.createdAt,
      })
      .from(staffInvitation)
      .innerJoin(role, eq(staffInvitation.roleId, role.id))
      .innerJoin(user, eq(staffInvitation.invitedBy, user.id))
      .leftJoin(business, eq(staffInvitation.businessId, business.id))
      .where(
        and(
          eq(staffInvitation.tenantId, tenantId),
          isNull(staffInvitation.acceptedAt),
          gt(staffInvitation.expiresAt, now)
        )
      )
      .orderBy(desc(staffInvitation.createdAt)),
  ]);

  const bizIds = bizRows.map((b) => b.id);
  const [bStaffRows, bRoleRows] =
    bizIds.length > 0
      ? await Promise.all([
          db
            .select({
              businessId: businessStaff.businessId,
              businessSlug: business.slug,
              userId: businessStaff.userId,
              name: user.name,
              email: user.email,
              roleId: businessStaff.roleId,
              roleName: role.name,
              mustChangePassword: user.mustChangePassword,
              createdAt: businessStaff.createdAt,
            })
            .from(businessStaff)
            .innerJoin(business, eq(businessStaff.businessId, business.id))
            .innerJoin(user, eq(businessStaff.userId, user.id))
            .innerJoin(role, eq(businessStaff.roleId, role.id))
            .where(inArray(businessStaff.businessId, bizIds))
            .orderBy(asc(business.slug), asc(businessStaff.createdAt)),
          db
            .select({
              id: role.id,
              key: role.key,
              name: role.name,
              scope: role.scope,
              businessId: role.businessId,
            })
            .from(role)
            .where(
              and(eq(role.scope, "business"), inArray(role.businessId, bizIds))
            )
            .orderBy(asc(role.name)),
        ])
      : [[], []];

  const selectedBizByUser = new Map<string, string[]>();
  for (const row of tStaffBizRows) {
    const list = selectedBizByUser.get(row.userId) ?? [];
    list.push(row.businessId);
    selectedBizByUser.set(row.userId, list);
  }

  const businessRolesByBusinessId: Record<string, StaffRoleOption[]> = {};
  for (const r of bRoleRows) {
    if (!r.businessId) continue;
    const list = businessRolesByBusinessId[r.businessId] ?? [];
    list.push(r);
    businessRolesByBusinessId[r.businessId] = list;
  }

  return {
    tenantId: tenantRow.id,
    tenantName: tenantRow.name,
    tenantStaff: tStaffRows.map((row) => ({
      ...row,
      roleName: row.roleName ?? null,
      selectedBusinessIds: selectedBizByUser.get(row.userId) ?? [],
      createdAt: row.createdAt.toISOString(),
    })),
    businessStaff: bStaffRows.map((row) => ({
      ...row,
      createdAt: row.createdAt.toISOString(),
    })),
    businesses: bizRows,
    tenantRoles: tenantRoleRows,
    businessRolesByBusinessId,
    invitations: inviteRows.map((row) => ({
      id: row.id,
      email: row.email,
      scope: row.businessId ? "business" : "tenant",
      tenantId: row.tenantId,
      businessId: row.businessId,
      businessSlug: row.businessSlug ?? null,
      roleId: row.roleId,
      roleName: row.roleName,
      businessScope: row.businessScope,
      selectedBusinessIds: row.selectedBusinessIds ?? [],
      inviterName: row.inviterName,
      expiresAt: row.expiresAt.toISOString(),
      createdAt: row.createdAt.toISOString(),
    })),
  };
}

export async function listBusinessUsersData(businessId: string): Promise<{
  businessId: string;
  businessSlug: string;
  tenantId: string;
  staff: BusinessStaffRow[];
  customers: BusinessCustomerRow[];
  businessRoles: StaffRoleOption[];
  invitations: PendingInvitationRow[];
} | null> {
  const [bizRow] = await db
    .select({
      id: business.id,
      slug: business.slug,
      tenantId: business.tenantId,
    })
    .from(business)
    .where(eq(business.id, businessId))
    .limit(1);
  if (!bizRow) return null;

  const now = new Date();
  const [staffRows, customerRows, roleRows, inviteRows] = await Promise.all([
    db
      .select({
        businessId: businessStaff.businessId,
        userId: businessStaff.userId,
        name: user.name,
        email: user.email,
        roleId: businessStaff.roleId,
        roleName: role.name,
        mustChangePassword: user.mustChangePassword,
        createdAt: businessStaff.createdAt,
      })
      .from(businessStaff)
      .innerJoin(user, eq(businessStaff.userId, user.id))
      .innerJoin(role, eq(businessStaff.roleId, role.id))
      .where(eq(businessStaff.businessId, businessId))
      .orderBy(asc(businessStaff.createdAt)),
    db
      .select({
        id: businessCustomer.id,
        businessId: businessCustomer.businessId,
        userId: businessCustomer.userId,
        name: user.name,
        email: user.email,
        status: businessCustomer.status,
        roleId: businessCustomer.roleId,
        roleName: role.name,
        createdAt: businessCustomer.createdAt,
      })
      .from(businessCustomer)
      .innerJoin(user, eq(businessCustomer.userId, user.id))
      .leftJoin(role, eq(businessCustomer.roleId, role.id))
      .where(eq(businessCustomer.businessId, businessId))
      .orderBy(desc(businessCustomer.createdAt)),
    db
      .select({
        id: role.id,
        key: role.key,
        name: role.name,
        scope: role.scope,
        businessId: role.businessId,
      })
      .from(role)
      .where(and(eq(role.scope, "business"), eq(role.businessId, businessId)))
      .orderBy(asc(role.name)),
    db
      .select({
        id: staffInvitation.id,
        email: staffInvitation.email,
        tenantId: staffInvitation.tenantId,
        businessId: staffInvitation.businessId,
        roleId: staffInvitation.roleId,
        roleName: role.name,
        businessScope: staffInvitation.businessScope,
        selectedBusinessIds: staffInvitation.selectedBusinessIds,
        inviterName: user.name,
        expiresAt: staffInvitation.expiresAt,
        createdAt: staffInvitation.createdAt,
      })
      .from(staffInvitation)
      .innerJoin(role, eq(staffInvitation.roleId, role.id))
      .innerJoin(user, eq(staffInvitation.invitedBy, user.id))
      .where(
        and(
          eq(staffInvitation.businessId, businessId),
          isNull(staffInvitation.acceptedAt),
          gt(staffInvitation.expiresAt, now)
        )
      )
      .orderBy(desc(staffInvitation.createdAt)),
  ]);

  return {
    businessId: bizRow.id,
    businessSlug: bizRow.slug,
    tenantId: bizRow.tenantId,
    staff: staffRows.map((row) => ({
      ...row,
      businessSlug: bizRow.slug,
      createdAt: row.createdAt.toISOString(),
    })),
    customers: customerRows.map((row) => ({
      ...row,
      roleName: row.roleName ?? null,
      createdAt: row.createdAt.toISOString(),
    })),
    businessRoles: roleRows,
    invitations: inviteRows.map((row) => ({
      id: row.id,
      email: row.email,
      scope: "business",
      tenantId: row.tenantId,
      businessId: row.businessId,
      businessSlug: bizRow.slug,
      roleId: row.roleId,
      roleName: row.roleName,
      businessScope: row.businessScope,
      selectedBusinessIds: row.selectedBusinessIds ?? [],
      inviterName: row.inviterName,
      expiresAt: row.expiresAt.toISOString(),
      createdAt: row.createdAt.toISOString(),
    })),
  };
}

export async function getInvitationByToken(
  rawToken: string
): Promise<PublicInvitationDetails | null> {
  const token = rawToken.trim();
  if (!token || token.length < 16) return null;

  const tokenHash = createHash("sha256").update(token).digest("hex");
  const now = new Date();

  const [row] = await db
    .select({
      id: staffInvitation.id,
      email: staffInvitation.email,
      tenantId: staffInvitation.tenantId,
      tenantName: tenant.name,
      businessId: staffInvitation.businessId,
      businessSlug: business.slug,
      roleName: role.name,
      inviterName: user.name,
      expiresAt: staffInvitation.expiresAt,
    })
    .from(staffInvitation)
    .innerJoin(role, eq(staffInvitation.roleId, role.id))
    .innerJoin(user, eq(staffInvitation.invitedBy, user.id))
    .leftJoin(tenant, eq(staffInvitation.tenantId, tenant.id))
    .leftJoin(business, eq(staffInvitation.businessId, business.id))
    .where(
      and(
        eq(staffInvitation.tokenHash, tokenHash),
        isNull(staffInvitation.acceptedAt),
        gt(staffInvitation.expiresAt, now)
      )
    )
    .limit(1);

  if (!row) return null;

  const [existingUser] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, row.email.trim().toLowerCase()))
    .limit(1);

  const scope: StaffScope = row.businessId
    ? "business"
    : row.tenantId
      ? "tenant"
      : "platform";

  return {
    id: row.id,
    email: row.email,
    scope,
    tenantName: row.tenantName ?? null,
    businessSlug: row.businessSlug ?? null,
    roleName: row.roleName,
    inviterName: row.inviterName,
    hasExistingAccount: Boolean(existingUser),
    expiresAt: row.expiresAt.toISOString(),
  };
}
