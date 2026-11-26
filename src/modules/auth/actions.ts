"use server";

import { generateRandomString } from "better-auth/crypto";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { tenant as tenantTable, user as userTable } from "@/db/schema";
import { getCurrentSession } from "./guards";
import { DEFAULT_ROLE_BY_USER_TYPE, HOME_PATH_BY_USER_TYPE } from "./roles";
import {
  completeOnboardingSchema,
  updateProfileSchema,
  type CompleteOnboardingInput,
  type UpdateProfileInput,
} from "./schemas";

export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export async function completeOnboardingAction(
  input: CompleteOnboardingInput
): Promise<ActionResult<{ redirectTo: string }>> {
  const current = await getCurrentSession();
  if (!current) {
    return { ok: false, error: "unauthorized" };
  }

  if (current.user.onboardingCompleted) {
    return {
      ok: true,
      data: { redirectTo: HOME_PATH_BY_USER_TYPE[current.user.userType] },
    };
  }

  const parsed = completeOnboardingSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "invalid_user_type" };
  }

  const nextUserType = parsed.data.userType;
  const nextRole = DEFAULT_ROLE_BY_USER_TYPE[nextUserType];

  await db.transaction(async (tx) => {
    await tx
      .update(userTable)
      .set({
        userType: nextUserType,
        role: nextRole,
        onboardingCompleted: true,
      })
      .where(eq(userTable.id, current.user.id));

    if (nextUserType === "businessOwner") {
      await tx
        .insert(tenantTable)
        .values({
          id: generateRandomString(24),
          ownerId: current.user.id,
          maxBusinesses: 1,
        })
        .onConflictDoNothing({ target: tenantTable.ownerId });
    }
  });

  revalidatePath("/", "layout");

  return {
    ok: true,
    data: { redirectTo: HOME_PATH_BY_USER_TYPE[nextUserType] },
  };
}

export async function updateProfileAction(
  input: UpdateProfileInput
): Promise<ActionResult<{ name: string }>> {
  const current = await getCurrentSession();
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
