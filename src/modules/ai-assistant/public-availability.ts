import "server-only";

import { listOccupiedVehicleSlots } from "@/modules/tours/queries";
import type { TourSiteContent } from "@/modules/tours/schemas";

export interface PublicBusyWindow {
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  status: "pending" | "confirmed";
}

export interface PublicVehicleAvailability {
  vehicleId: string;
  vehicleName: string;
  category: string;
  driverName: string;
  seats: number;
  pricePerDay: number;
  busySlots: PublicBusyWindow[];
}

/**
 * Privacy-safe public availability snapshot (zero customer PII).
 * Reusable by both the Demo Context server assistant and future LLM API tools.
 */
export interface PublicBusinessAvailabilitySnapshot {
  businessId: string;
  bookingEnabled: boolean;
  generatedAt: string;
  vehicles: PublicVehicleAvailability[];
}

export async function buildPublicTourAvailabilitySnapshot(params: {
  businessId: string;
  content: TourSiteContent;
  bookingEnabled: boolean;
  isDraftPreview?: boolean;
}): Promise<PublicBusinessAvailabilitySnapshot> {
  const activeVehicles = params.content.vehicles.filter((v) => v.active);

  if (!params.bookingEnabled || params.isDraftPreview) {
    return {
      businessId: params.businessId,
      bookingEnabled: params.bookingEnabled,
      generatedAt: new Date().toISOString(),
      vehicles: activeVehicles.map((v) => ({
        vehicleId: v.id,
        vehicleName: v.name,
        category: v.category,
        driverName: v.driverName,
        seats: v.seats,
        pricePerDay: v.pricePerDay,
        busySlots: [],
      })),
    };
  }

  const occupied = await listOccupiedVehicleSlots(params.businessId);
  const byVehicle = new Map<string, PublicBusyWindow[]>();

  for (const slot of occupied) {
    const list = byVehicle.get(slot.vehicleId) ?? [];
    list.push({
      startDate: slot.startDate,
      startTime: slot.startTime,
      endDate: slot.endDate,
      endTime: slot.endTime,
      status: slot.status,
    });
    byVehicle.set(slot.vehicleId, list);
  }

  return {
    businessId: params.businessId,
    bookingEnabled: true,
    generatedAt: new Date().toISOString(),
    vehicles: activeVehicles.map((v) => ({
      vehicleId: v.id,
      vehicleName: v.name,
      category: v.category,
      driverName: v.driverName,
      seats: v.seats,
      pricePerDay: v.pricePerDay,
      busySlots: byVehicle.get(v.id) ?? [],
    })),
  };
}
