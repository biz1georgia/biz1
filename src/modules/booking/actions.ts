"use server";

import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { business, businessBooking } from "@/db/schema";
import {
  getBusinessStaffAccess,
  getTenantAccess,
} from "@/modules/access/access";
import { joinBusinessAction } from "@/modules/access/actions";
import { getHostSession } from "@/modules/access/session";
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
    .select({
      id: business.id,
      slug: business.slug,
      isTemplate: business.isTemplate,
      status: business.status,
    })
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

  const usersPlugin = plugins.find((p) => p.pluginKey === "users");
  const authRequired =
    !target.isTemplate &&
    Boolean(usersPlugin) &&
    isPluginActiveOnSite(usersPlugin!, "live");

  const currentSession = await getHostSession();
  const customerUserId =
    currentSession &&
    currentSession.context.type === "business" &&
    currentSession.context.businessId === target.id
      ? currentSession.user.id
      : null;

  if (authRequired && !customerUserId) {
    return { ok: false, error: "auth_required" };
  }

  if (customerUserId && !target.isTemplate) {
    const joinRes = await joinBusinessAction();
    if (!joinRes.ok && joinRes.error === "blocked") {
      return { ok: false, error: "customer_blocked" };
    }
  }

  const id = randomUUID();
  await db.insert(businessBooking).values({
    id,
    businessId: target.id,
    userId: customerUserId,
    bookingType: "standard",
    guestName: parsed.data.guestName,
    guestPhone: parsed.data.guestPhone,
    bookingDate: parsed.data.bookingDate,
    endDate: parsed.data.bookingDate,
    bookingTime: parsed.data.bookingTime,
    endTime: parsed.data.bookingTime,
    guestsCount: parsed.data.guestsCount,
    zone: parsed.data.zone,
    notes: parsed.data.notes,
    status: "pending",
  });

  revalidatePath(`/dashboard/b/${target.id}/booking`);
  revalidatePath(`/sites/${target.slug}`, "layout");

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

  const [tenantAccess, staffAccess] = await Promise.all([
    getTenantAccess("business:update", {
      businessId: parsed.data.businessId,
    }),
    getBusinessStaffAccess("booking:manage"),
  ]);
  const authorized =
    Boolean(tenantAccess) ||
    Boolean(staffAccess && staffAccess.businessId === parsed.data.businessId);
  if (!authorized) {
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
  revalidatePath("/", "layout");

  return { ok: true, data: { status: parsed.data.status } };
}
