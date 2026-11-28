import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { business, businessMember, businessUser, user } from "@/db/schema";
import type { TenantUserRole } from "./roles";

export interface BusinessUserRecord {
  id: string;
  businessId: string;
  type: string;
  role: string;
  name: string;
  email: string;
  passwordHash: string | null;
}

export async function getBusinessUserByEmail(
  businessId: string,
  email: string
): Promise<BusinessUserRecord | null> {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return null;

  const rows = await db
    .select({
      id: businessUser.id,
      businessId: businessUser.businessId,
      type: businessUser.type,
      role: businessUser.role,
      name: businessUser.name,
      email: businessUser.email,
      passwordHash: businessUser.passwordHash,
    })
    .from(businessUser)
    .where(
      and(
        eq(businessUser.businessId, businessId),
        eq(businessUser.email, normalized)
      )
    )
    .limit(1);

  return rows[0] ?? null;
}

export interface BusinessMemberRecord {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  tenantUserRole: TenantUserRole;
  createdAt: string;
}

export async function listBusinessMembers(
  businessId: string
): Promise<BusinessMemberRecord[]> {
  const rows = await db
    .select({
      id: businessMember.id,
      userId: businessMember.userId,
      userName: user.name,
      userEmail: user.email,
      tenantUserRole: businessMember.tenantUserRole,
      createdAt: businessMember.createdAt,
    })
    .from(businessMember)
    .innerJoin(user, eq(businessMember.userId, user.id))
    .where(eq(businessMember.businessId, businessId))
    .orderBy(asc(businessMember.createdAt));

  return rows.map((row) => ({
    ...row,
    createdAt: row.createdAt.toISOString(),
  }));
}

export async function isBusinessMember(
  userId: string,
  businessId: string,
  allowedRoles: readonly TenantUserRole[]
): Promise<boolean> {
  const rows = await db
    .select({ tenantUserRole: businessMember.tenantUserRole })
    .from(businessMember)
    .where(
      and(
        eq(businessMember.userId, userId),
        eq(businessMember.businessId, businessId)
      )
    )
    .limit(1);

  const role = rows[0]?.tenantUserRole;
  return role ? allowedRoles.includes(role) : false;
}

export async function getBusinessMemberRole(
  userId: string,
  businessId: string
): Promise<TenantUserRole | null> {
  const rows = await db
    .select({ tenantUserRole: businessMember.tenantUserRole })
    .from(businessMember)
    .where(
      and(
        eq(businessMember.userId, userId),
        eq(businessMember.businessId, businessId)
      )
    )
    .limit(1);

  return rows[0]?.tenantUserRole ?? null;
}

export interface BusinessLoginContext {
  id: string;
  slug: string;
  brandShort: string;
}

export async function getBusinessLoginContext(
  slug: string
): Promise<BusinessLoginContext | null> {
  const normalized = slug.trim().toLowerCase();
  if (!normalized) return null;

  const rows = await db
    .select({
      id: business.id,
      slug: business.slug,
      content: business.content,
    })
    .from(business)
    .where(and(eq(business.slug, normalized), eq(business.status, "published")))
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  const content = row.content as {
    languages?: { ka?: { brandShort?: string } };
  };
  const brandShort =
    content.languages?.ka?.brandShort ?? row.slug.slice(0, 2).toUpperCase();

  return { id: row.id, slug: row.slug, brandShort };
}