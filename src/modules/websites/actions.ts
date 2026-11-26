"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { business } from "@/db/schema";
import { getCurrentSession, hasScopedRole } from "@/modules/auth";
import { restaurantContentSchema, type RestaurantContent } from "./schemas";

export type WebsiteActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export async function updateTemplateContentAction(input: {
  websiteId: string;
  content: RestaurantContent;
}): Promise<WebsiteActionResult<{ slug: string }>> {
  const current = await getCurrentSession();
  if (
    !current ||
    !hasScopedRole(current.user, "platformAdmin", ["super_admin"])
  ) {
    return { ok: false, error: "unauthorized" };
  }

  const parsed = restaurantContentSchema.safeParse(input.content);
  if (!parsed.success) {
    return { ok: false, error: "validation_failed" };
  }

  const updated = await db
    .update(business)
    .set({
      content: parsed.data,
    })
    .where(and(eq(business.id, input.websiteId), eq(business.isTemplate, true)))
    .returning({ slug: business.slug });

  if (updated.length === 0) {
    return { ok: false, error: "template_not_found" };
  }

  revalidatePath("/", "layout");

  return {
    ok: true,
    data: { slug: updated[0].slug },
  };
}
