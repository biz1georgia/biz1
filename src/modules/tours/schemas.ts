import { z } from "zod";

export const tourMediaImageSchema = z.object({
  url: z.string().trim().min(1).max(2048),
  avifUrl: z.string().trim().max(2048).optional(),
});

export type TourMediaImage = z.infer<typeof tourMediaImageSchema>;

export const localizedStringSchema = z.object({
  ka: z.string().trim().max(2000),
  en: z.string().trim().max(2000),
  ru: z.string().trim().max(2000),
});

export const VEHICLE_CATEGORIES = [
  "sedan",
  "minivan",
  "suv_4x4",
  "minibus",
] as const;

export type VehicleCategory = (typeof VEHICLE_CATEGORIES)[number];

export const TOUR_CATEGORIES = [
  "day_trip",
  "multi_day",
  "wine_gastro",
  "mountain_4x4",
  "airport_transfer",
] as const;

export type TourCategory = (typeof TOUR_CATEGORIES)[number];

export const VEHICLE_AMENITIES = [
  "ac",
  "wifi",
  "water",
  "child_seat",
  "usb_charging",
  "microphone",
] as const;

export const tourVehicleSchema = z.object({
  id: z.string().trim().min(1).max(64),
  name: z.string().trim().min(1).max(120),
  category: z.enum(VEHICLE_CATEGORIES),
  driverName: z.string().trim().min(1).max(80),
  driverLanguages: z.array(z.string().trim().min(1).max(32)).max(8),
  seats: z.number().int().min(1).max(60),
  luggage: z.number().int().min(0).max(60),
  pricePerDay: z.number().min(0).max(100000),
  pricePerTransfer: z.number().min(0).max(100000),
  amenities: z.array(z.string().trim().min(1).max(40)).max(12),
  images: z.array(tourMediaImageSchema).max(10),
  active: z.boolean(),
});

export type TourVehicle = z.infer<typeof tourVehicleSchema>;

export const tourPackageSchema = z.object({
  id: z.string().trim().min(1).max(64),
  category: z.enum(TOUR_CATEGORIES),
  durationDays: z.number().int().min(1).max(30),
  durationHours: z.number().int().min(1).max(24).optional(),
  pricePerVehicle: z.number().min(0).max(100000),
  routeStops: z.array(z.string().trim().min(1).max(80)).max(15),
  title: localizedStringSchema,
  summary: localizedStringSchema,
  description: localizedStringSchema,
  included: localizedStringSchema,
  excluded: localizedStringSchema,
  compatibleVehicleIds: z.array(z.string().trim().min(1).max(64)).max(30),
  images: z.array(tourMediaImageSchema).max(10),
  active: z.boolean(),
});

export type TourPackage = z.infer<typeof tourPackageSchema>;

export const tourLanguageCopySchema = z.object({
  brandShort: z.string().trim().min(1).max(32),
  heroBadge: z.string().trim().max(60),
  title: z.string().trim().min(1).max(90),
  subtitle: z.string().trim().max(260),
  driverBio: z.string().trim().max(600),
  hours: z.string().trim().max(80),
  address: z.string().trim().max(160),
  trustPoints: z.array(z.string().trim().min(1).max(80)).max(6),
});

export type TourLanguageCopy = z.infer<typeof tourLanguageCopySchema>;

export const tourSiteContentSchema = z.object({
  schemaVersion: z.literal(2),
  kind: z.literal("private-tours"),
  shared: z.object({
    phones: z.array(z.string().trim().min(1).max(40)).min(1).max(4),
    whatsapp: z.string().trim().max(40),
    email: z.string().trim().max(120),
    currency: z.string().trim().min(1).max(8),
    heroImage: tourMediaImageSchema,
    coordinates: z.object({
      lat: z.number().min(-90).max(90),
      lng: z.number().min(-180).max(180),
    }),
  }),
  languages: z.object({
    ka: tourLanguageCopySchema,
    en: tourLanguageCopySchema,
    ru: tourLanguageCopySchema,
  }),
  vehicles: z.array(tourVehicleSchema).max(30),
  tours: z.array(tourPackageSchema).max(40),
});

export type TourSiteContent = z.infer<typeof tourSiteContentSchema>;

export function isTourSiteContent(value: unknown): value is TourSiteContent {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as { kind?: unknown }).kind === "private-tours"
  );
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_HHMM_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export const createTourBookingSchema = z.object({
  businessId: z.string().trim().min(1),
  bookingType: z.enum(["vehicle_only", "tour_package"]),
  vehicleId: z.string().trim().min(1),
  tourId: z.string().trim().optional(),
  guestName: z.string().trim().min(2).max(100),
  guestPhone: z.string().trim().min(5).max(40),
  bookingDate: z.string().regex(ISO_DATE_RE),
  endDate: z.string().regex(ISO_DATE_RE),
  bookingTime: z.string().regex(TIME_HHMM_RE),
  endTime: z.string().regex(TIME_HHMM_RE),
  passengersCount: z.number().int().min(1).max(60),
  pickupLocation: z.string().trim().min(2).max(200),
  routeDetails: z.string().trim().max(500).default(""),
  notes: z.string().trim().max(500).default(""),
  isDraftPreview: z.boolean().optional(),
});

export type CreateTourBookingInput = z.infer<typeof createTourBookingSchema>;

export const createManualVehicleBlockSchema = z.object({
  businessId: z.string().trim().min(1),
  vehicleId: z.string().trim().min(1),
  vehicleName: z.string().trim().min(1).max(120),
  bookingDate: z.string().regex(ISO_DATE_RE),
  endDate: z.string().regex(ISO_DATE_RE),
  bookingTime: z.string().regex(TIME_HHMM_RE).default("00:00"),
  endTime: z.string().regex(TIME_HHMM_RE).default("23:59"),
  guestName: z.string().trim().min(1).max(100),
  guestPhone: z.string().trim().max(40).default(""),
  notes: z.string().trim().max(400).default(""),
});

export function addDaysIso(isoDate: string, daysToAdd: number): string {
  const parts = isoDate.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  dt.setUTCDate(dt.getUTCDate() + Math.max(0, daysToAdd));
  return dt.toISOString().slice(0, 10);
}

export function addHoursToTime(hhmm: string, hoursToAdd: number): string {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number.parseInt(hStr ?? "9", 10);
  const m = Number.parseInt(mStr ?? "0", 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return "18:00";
  const totalMinutes = Math.min(23 * 60 + 59, h * 60 + m + Math.round(hoursToAdd * 60));
  const outH = String(Math.floor(totalMinutes / 60)).padStart(2, "0");
  const outM = String(totalMinutes % 60).padStart(2, "0");
  return `${outH}:${outM}`;
}

export function toSlotTimestamp(isoDate: string, hhmm: string): string {
  return `${isoDate}T${hhmm}`;
}

export function timestampRangesOverlap(
  startDateA: string,
  startTimeA: string,
  endDateA: string,
  endTimeA: string,
  startDateB: string,
  startTimeB: string,
  endDateB: string,
  endTimeB: string
): boolean {
  const startA = toSlotTimestamp(startDateA, startTimeA);
  const endA = toSlotTimestamp(endDateA, endTimeA);
  const startB = toSlotTimestamp(startDateB, startTimeB);
  const endB = toSlotTimestamp(endDateB, endTimeB);
  return startA < endB && endA > startB;
}
