"use client";

import { useMemo, useState, useTransition } from "react";
import {
  CalendarIcon,
  CarFrontIcon,
  CheckCircle2Icon,
  CompassIcon,
  MapPinIcon,
  UsersIcon,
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Link, useRouter } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { BookingAuthDialog } from "@/modules/booking/components/BookingAuthDialog";
import { createTourBookingAction } from "../actions";
import type { OccupiedVehicleSlot } from "../queries";
import {
  addDaysIso,
  addHoursToTime,
  timestampRangesOverlap,
  toSlotTimestamp,
  type TourPackage,
  type TourSiteContent,
} from "../schemas";

interface TourBookingSectionProps {
  businessId: string;
  content: TourSiteContent;
  locale: AppLocale;
  occupiedSlots: OccupiedVehicleSlot[];
  isDraftPreview?: boolean;
  defaultGuestName?: string;
  isSignedIn?: boolean;
  requireAuth?: boolean;
  bookingMode: "vehicle_only" | "tour_package";
  onBookingModeChange: (mode: "vehicle_only" | "tour_package") => void;
  selectedVehicleId: string;
  onSelectVehicleId: (id: string) => void;
  selectedTourId: string;
  onSelectTourId: (id: string) => void;
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function countDaysInclusive(startIso: string, endIso: string): number {
  const s = Date.parse(`${startIso}T00:00:00Z`);
  const e = Date.parse(`${endIso}T00:00:00Z`);
  if (Number.isNaN(s) || Number.isNaN(e) || e < s) return 1;
  return Math.floor((e - s) / 86_400_000) + 1;
}

function computeTourDefaultEnd(
  startIso: string,
  startTime: string,
  tour: TourPackage | null
): { endDate: string; endTime: string } {
  if (!tour) {
    return { endDate: startIso, endTime: "18:00" };
  }
  const endDate = addDaysIso(startIso, Math.max(0, tour.durationDays - 1));
  const endTime =
    tour.durationDays <= 1
      ? addHoursToTime(startTime, tour.durationHours ?? 8)
      : "18:00";
  return { endDate, endTime };
}

function formatConflictRange(slot: OccupiedVehicleSlot): string {
  if (slot.startDate === slot.endDate) {
    return `${slot.startDate} ${slot.startTime}–${slot.endTime}`;
  }
  return `${slot.startDate}–${slot.endDate}`;
}

export function TourBookingSection({
  businessId,
  content,
  locale,
  occupiedSlots,
  isDraftPreview = false,
  defaultGuestName = "",
  isSignedIn = false,
  requireAuth = false,
  bookingMode,
  onBookingModeChange,
  selectedVehicleId,
  onSelectVehicleId,
  selectedTourId,
  onSelectTourId,
}: TourBookingSectionProps) {
  const t = useTranslations("TourSite");
  const router = useRouter();
  const [slots, setSlots] = useState<OccupiedVehicleSlot[]>(occupiedSlots);
  const [authenticated, setAuthenticated] = useState(isSignedIn);
  const [authDialogOpen, setAuthDialogOpen] = useState(false);

  const activeVehicles = useMemo(
    () => content.vehicles.filter((v) => v.active),
    [content.vehicles]
  );
  const activeTours = useMemo(
    () => content.tours.filter((tour) => tour.active),
    [content.tours]
  );

  const activeTour =
    activeTours.find((tour) => tour.id === selectedTourId) ??
    activeTours[0] ??
    null;

  const initialStartDate = addDaysIso(getTodayIso(), 1);
  const initialStartTime = "09:00";
  const initialTourEnd = computeTourDefaultEnd(
    initialStartDate,
    initialStartTime,
    bookingMode === "tour_package" ? activeTour : null
  );

  const [bookingDate, setBookingDate] = useState(initialStartDate);
  const [endDate, setEndDate] = useState(initialTourEnd.endDate);
  const [bookingTime, setBookingTime] = useState(initialStartTime);
  const [endTime, setEndTime] = useState(initialTourEnd.endTime);
  const [passengers, setPassengers] = useState("4");
  const [pickupLocation, setPickupLocation] = useState("");
  const [routeDetails, setRouteDetails] = useState("");
  const [guestName, setGuestName] = useState(defaultGuestName);
  const [guestPhone, setGuestPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [submittedInfo, setSubmittedInfo] = useState<{
    isDemo: boolean;
    startDate: string;
    startTime: string;
    endDate: string;
    endTime: string;
    vehicleName: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();
  const [prevTourKey, setPrevTourKey] = useState(
    `${bookingMode}:${selectedTourId}`
  );
  const currentTourKey = `${bookingMode}:${selectedTourId}`;
  if (currentTourKey !== prevTourKey) {
    setPrevTourKey(currentTourKey);
    if (bookingMode === "tour_package" && activeTour) {
      const next = computeTourDefaultEnd(bookingDate, bookingTime, activeTour);
      setEndDate(next.endDate);
      setEndTime(next.endTime);
    }
  }

  const applyTourDefaults = (
    tourId: string,
    startIso = bookingDate,
    startHhmm = bookingTime
  ) => {
    const matched =
      activeTours.find((item) => item.id === tourId) ?? activeTours[0] ?? null;
    const next = computeTourDefaultEnd(startIso, startHhmm, matched);
    setEndDate(next.endDate);
    setEndTime(next.endTime);
  };

  const handleTourSelect = (tourId: string) => {
    onSelectTourId(tourId);
    applyTourDefaults(tourId);
  };

  const handleModeChange = (nextMode: "vehicle_only" | "tour_package") => {
    setSubmittedInfo(null);
    onBookingModeChange(nextMode);
    if (nextMode === "tour_package" && activeTour) {
      applyTourDefaults(activeTour.id);
    }
  };

  const handleStartDateChange = (nextStart: string) => {
    setBookingDate(nextStart);
    if (bookingMode === "tour_package" && activeTour) {
      const next = computeTourDefaultEnd(nextStart, bookingTime, activeTour);
      setEndDate(next.endDate);
    } else if (endDate < nextStart) {
      setEndDate(nextStart);
    }
  };

  const handleStartTimeChange = (nextTime: string) => {
    setBookingTime(nextTime);
    if (bookingMode === "tour_package" && activeTour && bookingDate === endDate) {
      setEndTime(addHoursToTime(nextTime, activeTour.durationHours ?? 8));
    } else if (bookingDate === endDate && endTime <= nextTime) {
      setEndTime(addHoursToTime(nextTime, 2));
    }
  };

  const effectiveEndDate = endDate < bookingDate ? bookingDate : endDate;
  const passengersCount = Math.max(
    1,
    Number.parseInt(passengers || "1", 10) || 1
  );

  const vehicleStates = useMemo(() => {
    return activeVehicles.map((vehicle) => {
      const conflict = slots.find(
        (slot) =>
          slot.vehicleId === vehicle.id &&
          timestampRangesOverlap(
            bookingDate,
            bookingTime,
            effectiveEndDate,
            endTime,
            slot.startDate,
            slot.startTime,
            slot.endDate,
            slot.endTime
          )
      );
      const compatibleWithTour =
        bookingMode !== "tour_package" ||
        !activeTour ||
        activeTour.compatibleVehicleIds.length === 0 ||
        activeTour.compatibleVehicleIds.includes(vehicle.id);
      const fitsPassengers = passengersCount <= vehicle.seats;
      const selectable = !conflict && compatibleWithTour && fitsPassengers;

      return {
        vehicle,
        conflict: conflict ?? null,
        compatibleWithTour,
        fitsPassengers,
        selectable,
      };
    });
  }, [
    activeVehicles,
    slots,
    bookingDate,
    bookingTime,
    effectiveEndDate,
    endTime,
    bookingMode,
    activeTour,
    passengersCount,
  ]);

  const effectiveSelectedVehicle =
    vehicleStates.find(
      (item) => item.vehicle.id === selectedVehicleId && item.selectable
    ) ??
    vehicleStates.find((item) => item.selectable) ??
    null;

  const tripDays = countDaysInclusive(bookingDate, effectiveEndDate);
  const estimatedPrice = useMemo(() => {
    if (bookingMode === "tour_package" && activeTour) {
      const extraDays = Math.max(0, tripDays - activeTour.durationDays);
      const extraCost = effectiveSelectedVehicle
        ? extraDays * effectiveSelectedVehicle.vehicle.pricePerDay
        : 0;
      return activeTour.pricePerVehicle + extraCost;
    }
    if (!effectiveSelectedVehicle) return 0;
    return tripDays * effectiveSelectedVehicle.vehicle.pricePerDay;
  }, [bookingMode, activeTour, effectiveSelectedVehicle, tripDays]);

  const executeBookingSubmission = () => {
    if (!effectiveSelectedVehicle) {
      toast.error(t("booking.noVehicleAvailable"));
      return;
    }
    if (bookingMode === "tour_package" && !activeTour) {
      toast.error(t("booking.selectTourFirst"));
      return;
    }

    const startTs = toSlotTimestamp(bookingDate, bookingTime);
    const endTs = toSlotTimestamp(effectiveEndDate, endTime);
    if (startTs >= endTs) {
      toast.error(t("booking.errors.invalid_date_range"));
      return;
    }

    const vehicleSnapshot = effectiveSelectedVehicle.vehicle;

    startTransition(async () => {
      const result = await createTourBookingAction({
        businessId,
        bookingType: bookingMode,
        vehicleId: vehicleSnapshot.id,
        tourId: bookingMode === "tour_package" ? activeTour?.id : undefined,
        guestName: guestName.trim(),
        guestPhone: guestPhone.trim(),
        bookingDate,
        endDate: effectiveEndDate,
        bookingTime,
        endTime,
        passengersCount,
        pickupLocation: pickupLocation.trim(),
        routeDetails: routeDetails.trim(),
        notes: notes.trim(),
        isDraftPreview,
      });

      if (!result.ok) {
        if (result.error === "auth_required") {
          setAuthenticated(false);
          setAuthDialogOpen(true);
          return;
        }
        toast.error(
          t(`booking.errors.${result.error}`, {
            defaultValue: t("booking.errors.validation_failed"),
          })
        );
        return;
      }

      if (!result.data.isDemo) {
        setSlots((prev) => [
          ...prev,
          {
            id: result.data.id,
            vehicleId: vehicleSnapshot.id,
            startDate: bookingDate,
            startTime: bookingTime,
            endDate: result.data.endDate,
            endTime: result.data.endTime,
            status: "pending",
            bookingType: bookingMode,
          },
        ]);
        router.refresh();
      }

      setSubmittedInfo({
        isDemo: result.data.isDemo,
        startDate: bookingDate,
        startTime: bookingTime,
        endDate: result.data.endDate,
        endTime: result.data.endTime,
        vehicleName: vehicleSnapshot.name,
      });
      toast.success(
        result.data.isDemo ? t("booking.demoSuccess") : t("booking.submitSuccess")
      );
    });
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!effectiveSelectedVehicle) {
      toast.error(t("booking.noVehicleAvailable"));
      return;
    }
    if (bookingMode === "tour_package" && !activeTour) {
      toast.error(t("booking.selectTourFirst"));
      return;
    }

    const startTs = toSlotTimestamp(bookingDate, bookingTime);
    const endTs = toSlotTimestamp(effectiveEndDate, endTime);
    if (startTs >= endTs) {
      toast.error(t("booking.errors.invalid_date_range"));
      return;
    }

    if (requireAuth && !isDraftPreview && !authenticated) {
      setAuthDialogOpen(true);
      return;
    }

    executeBookingSubmission();
  };

  return (
    <section
      id="booking"
      className="scroll-mt-16 border-t border-border bg-muted/30 py-14 sm:py-20"
    >
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="mb-8 text-center">
          <Badge variant="outline" className="mb-2 gap-1.5 text-xs">
            <CalendarIcon className="size-3.5" />
            {t("booking.eyebrow")}
          </Badge>
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {t("booking.title")}
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-muted-foreground">
            {t("booking.subtitle")}
          </p>
        </div>

        <Card>
          <CardHeader className="pb-4">
            <Tabs
              value={bookingMode}
              onValueChange={(v) =>
                handleModeChange(v as "vehicle_only" | "tour_package")
              }
            >
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="vehicle_only" className="gap-2">
                  <CarFrontIcon className="size-4" />
                  <span>{t("booking.modeVehicleOnly")}</span>
                </TabsTrigger>
                <TabsTrigger value="tour_package" className="gap-2">
                  <CompassIcon className="size-4" />
                  <span>{t("booking.modeTourPackage")}</span>
                </TabsTrigger>
              </TabsList>
            </Tabs>
            <CardDescription className="pt-2 text-xs">
              {bookingMode === "vehicle_only"
                ? t("booking.modeVehicleOnlyDesc")
                : t("booking.modeTourPackageDesc")}
            </CardDescription>
          </CardHeader>

          <CardContent>
            {submittedInfo ? (
              <div className="flex flex-col items-center gap-3 py-8 text-center">
                <div className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <CheckCircle2Icon className="size-6" />
                </div>
                <CardTitle className="text-lg">
                  {submittedInfo.isDemo
                    ? t("booking.demoSuccess")
                    : t("booking.submitSuccess")}
                </CardTitle>
                <p className="max-w-md text-sm text-muted-foreground">
                  {t("booking.confirmationSummary", {
                    start: `${submittedInfo.startDate} ${submittedInfo.startTime}`,
                    end: `${submittedInfo.endDate} ${submittedInfo.endTime}`,
                    vehicle: submittedInfo.vehicleName,
                  })}
                </p>
                <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                  {authenticated && !submittedInfo.isDemo && (
                    <Button
                      size="sm"
                      nativeButton={false}
                      render={<Link href="/dashboard" />}
                    >
                      {t("booking.viewInDashboard")}
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSubmittedInfo(null)}
                  >
                    {t("booking.bookAnother")}
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-6">
                {/* Tour Selector (when in Guided Tour mode) */}
                {bookingMode === "tour_package" && (
                  <div className="flex flex-col gap-2">
                    <Label>{t("booking.chooseTourLabel")}</Label>
                    <RadioGroup
                      value={activeTour?.id ?? ""}
                      onValueChange={(v) => handleTourSelect(String(v))}
                      className="grid gap-2.5 sm:grid-cols-2"
                    >
                      {activeTours.map((tour) => {
                        const radioId = `book-tour-${tour.id}`;
                        const isSelected = tour.id === activeTour?.id;
                        return (
                          <Label
                            key={tour.id}
                            htmlFor={radioId}
                            className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors ${
                              isSelected
                                ? "border-primary bg-primary/5"
                                : "border-border hover:bg-muted/40"
                            }`}
                          >
                            <RadioGroupItem
                              id={radioId}
                              value={tour.id}
                              className="mt-0.5"
                            />
                            <div className="flex min-w-0 flex-1 flex-col gap-1">
                              <div className="flex items-start justify-between gap-2">
                                <span className="text-sm font-semibold text-foreground">
                                  {tour.title[locale] || tour.title.ka}
                                </span>
                                <Badge
                                  variant="secondary"
                                  className="shrink-0 font-mono text-xs"
                                >
                                  {tour.pricePerVehicle} {content.shared.currency}
                                </Badge>
                              </div>
                              <span className="text-xs font-normal text-muted-foreground">
                                {t("durationDaysBadge", {
                                  days: tour.durationDays,
                                })}{" "}
                                · {tour.routeStops.slice(0, 3).join(" → ")}
                              </span>
                            </div>
                          </Label>
                        );
                      })}
                    </RadioGroup>
                  </div>
                )}

                {/* Dates, Start/End Times & Passengers (all editable with calendar/clock pickers) */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="tour-start-date">
                      {t("booking.startDateLabel")}
                    </Label>
                    <Input
                      id="tour-start-date"
                      type="date"
                      value={bookingDate}
                      min={getTodayIso()}
                      onChange={(e) => handleStartDateChange(e.target.value)}
                      required
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="tour-pickup-time">
                      {t("booking.pickupTimeLabel")}
                    </Label>
                    <Input
                      id="tour-pickup-time"
                      type="time"
                      value={bookingTime}
                      onChange={(e) => handleStartTimeChange(e.target.value)}
                      required
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="tour-end-date">
                      {t("booking.endDateLabel")}
                    </Label>
                    <Input
                      id="tour-end-date"
                      type="date"
                      value={effectiveEndDate}
                      min={bookingDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      required
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="tour-end-time">
                      {t("booking.endTimeLabel")}
                    </Label>
                    <Input
                      id="tour-end-time"
                      type="time"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      required
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="tour-passengers">
                      {t("booking.passengersLabel")}
                    </Label>
                    <Input
                      id="tour-passengers"
                      type="number"
                      min={1}
                      max={60}
                      value={passengers}
                      onChange={(e) => setPassengers(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {/* Real-Time Vehicle + Driver Availability Selector */}
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Label>{t("booking.selectVehicleLabel")}</Label>
                    <span className="font-mono text-xs text-muted-foreground">
                      {bookingDate === effectiveEndDate
                        ? `${bookingDate} · ${bookingTime} → ${endTime}`
                        : `${bookingDate} ${bookingTime} → ${effectiveEndDate} ${endTime} (${tripDays}d)`}
                    </span>
                  </div>

                  <RadioGroup
                    value={effectiveSelectedVehicle?.vehicle.id ?? ""}
                    onValueChange={(v) => onSelectVehicleId(String(v))}
                    className="grid gap-2.5 sm:grid-cols-3"
                  >
                    {vehicleStates.map(
                      ({
                        vehicle,
                        conflict,
                        compatibleWithTour,
                        fitsPassengers,
                        selectable,
                      }) => {
                        const radioId = `book-veh-${vehicle.id}`;
                        const isSelected =
                          effectiveSelectedVehicle?.vehicle.id === vehicle.id;

                        return (
                          <Label
                            key={vehicle.id}
                            htmlFor={radioId}
                            className={`flex flex-col gap-2 rounded-lg border p-3 transition-colors ${
                              !selectable
                                ? "cursor-not-allowed border-border/60 bg-muted/40 opacity-65"
                                : isSelected
                                  ? "cursor-pointer border-primary bg-primary/5"
                                  : "cursor-pointer border-border hover:bg-muted/40"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2">
                                <RadioGroupItem
                                  id={radioId}
                                  value={vehicle.id}
                                  disabled={!selectable}
                                  className="mt-0.5"
                                />
                                <div className="flex flex-col gap-0.5">
                                  <span className="text-sm font-semibold text-foreground">
                                    {vehicle.name}
                                  </span>
                                  <span className="text-xs font-normal text-muted-foreground">
                                    {vehicle.driverName} ·{" "}
                                    {vehicle.driverLanguages.join("/")}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1">
                              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                                <UsersIcon className="size-3" />
                                {t("seatsCount", { count: vehicle.seats })}
                              </span>

                              {conflict ? (
                                <Badge
                                  variant="destructive"
                                  className="text-[10px]"
                                >
                                  {t("booking.busyBadge", {
                                    range: formatConflictRange(conflict),
                                  })}
                                </Badge>
                              ) : !compatibleWithTour ? (
                                <Badge variant="outline" className="text-[10px]">
                                  {t("booking.notCompatibleBadge")}
                                </Badge>
                              ) : !fitsPassengers ? (
                                <Badge variant="outline" className="text-[10px]">
                                  {t("booking.tooFewSeatsBadge", {
                                    seats: vehicle.seats,
                                  })}
                                </Badge>
                              ) : (
                                <Badge variant="default" className="text-[10px]">
                                  {t("booking.availableBadge")}
                                </Badge>
                              )}
                            </div>
                          </Label>
                        );
                      }
                    )}
                  </RadioGroup>
                </div>

                {/* Pickup, Route & Guest Details */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="tour-pickup-location">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPinIcon className="size-3.5 text-muted-foreground" />
                        {t("booking.pickupLocationLabel")}
                      </span>
                    </Label>
                    <Input
                      id="tour-pickup-location"
                      value={pickupLocation}
                      onChange={(e) => setPickupLocation(e.target.value)}
                      placeholder={t("booking.pickupLocationPlaceholder")}
                      required
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="tour-route-details">
                      {bookingMode === "vehicle_only"
                        ? t("booking.customRouteLabel")
                        : t("booking.extraStopsLabel")}
                    </Label>
                    <Input
                      id="tour-route-details"
                      value={routeDetails}
                      onChange={(e) => setRouteDetails(e.target.value)}
                      placeholder={
                        bookingMode === "vehicle_only"
                          ? t("booking.customRoutePlaceholder")
                          : t("booking.extraStopsPlaceholder")
                      }
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="tour-guest-name">
                      {t("booking.guestNameLabel")}
                    </Label>
                    <Input
                      id="tour-guest-name"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      placeholder={t("booking.guestNamePlaceholder")}
                      required
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="tour-guest-phone">
                      {t("booking.guestPhoneLabel")}
                    </Label>
                    <Input
                      id="tour-guest-phone"
                      value={guestPhone}
                      onChange={(e) => setGuestPhone(e.target.value)}
                      placeholder="+995 599 ..."
                      required
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="tour-notes">{t("booking.notesLabel")}</Label>
                  <Textarea
                    id="tour-notes"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={t("booking.notesPlaceholder")}
                  />
                </div>

                {/* Price Summary + Submit */}
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-muted/40 p-4">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-xs text-muted-foreground">
                      {t("booking.estimatedTotalLabel")}
                    </span>
                    <span className="text-xl font-bold text-foreground">
                      {estimatedPrice > 0
                        ? `${estimatedPrice} ${content.shared.currency}`
                        : "—"}
                    </span>
                  </div>

                  <Button
                    type="submit"
                    size="lg"
                    disabled={isPending || !effectiveSelectedVehicle}
                  >
                    {isPending
                      ? t("booking.submitting")
                      : t("booking.submitButton")}
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      </div>

      <BookingAuthDialog
        open={authDialogOpen}
        onOpenChange={setAuthDialogOpen}
        defaultName={guestName}
        onAuthenticated={() => {
          setAuthenticated(true);
          executeBookingSubmission();
        }}
      />
    </section>
  );
}
