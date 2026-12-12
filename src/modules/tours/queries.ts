import "server-only";

import { and, asc, desc, eq, inArray, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import { businessBooking } from "@/db/schema";

export interface OccupiedVehicleSlot {
  id: string;
  vehicleId: string;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  status: "pending" | "confirmed";
  bookingType: string;
}

export interface RichBookingRecord {
  id: string;
  businessId: string;
  userId: string | null;
  bookingType: string;
  guestName: string;
  guestPhone: string;
  bookingDate: string;
  endDate: string;
  bookingTime: string;
  endTime: string;
  guestsCount: string;
  zone: string;
  vehicleId: string | null;
  vehicleName: string | null;
  tourId: string | null;
  tourName: string | null;
  pickupLocation: string;
  routeDetails: string;
  notes: string;
  status: "pending" | "confirmed" | "cancelled";
  createdAt: string;
}

export async function listOccupiedVehicleSlots(
  businessId: string
): Promise<OccupiedVehicleSlot[]> {
  const rows = await db
    .select({
      id: businessBooking.id,
      vehicleId: businessBooking.vehicleId,
      bookingDate: businessBooking.bookingDate,
      bookingTime: businessBooking.bookingTime,
      endDate: businessBooking.endDate,
      endTime: businessBooking.endTime,
      status: businessBooking.status,
      bookingType: businessBooking.bookingType,
    })
    .from(businessBooking)
    .where(
      and(
        eq(businessBooking.businessId, businessId),
        isNotNull(businessBooking.vehicleId),
        inArray(businessBooking.status, ["pending", "confirmed"])
      )
    )
    .orderBy(asc(businessBooking.bookingDate), asc(businessBooking.bookingTime));

  return rows
    .filter((row): row is typeof row & { vehicleId: string } =>
      Boolean(row.vehicleId)
    )
    .map((row) => ({
      id: row.id,
      vehicleId: row.vehicleId,
      startDate: row.bookingDate,
      startTime: row.bookingTime || "09:00",
      endDate: row.endDate ?? row.bookingDate,
      endTime: row.endTime || "18:00",
      status: row.status as "pending" | "confirmed",
      bookingType: row.bookingType,
    }));
}

export async function listBusinessBookingsRich(
  businessId: string
): Promise<RichBookingRecord[]> {
  const rows = await db
    .select()
    .from(businessBooking)
    .where(eq(businessBooking.businessId, businessId))
    .orderBy(desc(businessBooking.createdAt))
    .limit(200);

  return rows.map((row) => ({
    id: row.id,
    businessId: row.businessId,
    userId: row.userId ?? null,
    bookingType: row.bookingType,
    guestName: row.guestName,
    guestPhone: row.guestPhone,
    bookingDate: row.bookingDate,
    endDate: row.endDate ?? row.bookingDate,
    bookingTime: row.bookingTime,
    endTime: row.endTime || "18:00",
    guestsCount: row.guestsCount,
    zone: row.zone,
    vehicleId: row.vehicleId ?? null,
    vehicleName: row.vehicleName ?? null,
    tourId: row.tourId ?? null,
    tourName: row.tourName ?? null,
    pickupLocation: row.pickupLocation,
    routeDetails: row.routeDetails,
    notes: row.notes,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
  }));
}

export async function listMyCustomerBookings(
  businessId: string,
  userId: string
): Promise<RichBookingRecord[]> {
  const rows = await db
    .select()
    .from(businessBooking)
    .where(
      and(
        eq(businessBooking.businessId, businessId),
        eq(businessBooking.userId, userId)
      )
    )
    .orderBy(desc(businessBooking.createdAt))
    .limit(50);

  return rows.map((row) => ({
    id: row.id,
    businessId: row.businessId,
    userId: row.userId ?? null,
    bookingType: row.bookingType,
    guestName: row.guestName,
    guestPhone: row.guestPhone,
    bookingDate: row.bookingDate,
    endDate: row.endDate ?? row.bookingDate,
    bookingTime: row.bookingTime,
    endTime: row.endTime || "18:00",
    guestsCount: row.guestsCount,
    zone: row.zone,
    vehicleId: row.vehicleId ?? null,
    vehicleName: row.vehicleName ?? null,
    tourId: row.tourId ?? null,
    tourName: row.tourName ?? null,
    pickupLocation: row.pickupLocation,
    routeDetails: row.routeDetails,
    notes: row.notes,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
  }));
}
