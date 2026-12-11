"use server";

import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { PostgresError } from "postgres";
import { db } from "@/db";
import {
  tenant as tenantTable,
  tenantMember,
  user as userTable,
} from "@/db/schema";
import { createDefaultRoles } from "@/modules/access/templates";
import { getHostSession } from "@/modules/access/session";
import { getTenantDefaultsSettings } from "@/modules/platform-admin/queries";
import {
  createWorkspaceSchema,
  updateProfileSchema,
  type CreateWorkspaceInput,
  type UpdateProfileInput,
} from "./schemas";

export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export async function createWorkspaceAction(
  input: CreateWorkspaceInput
): Promise<ActionResult<{ redirectTo: string }>> {
  const current = await getHostSession();
  if (!current) {
    return { ok: false, error: "unauthorized" };
  }

  if (current.context.type !== "platform") {
    return { ok: false, error: "platform_only" };
  }

  const parsed = createWorkspaceSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "invalid_name" };
  }

  try {
    await db.transaction(async (tx) => {
      const [existingMembership] = await tx
        .select({ tenantId: tenantMember.tenantId })
        .from(tenantMember)
        .where(
          and(
            eq(tenantMember.userId, current.user.id),
            eq(tenantMember.isSuperAdmin, true)
          )
        )
        .limit(1);
      if (existingMembership) return;

      const defaults = await getTenantDefaultsSettings();
      const newTenantId = randomUUID();
      await tx.insert(tenantTable).values({
        id: newTenantId,
        name: parsed.data.name,
        maxDraftDemoBusinesses: null,
        maxTrialBusinesses: null,
        maxPaidBusinesses: null,
        sharedCustomersEnabled: defaults.defaultSharedCustomersEnabled,
      });
      await tx.insert(tenantMember).values({
        tenantId: newTenantId,
        userId: current.user.id,
        isSuperAdmin: true,
        roleId: null,
        businessScope: "all",
      });
      await createDefaultRoles(tx, {
        scope: "tenant",
        tenantId: newTenantId,
      });
    });
  } catch (error) {
    if (
      error instanceof PostgresError &&
      error.code === "23505" &&
      error.constraint_name === "tenant_member_super_admin_user_uidx"
    ) {
      revalidatePath("/", "layout");
      return {
        ok: true,
        data: { redirectTo: "/dashboard" },
      };
    }
    throw error;
  }

  revalidatePath("/", "layout");

  return {
    ok: true,
    data: { redirectTo: "/dashboard" },
  };
}

export async function updateProfileAction(
  input: UpdateProfileInput
): Promise<ActionResult<{ name: string }>> {
  const current = await getHostSession();
  if (!current) {
    return { ok: false, error: "unauthorized" };
  }

  const parsed = updateProfileSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "invalid_input" };
  }

  await db
    .update(userTable)
    .set({ name: parsed.data.name })
    .where(eq(userTable.id, current.user.id));

  revalidatePath("/", "layout");

  return {
    ok: true,
    data: { name: parsed.data.name },
  };
}
