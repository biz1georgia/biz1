"use client";

import { useMemo, useState, useTransition } from "react";
import {
  CalendarOffIcon,
  CarFrontIcon,
  CheckIcon,
  ChevronDownIcon,
  CompassIcon,
  DownloadIcon,
  MapPinIcon,
  XIcon,
} from "lucide-react";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useRouter } from "@/i18n/navigation";
import { updateBookingStatusAction } from "@/modules/booking/actions";
import { createManualVehicleBlockAction } from "../actions";
import type { RichBookingRecord } from "../queries";
import type { TourVehicle } from "../schemas";

interface TourBookingsManagerProps {
  businessId: string;
  vehicles: TourVehicle[];
  initialBookings: RichBookingRecord[];
  canManage?: boolean;
}

export function TourBookingsManager({
  businessId,
  vehicles,
  initialBookings,
  canManage = true,
}: TourBookingsManagerProps) {
  const t = useTranslations("TourSite");
  const tBook = useTranslations("Booking");
  const router = useRouter();
  const [bookings, setBookings] =
    useState<RichBookingRecord[]>(initialBookings);
  const [filterType, setFilterType] = useState<string>("all");
  const [blockOpen, setBlockOpen] = useState(false);
  const [blockVehicleId, setBlockVehicleId] = useState(vehicles[0]?.id ?? "");
  const [blockStart, setBlockStart] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [blockEnd, setBlockEnd] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [blockStartTime, setBlockStartTime] = useState("00:00");
  const [blockEndTime, setBlockEndTime] = useState("23:59");
  const [blockLabel, setBlockLabel] = useState("");
  const [blockPhone, setBlockPhone] = useState("");
  const [blockNotes, setBlockNotes] = useState("");
  const [isPending, startTransition] = useTransition();

  const activeScheduleByVehicle = useMemo(() => {
    const map = new Map<string, RichBookingRecord[]>();
    for (const b of bookings) {
      if (!b.vehicleId || b.status === "cancelled") continue;
      const list = map.get(b.vehicleId) ?? [];
      list.push(b);
      map.set(b.vehicleId, list);
    }
    return map;
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    if (filterType === "all") return bookings;
    return bookings.filter((b) => b.bookingType === filterType);
  }, [bookings, filterType]);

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
        toast.error(tBook("statusUpdateError"));
        return;
      }
      setBookings((prev) =>
        prev.map((item) =>
          item.id === bookingId ? { ...item, status } : item
        )
      );
      toast.success(tBook("statusUpdated"));
      router.refresh();
    });
  };

  const handleCreateManualBlock = (event: React.FormEvent) => {
    event.preventDefault();
    const veh = vehicles.find((v) => v.id === blockVehicleId) ?? vehicles[0];
    if (!veh) return;

    startTransition(async () => {
      const resolvedEnd = blockEnd < blockStart ? blockStart : blockEnd;
      const guestNameValue =
        blockLabel.trim() || t("manager.offlineBookingDefault");
      const vehicleDisplay = `${veh.name} (${veh.driverName})`;

      const res = await createManualVehicleBlockAction({
        businessId,
        vehicleId: veh.id,
        vehicleName: vehicleDisplay,
        bookingDate: blockStart,
        endDate: resolvedEnd,
        bookingTime: blockStartTime,
        endTime: blockEndTime,
        guestName: guestNameValue,
        guestPhone: blockPhone.trim(),
        notes: blockNotes.trim(),
      });

      if (!res.ok) {
        toast.error(
          t(`booking.errors.${res.error}`, {
            defaultValue: t("booking.errors.validation_failed"),
          })
        );
        return;
      }

      setBookings((prev) => [
        {
          id: res.data.id,
          businessId,
          userId: null,
          bookingType: "manual_block",
          guestName: guestNameValue,
          guestPhone: blockPhone.trim(),
          bookingDate: blockStart,
          endDate: resolvedEnd,
          bookingTime: blockStartTime,
          endTime: blockEndTime,
          guestsCount: "—",
          zone: vehicleDisplay,
          vehicleId: veh.id,
          vehicleName: vehicleDisplay,
          tourId: null,
          tourName: null,
          pickupLocation: "",
          routeDetails: "",
          notes: blockNotes.trim(),
          status: "confirmed",
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      setBlockOpen(false);
      setBlockLabel("");
      setBlockPhone("");
      setBlockNotes("");
      toast.success(t("manager.manualBlockCreated"));
      router.refresh();
    });
  };

  const handleExportCsv = () => {
    const header = [
      "Type",
      "Status",
      "Start Date",
      "Start Time",
      "End Date",
      "End Time",
      "Vehicle",
      "Tour",
      "Pickup",
      "Route",
      "Passengers",
      "Guest",
      "Phone",
      "Notes",
    ];
    const rows = bookings.map((b) => [
      b.bookingType,
      b.status,
      b.bookingDate,
      b.bookingTime,
      b.endDate,
      b.endTime,
      b.vehicleName ?? "",
      b.tourName ?? "",
      b.pickupLocation,
      b.routeDetails,
      b.guestsCount,
      b.guestName,
      b.guestPhone,
      b.notes,
    ]);
    const csv = [header, ...rows]
      .map((line) =>
        line.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");
    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tour-bookings-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const selectedBlockVehicle =
    vehicles.find((v) => v.id === blockVehicleId) ?? vehicles[0];

  return (
    <div className="flex flex-col gap-6">
      {/* 1. Fleet Availability & Schedule Overview */}
      {vehicles.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <CarFrontIcon className="size-4 text-muted-foreground" />
                  {t("manager.fleetScheduleTitle")}
                </CardTitle>
                <CardDescription className="text-xs">
                  {t("manager.fleetScheduleDescription")}
                </CardDescription>
              </div>

              {canManage && (
                <Dialog open={blockOpen} onOpenChange={setBlockOpen}>
                  <DialogTrigger
                    render={
                      <Button size="sm" variant="outline" className="gap-1.5">
                        <CalendarOffIcon className="size-3.5" />
                        <span>{t("manager.manualBlockButton")}</span>
                      </Button>
                    }
                  />
                  <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                      <DialogTitle>
                        {t("manager.manualBlockTitle")}
                      </DialogTitle>
                      <DialogDescription>
                        {t("manager.manualBlockDescription")}
                      </DialogDescription>
                    </DialogHeader>
                    <form
                      onSubmit={handleCreateManualBlock}
                      className="flex flex-col gap-3 py-1"
                    >
                      <div className="flex flex-col gap-1.5">
                        <Label>{t("booking.selectVehicleLabel")}</Label>
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            render={
                              <Button
                                type="button"
                                variant="outline"
                                className="w-full justify-between"
                              />
                            }
                          >
                            <span className="truncate">
                              {selectedBlockVehicle?.name}
                            </span>
                            <ChevronDownIcon className="size-4 text-muted-foreground" />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="start">
                            {vehicles.map((v) => (
                              <DropdownMenuItem
                                key={v.id}
                                onClick={() => setBlockVehicleId(v.id)}
                              >
                                {v.name} ({v.driverName})
                              </DropdownMenuItem>
                            ))}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="flex flex-col gap-1.5">
                          <Label>{t("booking.startDateLabel")}</Label>
                          <Input
                            type="date"
                            value={blockStart}
                            onChange={(e) => {
                              setBlockStart(e.target.value);
                              if (blockEnd < e.target.value) {
                                setBlockEnd(e.target.value);
                              }
                            }}
                            required
                          />
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <Label>{t("booking.endDateLabel")}</Label>
                          <Input
                            type="date"
                            value={blockEnd}
                            min={blockStart}
                            onChange={(e) => setBlockEnd(e.target.value)}
                            required
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="flex flex-col gap-1.5">
                          <Label>{t("booking.pickupTimeLabel")}</Label>
                          <Input
                            type="time"
                            value={blockStartTime}
                            onChange={(e) => setBlockStartTime(e.target.value)}
                            required
                          />
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <Label>{t("booking.endTimeLabel")}</Label>
                          <Input
                            type="time"
                            value={blockEndTime}
                            onChange={(e) => setBlockEndTime(e.target.value)}
                            required
                          />
                        </div>
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <Label>{t("manager.manualBlockGuestLabel")}</Label>
                        <Input
                          value={blockLabel}
                          onChange={(e) => setBlockLabel(e.target.value)}
                          placeholder={t("manager.offlineBookingDefault")}
                          required
                        />
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <Label>{t("booking.guestPhoneLabel")}</Label>
                        <Input
                          value={blockPhone}
                          onChange={(e) => setBlockPhone(e.target.value)}
                          placeholder="+995 ..."
                        />
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <Label>{t("booking.notesLabel")}</Label>
                        <Input
                          value={blockNotes}
                          onChange={(e) => setBlockNotes(e.target.value)}
                        />
                      </div>

                      <DialogFooter>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setBlockOpen(false)}
                        >
                          {t("close")}
                        </Button>
                        <Button type="submit" disabled={isPending}>
                          {t("manager.manualBlockConfirm")}
                        </Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              )}
            </div>
          </CardHeader>

          <CardContent className="grid gap-3 md:grid-cols-3">
            {vehicles.map((vehicle) => {
              const occupied = activeScheduleByVehicle.get(vehicle.id) ?? [];
              return (
                <div
                  key={vehicle.id}
                  className="flex flex-col gap-2 rounded-lg border border-border p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        {vehicle.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {vehicle.driverName} ·{" "}
                        {t("seatsCount", { count: vehicle.seats })}
                      </p>
                    </div>
                    <Badge
                      variant={occupied.length === 0 ? "secondary" : "default"}
                      className="text-[10px]"
                    >
                      {occupied.length === 0
                        ? t("booking.availableBadge")
                        : t("manager.bookedSlotsCount", {
                            count: occupied.length,
                          })}
                    </Badge>
                  </div>

                  {occupied.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {occupied.slice(0, 4).map((slot) => (
                        <Badge
                          key={slot.id}
                          variant={
                            slot.status === "confirmed" ? "default" : "outline"
                          }
                          className="font-mono text-[10px]"
                        >
                          {slot.bookingDate === slot.endDate
                            ? `${slot.bookingDate} ${slot.bookingTime}–${slot.endTime}`
                            : `${slot.bookingDate}–${slot.endDate}`}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* 2. Incoming Bookings List */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base">
                {tBook("dashboardTitle")} ({bookings.length})
              </CardTitle>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(["all", "tour_package", "vehicle_only", "manual_block"] as const).map(
                (typeKey) => (
                  <Button
                    key={typeKey}
                    type="button"
                    size="xs"
                    variant={filterType === typeKey ? "default" : "outline"}
                    onClick={() => setFilterType(typeKey)}
                  >
                    {t(`manager.filterTypes.${typeKey}`)}
                  </Button>
                )
              )}
              {bookings.length > 0 && (
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={handleExportCsv}
                  className="gap-1"
                >
                  <DownloadIcon className="size-3.5" />
                  <span>{tBook("exportCsv")}</span>
                </Button>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="flex flex-col gap-3">
          {filteredBookings.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              {tBook("dashboardEmpty")}
            </p>
          ) : (
            filteredBookings.map((b) => (
              <div
                key={b.id}
                className="flex flex-wrap items-start justify-between gap-4 rounded-lg border border-border p-3.5"
              >
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-foreground">
                      {b.guestName}
                    </span>
                    {b.guestPhone && (
                      <span className="font-mono text-xs text-muted-foreground">
                        {b.guestPhone}
                      </span>
                    )}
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
                    <Badge
                      variant={
                        b.status === "confirmed"
                          ? "default"
                          : b.status === "cancelled"
                            ? "destructive"
                            : "secondary"
                      }
                      className="text-[11px]"
                    >
                      {tBook(`status.${b.status}`)}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span className="font-mono font-medium text-foreground">
                      {b.bookingDate === b.endDate
                        ? `${b.bookingDate} · ${b.bookingTime} → ${b.endTime}`
                        : `${b.bookingDate} ${b.bookingTime} → ${b.endDate} ${b.endTime}`}
                    </span>
                    {b.vehicleName && <span>{b.vehicleName}</span>}
                    {b.tourName && (
                      <span className="font-medium text-foreground">
                        {b.tourName}
                      </span>
                    )}
                    <span>
                      {t("seatsCount", { count: b.guestsCount })}
                    </span>
                  </div>

                  {b.pickupLocation && (
                    <p className="flex items-center gap-1 text-xs text-muted-foreground">
                      <MapPinIcon className="size-3 shrink-0" />
                      <span>{b.pickupLocation}</span>
                    </p>
                  )}
                  {b.routeDetails && (
                    <p className="text-xs text-muted-foreground">
                      {b.routeDetails}
                    </p>
                  )}
                  {b.notes && (
                    <p className="text-xs italic text-muted-foreground">
                      {b.notes}
                    </p>
                  )}
                </div>

                {canManage && b.status !== "cancelled" && (
                  <div className="flex items-center gap-1.5">
                    {b.status === "pending" && (
                      <Button
                        type="button"
                        size="xs"
                        disabled={isPending}
                        onClick={() => handleStatusChange(b.id, "confirmed")}
                        className="gap-1"
                      >
                        <CheckIcon className="size-3.5" />
                        <span>{tBook("confirmButton")}</span>
                      </Button>
                    )}
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      disabled={isPending}
                      onClick={() => handleStatusChange(b.id, "cancelled")}
                      className="gap-1 text-destructive"
                    >
                      <XIcon className="size-3.5" />
                      <span>{tBook("cancelButton")}</span>
                    </Button>
                  </div>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
