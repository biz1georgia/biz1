"use client";

import {
  CalendarIcon,
  CarFrontIcon,
  ClockIcon,
  CompassIcon,
  MapPinIcon,
  UsersIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { RichBookingRecord } from "../queries";

interface CustomerBookingsListProps {
  bookings: RichBookingRecord[];
}

export function CustomerBookingsList({ bookings }: CustomerBookingsListProps) {
  const t = useTranslations("TourSite");
  const tBook = useTranslations("Booking");
  const tDash = useTranslations("BusinessDashboard");

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <CalendarIcon className="size-4 text-muted-foreground" />
          {tDash("myBookingsTitle")}
        </CardTitle>
        <CardDescription>{tDash("myBookingsDescription")}</CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col gap-3">
        {bookings.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            {tDash("myBookingsEmpty")}
          </p>
        ) : (
          bookings.map((b) => (
            <div
              key={b.id}
              className="flex flex-col gap-2 rounded-lg border border-border p-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-foreground">
                    {b.tourName || b.vehicleName || b.zone}
                  </span>
                  {b.bookingType !== "standard" && (
                    <Badge variant="outline" className="gap-1 text-[11px]">
                      {b.bookingType === "tour_package" ? (
                        <CompassIcon className="size-3" />
                      ) : (
                        <CarFrontIcon className="size-3" />
                      )}
                      {t(`manager.filterTypes.${b.bookingType}`, {
                        defaultValue: b.bookingType,
                      })}
                    </Badge>
                  )}
                </div>

                <Badge
                  variant={
                    b.status === "confirmed"
                      ? "default"
                      : b.status === "cancelled"
                        ? "destructive"
                        : "secondary"
                  }
                  className="text-xs"
                >
                  {tBook(`status.${b.status}`)}
                </Badge>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1 font-mono text-foreground">
                  <CalendarIcon className="size-3" />
                  {b.bookingDate === b.endDate
                    ? b.bookingDate
                    : `${b.bookingDate} → ${b.endDate}`}
                </span>
                <span className="inline-flex items-center gap-1 font-mono">
                  <ClockIcon className="size-3" />
                  {b.endTime && b.endTime !== b.bookingTime
                    ? `${b.bookingTime} → ${b.endTime}`
                    : b.bookingTime}
                </span>
                <span className="inline-flex items-center gap-1">
                  <UsersIcon className="size-3" />
                  {b.guestsCount}
                </span>
                {b.vehicleName && (
                  <span className="inline-flex items-center gap-1">
                    <CarFrontIcon className="size-3" />
                    {b.vehicleName}
                  </span>
                )}
              </div>

              {b.pickupLocation && (
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <MapPinIcon className="size-3.5 shrink-0 text-primary" />
                  <span>
                    {tDash("pickupLabel")}: {b.pickupLocation}
                  </span>
                </p>
              )}

              {b.routeDetails && (
                <p className="text-xs text-muted-foreground">
                  {tDash("routeLabel")}: {b.routeDetails}
                </p>
              )}

              {b.notes && (
                <p className="text-xs italic text-muted-foreground">
                  {b.notes}
                </p>
              )}
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
