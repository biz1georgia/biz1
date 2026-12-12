"use client";

import { useState, useTransition } from "react";
import { CheckIcon, DownloadIcon, XIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { updateBookingStatusAction } from "../actions";
import type { BusinessBookingRecord } from "../queries";

interface TenantBookingsManagerProps {
  businessId: string;
  initialBookings: BusinessBookingRecord[];
  canManage?: boolean;
}

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function TenantBookingsManager({
  businessId,
  initialBookings,
  canManage = true,
}: TenantBookingsManagerProps) {
  const t = useTranslations("Booking");
  const [bookings, setBookings] =
    useState<BusinessBookingRecord[]>(initialBookings);
  const [isPending, startTransition] = useTransition();

  const handleStatusChange = (
    bookingId: string,
    status: "confirmed" | "cancelled"
  ) => {
    startTransition(async () => {
      const result = await updateBookingStatusAction({
        businessId,
        bookingId,
        status,
      });
      if (!result.ok) {
        toast.error(t("statusUpdateError"));
        return;
      }

      setBookings((prev) =>
        prev.map((item) =>
          item.id === bookingId ? { ...item, status: result.data.status } : item
        )
      );
      toast.success(t("statusUpdated"));
    });
  };

  const handleExportCsv = () => {
    const header = [
      "ID",
      "Guest",
      "Phone",
      "Date",
      "Time",
      "Guests",
      "Zone",
      "Notes",
      "Status",
      "Created At",
    ];
    const rows = bookings.map((b) =>
      [
        b.id,
        b.guestName,
        b.guestPhone,
        b.bookingDate,
        b.bookingTime,
        b.guestsCount,
        b.zone,
        b.notes,
        b.status,
        b.createdAt,
      ]
        .map(escapeCsvCell)
        .join(",")
    );
    const csv = `\uFEFF${[header.join(","), ...rows].join("\n")}`;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bookings-${businessId.slice(0, 8)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base">{t("dashboardTitle")}</CardTitle>
            <CardDescription>
              {t("dashboardTotal", { count: bookings.length })}
            </CardDescription>
          </div>
          {bookings.length > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExportCsv}
              className="gap-1.5"
            >
              <DownloadIcon className="size-3.5" />
              <span>{t("exportCsv")}</span>
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent>
        {bookings.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            {t("dashboardEmpty")}
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {bookings.map((b) => (
              <div
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3.5"
              >
                <div className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-foreground">
                      {b.guestName}
                    </span>
                    <span className="font-mono text-xs text-muted-foreground">
                      {b.guestPhone}
                    </span>
                    <Badge
                      variant={
                        b.status === "confirmed"
                          ? "default"
                          : b.status === "cancelled"
                            ? "destructive"
                            : "outline"
                      }
                      className="text-[11px]"
                    >
                      {t(`status.${b.status}`)}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {b.bookingDate} · {b.bookingTime} · {b.guestsCount}{" "}
                    {t("guestsSuffix")} · {b.zone}
                  </p>
                  {b.notes && (
                    <p className="text-xs text-muted-foreground">{b.notes}</p>
                  )}
                </div>

                {canManage && (
                  <div className="flex items-center gap-2">
                    {b.status !== "confirmed" && (
                      <Button
                        type="button"
                        size="xs"
                        variant="outline"
                        disabled={isPending}
                        onClick={() => handleStatusChange(b.id, "confirmed")}
                        className="gap-1"
                      >
                        <CheckIcon className="size-3" />
                        <span>{t("confirmButton")}</span>
                      </Button>
                    )}
                    {b.status !== "cancelled" && (
                      <Button
                        type="button"
                        size="xs"
                        variant="ghost"
                        disabled={isPending}
                        onClick={() => handleStatusChange(b.id, "cancelled")}
                        className="gap-1 text-destructive"
                      >
                        <XIcon className="size-3" />
                        <span>{t("cancelButton")}</span>
                      </Button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
