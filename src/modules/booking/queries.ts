import "server-only";

import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { businessBooking } from "@/db/schema";

export interface BusinessBookingRecord {
  id: string;
  guestName: string;
  guestPhone: string;
  bookingDate: string;
  bookingTime: string;
  guestsCount: string;
  zone: string;
  notes: string;
  status: "pending" | "confirmed" | "cancelled";
  createdAt: string;
}

export async function listBusinessBookings(
  businessId: string
): Promise<BusinessBookingRecord[]> {
  const rows = await db
    .select()
    .from(businessBooking)
    .where(eq(businessBooking.businessId, businessId))
    .orderBy(desc(businessBooking.createdAt))
    .limit(100);

  return rows.map((row) => ({
    id: row.id,
    guestName: row.guestName,
    guestPhone: row.guestPhone,
    bookingDate: row.bookingDate,
    bookingTime: row.bookingTime,
    guestsCount: row.guestsCount,
    zone: row.zone,
    notes: row.notes,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
  }));
}
