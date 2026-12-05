import { z } from "zod";

export const BOOKING_GUEST_OPTIONS = ["2", "3", "4", "6", "8", "10+"] as const;

export const createBookingSchema = z.object({
  guestName: z.string().trim().min(2).max(80),
  guestPhone: z.string().trim().min(6).max(32),
  bookingDate: z.string().trim().min(8).max(16),
  bookingTime: z.string().trim().min(4).max(10),
  guestsCount: z.string().trim().min(1).max(12),
  zone: z.string().trim().min(1).max(60),
  notes: z.string().trim().max(300),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;

export const updateBookingStatusSchema = z.object({
  businessId: z.string().min(1),
  bookingId: z.string().min(1),
  status: z.enum(["pending", "confirmed", "cancelled"]),
});
