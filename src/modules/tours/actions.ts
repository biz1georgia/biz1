"use server";

import { randomUUID } from "node:crypto";
import { and, eq, inArray, lte, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { business, businessBooking } from "@/db/schema";
import {
  getBusinessStaffAccess,
  getTenantAccess,
} from "@/modules/access/access";
import { getHostSession } from "@/modules/access/session";
import { isPluginActiveOnSite, listBusinessPlugins } from "@/modules/plugins";
import {
  addDaysIso,
  createManualVehicleBlockSchema,
  createTourBookingSchema,
  tourSiteContentSchema,
  type CreateTourBookingInput,
} from "./schemas";

export type TourBookingActionResult<T = undefined> =
  | (T extends undefined ? { ok: true } : { ok: true; data: T })
  | { ok: false; error: string };

export async function createTourBookingAction(
  input: CreateTourBookingInput
): Promise<
  TourBookingActionResult<{ id: string; isDemo: boolean; endDate: string }>
> {
  const parsed = createTourBookingSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "validation_failed" };
  }

  if (parsed.data.bookingDate > parsed.data.endDate) {
    return { ok: false, error: "invalid_date_range" };
  }

  if (parsed.data.isDraftPreview) {
    return {
      ok: true,
      data: {
        id: "demo-preview",
        isDemo: true,
        endDate: parsed.data.endDate,
      },
    };
  }

  const [target] = await db
    .select({
      id: business.id,
      slug: business.slug,
      status: business.status,
      publishedContent: business.publishedContent,
    })
    .from(business)
    .where(eq(business.id, parsed.data.businessId))
    .limit(1);

  if (!target || target.status !== "published" || !target.publishedContent) {
    return { ok: false, error: "not_found" };
  }

  const plugins = await listBusinessPlugins(target.id);
  const bookingPlugin = plugins.find((p) => p.pluginKey === "booking");
  if (!bookingPlugin || !isPluginActiveOnSite(bookingPlugin, "live")) {
    return { ok: false, error: "plugin_disabled" };
  }

  const contentParsed = tourSiteContentSchema.safeParse(target.publishedContent);
  if (!contentParsed.success) {
    return { ok: false, error: "invalid_site_config" };
  }

  const vehicle = contentParsed.data.vehicles.find(
    (v) => v.id === parsed.data.vehicleId && v.active
  );
  if (!vehicle) {
    return { ok: false, error: "vehicle_not_found" };
  }

  if (parsed.data.passengersCount > vehicle.seats) {
    return { ok: false, error: "exceeds_vehicle_seats" };
  }

  let effectiveEndDate = parsed.data.endDate;
  let tourId: string | null = null;
  let tourName: string | null = null;
  let routeDetails = parsed.data.routeDetails;

  if (parsed.data.bookingType === "tour_package") {
    const tour = contentParsed.data.tours.find(
      (item) => item.id === parsed.data.tourId && item.active
    );
    if (!tour) {
      return { ok: false, error: "tour_not_found" };
    }
    if (
      tour.compatibleVehicleIds.length > 0 &&
      !tour.compatibleVehicleIds.includes(vehicle.id)
    ) {
      return { ok: false, error: "vehicle_not_compatible" };
    }
    tourId = tour.id;
    tourName = tour.title.ka || tour.title.en;
    effectiveEndDate = addDaysIso(
      parsed.data.bookingDate,
      Math.max(0, tour.durationDays - 1)
    );
    if (!routeDetails && tour.routeStops.length > 0) {
      routeDetails = tour.routeStops.join(" → ");
    }
  }

  const currentSession = await getHostSession();
  const customerUserId =
    currentSession &&
    currentSession.context.type === "business" &&
    currentSession.context.businessId === target.id
      ? currentSession.user.id
      : null;

  const id = randomUUID();

  const txOutcome = await db.transaction(async (tx) => {
    const overlapping = await tx
      .select({ id: businessBooking.id })
      .from(businessBooking)
      .where(
        and(
          eq(businessBooking.businessId, target.id),
          eq(businessBooking.vehicleId, vehicle.id),
          inArray(businessBooking.status, ["pending", "confirmed"]),
          lte(businessBooking.bookingDate, effectiveEndDate),
          sql`COALESCE(${businessBooking.endDate}, ${businessBooking.bookingDate}) >= ${parsed.data.bookingDate}`
        )
      )
      .limit(1);

    if (overlapping.length > 0) {
      return { ok: false as const, error: "vehicle_unavailable" };
    }

    await tx.insert(businessBooking).values({
      id,
      businessId: target.id,
      userId: customerUserId,
      bookingType: parsed.data.bookingType,
      guestName: parsed.data.guestName,
      guestPhone: parsed.data.guestPhone,
      bookingDate: parsed.data.bookingDate,
      endDate: effectiveEndDate,
      bookingTime: parsed.data.bookingTime,
      guestsCount: String(parsed.data.passengersCount),
      zone:
        parsed.data.bookingType === "tour_package"
          ? (tourName ?? vehicle.name)
          : vehicle.name,
      vehicleId: vehicle.id,
      vehicleName: `${vehicle.name} (${vehicle.driverName})`,
      tourId,
      tourName,
      pickupLocation: parsed.data.pickupLocation,
      routeDetails,
      notes: parsed.data.notes,
      status: "pending",
    });

    return { ok: true as const };
  });

  if (!txOutcome.ok) {
    return { ok: false, error: txOutcome.error };
  }

  revalidatePath(`/dashboard/b/${target.id}/booking`);
  revalidatePath(`/sites/${target.slug}`, "layout");

  return {
    ok: true,
    data: { id, isDemo: false, endDate: effectiveEndDate },
  };
}

export async function createManualVehicleBlockAction(input: {
  businessId: string;
  vehicleId: string;
  vehicleName: string;
  bookingDate: string;
  endDate: string;
  guestName: string;
  guestPhone?: string;
  notes?: string;
}): Promise<TourBookingActionResult<{ id: string }>> {
  const parsed = createManualVehicleBlockSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "validation_failed" };
  }
  if (parsed.data.bookingDate > parsed.data.endDate) {
    return { ok: false, error: "invalid_date_range" };
  }

  const [tenantAccess, staffAccess] = await Promise.all([
    getTenantAccess("business:update", { businessId: parsed.data.businessId }),
    getBusinessStaffAccess("booking:manage"),
  ]);

  const authorized =
    Boolean(tenantAccess) ||
    Boolean(staffAccess && staffAccess.businessId === parsed.data.businessId);
  if (!authorized) {
    return { ok: false, error: "unauthorized" };
  }

  const id = randomUUID();
  const txOutcome = await db.transaction(async (tx) => {
    const overlapping = await tx
      .select({ id: businessBooking.id })
      .from(businessBooking)
      .where(
        and(
          eq(businessBooking.businessId, parsed.data.businessId),
          eq(businessBooking.vehicleId, parsed.data.vehicleId),
          inArray(businessBooking.status, ["pending", "confirmed"]),
          lte(businessBooking.bookingDate, parsed.data.endDate),
          sql`COALESCE(${businessBooking.endDate}, ${businessBooking.bookingDate}) >= ${parsed.data.bookingDate}`
        )
      )
      .limit(1);

    if (overlapping.length > 0) {
      return { ok: false as const, error: "vehicle_unavailable" };
    }

    await tx.insert(businessBooking).values({
      id,
      businessId: parsed.data.businessId,
      userId: null,
      bookingType: "manual_block",
      guestName: parsed.data.guestName,
      guestPhone: parsed.data.guestPhone,
      bookingDate: parsed.data.bookingDate,
      endDate: parsed.data.endDate,
      bookingTime: "09:00",
      guestsCount: "—",
      zone: parsed.data.vehicleName,
      vehicleId: parsed.data.vehicleId,
      vehicleName: parsed.data.vehicleName,
      tourId: null,
      tourName: null,
      pickupLocation: "",
      routeDetails: "",
      notes: parsed.data.notes,
      status: "confirmed",
    });

    return { ok: true as const };
  });

  if (!txOutcome.ok) {
    return { ok: false, error: txOutcome.error };
  }

  revalidatePath(`/dashboard/b/${parsed.data.businessId}/booking`);
  revalidatePath("/", "layout");

  return { ok: true, data: { id } };
}
