"use server";

import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { business, businessBooking } from "@/db/schema";
import { getTenantAccess } from "@/modules/access/access";
import { isPluginActiveOnSite, listBusinessPlugins } from "@/modules/plugins";
import {
  createBookingSchema,
  updateBookingStatusSchema,
  type CreateBookingInput,
} from "./schemas";

export type BookingActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export async function createPublicBookingAction(
  input: CreateBookingInput & { businessId: string; isDraftPreview?: boolean }
): Promise<BookingActionResult<{ id: string; isDemo: boolean }>> {
  const parsed = createBookingSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "validation_failed" };
  }

  if (input.isDraftPreview) {
    return { ok: true, data: { id: "demo-preview", isDemo: true } };
  }

  const [target] = await db
    .select({ id: business.id, status: business.status })
    .from(business)
    .where(eq(business.id, input.businessId))
    .limit(1);

  if (!target || target.status !== "published") {
    return { ok: false, error: "not_found" };
  }

  const plugins = await listBusinessPlugins(target.id);
  const bookingPlugin = plugins.find((p) => p.pluginKey === "booking");
  if (!bookingPlugin || !isPluginActiveOnSite(bookingPlugin, "live")) {
    return { ok: false, error: "plugin_disabled" };
  }

  const id = randomUUID();
  await db.insert(businessBooking).values({
    id,
    businessId: target.id,
    guestName: parsed.data.guestName,
    guestPhone: parsed.data.guestPhone,
    bookingDate: parsed.data.bookingDate,
    bookingTime: parsed.data.bookingTime,
    guestsCount: parsed.data.guestsCount,
    zone: parsed.data.zone,
    notes: parsed.data.notes,
    status: "pending",
  });

  revalidatePath(`/dashboard/b/${target.id}/booking`);

  return { ok: true, data: { id, isDemo: false } };
}

export async function updateBookingStatusAction(input: {
  businessId: string;
  bookingId: string;
  status: "pending" | "confirmed" | "cancelled";
}): Promise<BookingActionResult<{ status: "pending" | "confirmed" | "cancelled" }>> {
  const parsed = updateBookingStatusSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "invalid_input" };
  }

  const access = await getTenantAccess("business:update", {
    businessId: parsed.data.businessId,
  });
  if (!access) {
    return { ok: false, error: "unauthorized" };
  }

  await db
    .update(businessBooking)
    .set({ status: parsed.data.status })
    .where(
      and(
        eq(businessBooking.id, parsed.data.bookingId),
        eq(businessBooking.businessId, parsed.data.businessId)
      )
    );

  revalidatePath(`/dashboard/b/${parsed.data.businessId}/booking`);

  return { ok: true, data: { status: parsed.data.status } };
}
