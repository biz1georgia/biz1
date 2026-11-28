"use server";

import { randomBytes } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
  business as businessTable,
  businessMember,
  businessUser,
  tenant as tenantTable,
  user as userTable,
} from "@/db/schema";
import { getCurrentSession } from "@/modules/auth";
import { getBusinessUserByEmail } from "./queries";
import {
  DEFAULT_BUSINESS_USER_ROLE,
  type TenantUserRole,
} from "./roles";
import {
  businessUserSignInSchema,
  businessUserSignUpSchema,
  inviteMemberSchema,
  type BusinessUserSignInInput,
  type BusinessUserSignUpInput,
  type InviteMemberInput,
} from "./schemas";
import {
  createBusinessUserSession,
  destroyBusinessUserSession,
  hashPassword,
  verifyPassword,
} from "./session";

export type BusinessUserActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export async function businessUserSignUpAction(
  slug: string,
  input: BusinessUserSignUpInput
): Promise<BusinessUserActionResult<{ name: string }>> {
  const parsed = businessUserSignUpSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "invalid_input" };
  }

  const normalizedSlug = slug.trim().toLowerCase();
  const businessRows = await db
    .select({ id: businessTable.id })
    .from(businessTable)
    .where(eq(businessTable.slug, normalizedSlug))
    .limit(1);

  const businessId = businessRows[0]?.id;
  if (!businessId) {
    return { ok: false, error: "business_not_found" };
  }

  const email = parsed.data.email.trim().toLowerCase();
  const existing = await getBusinessUserByEmail(businessId, email);
  if (existing) {
    return { ok: false, error: "email_taken" };
  }

  const id = randomBytes(16).toString("hex");
  await db.insert(businessUser).values({
    id,
    businessId,
    type: "customer",
    role: DEFAULT_BUSINESS_USER_ROLE,
    name: parsed.data.name,
    email,
    passwordHash: hashPassword(parsed.data.password),
    emailVerified: false,
  });

  await createBusinessUserSession(id);

  return { ok: true, data: { name: parsed.data.name } };
}

export async function businessUserSignInAction(
  slug: string,
  input: BusinessUserSignInInput
): Promise<BusinessUserActionResult<{ name: string }>> {
  const parsed = businessUserSignInSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "invalid_input" };
  }

  const normalizedSlug = slug.trim().toLowerCase();
  const businessRows = await db
    .select({ id: businessTable.id })
    .from(businessTable)
    .where(eq(businessTable.slug, normalizedSlug))
    .limit(1);

  const businessId = businessRows[0]?.id;
  if (!businessId) {
    return { ok: false, error: "business_not_found" };
  }

  const record = await getBusinessUserByEmail(businessId, parsed.data.email);
  if (!record || !record.passwordHash) {
    return { ok: false, error: "invalid_credentials" };
  }

  const valid = verifyPassword(parsed.data.password, record.passwordHash);
  if (!valid) {
    return { ok: false, error: "invalid_credentials" };
  }

  await createBusinessUserSession(record.id);

  return { ok: true, data: { name: record.name } };
}

export async function businessUserSignOutAction(): Promise<
  BusinessUserActionResult<undefined>
> {
  await destroyBusinessUserSession();
  return { ok: true, data: undefined };
}

async function canManageMembers(
  userId: string,
  businessId: string
): Promise<boolean> {
  const current = await getCurrentSession();
  if (!current || current.user.id !== userId) return false;
  if (current.user.userType === "platformAdmin") return true;

  const ownerRows = await db
    .select({ ownerId: tenantTable.ownerId })
    .from(businessTable)
    .innerJoin(tenantTable, eq(businessTable.tenantId, tenantTable.id))
    .where(eq(businessTable.id, businessId))
    .limit(1);
  if (ownerRows[0]?.ownerId === userId) return true;

  const memberRows = await db
    .select({ tenantUserRole: businessMember.tenantUserRole })
    .from(businessMember)
    .where(
      and(
        eq(businessMember.businessId, businessId),
        eq(businessMember.userId, userId)
      )
    )
    .limit(1);
  return memberRows[0]?.tenantUserRole === "admin";
}

export async function inviteBusinessMemberAction(
  input: InviteMemberInput
): Promise<BusinessUserActionResult<{ tenantUserRole: TenantUserRole }>> {
  const parsed = inviteMemberSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "invalid_input" };
  }

  const current = await getCurrentSession();
  if (!current) {
    return { ok: false, error: "unauthorized" };
  }

  const canManage = await canManageMembers(
    current.user.id,
    parsed.data.businessId
  );
  if (!canManage) {
    return { ok: false, error: "forbidden" };
  }

  const email = parsed.data.email.trim().toLowerCase();
  const userRows = await db
    .select({ id: userTable.id })
    .from(userTable)
    .where(eq(userTable.email, email))
    .limit(1);

  const memberUserId = userRows[0]?.id;
  if (!memberUserId) {
    return { ok: false, error: "user_not_found" };
  }

  await db
    .insert(businessMember)
    .values({
      id: randomBytes(16).toString("hex"),
      businessId: parsed.data.businessId,
      userId: memberUserId,
      tenantUserRole: parsed.data.tenantUserRole,
    })
    .onConflictDoNothing({
      target: [businessMember.businessId, businessMember.userId],
    });

  revalidatePath("/", "layout");

  return { ok: true, data: { tenantUserRole: parsed.data.tenantUserRole } };
}

export async function removeBusinessMemberAction(
  businessId: string,
  memberId: string
): Promise<BusinessUserActionResult<undefined>> {
  const current = await getCurrentSession();
  if (!current) {
    return { ok: false, error: "unauthorized" };
  }

  const canManage = await canManageMembers(current.user.id, businessId);
  if (!canManage) {
    return { ok: false, error: "forbidden" };
  }

  await db
    .delete(businessMember)
    .where(
      and(
        eq(businessMember.id, memberId),
        eq(businessMember.businessId, businessId)
      )
    );

  revalidatePath("/", "layout");

  return { ok: true, data: undefined };
}