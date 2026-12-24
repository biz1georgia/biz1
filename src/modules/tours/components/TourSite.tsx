"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  BriefcaseIcon,
  CarFrontIcon,
  CheckIcon,
  ClockIcon,
  CompassIcon,
  ExternalLinkIcon,
  MapPinIcon,
  MessageCircleIcon,
  PhoneIcon,
  ShieldCheckIcon,
  UsersIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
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
} from "@/components/ui/dialog";
import { ResponsivePicture } from "@/components/ui/responsive-picture";
import { Separator } from "@/components/ui/separator";
import type { AppLocale } from "@/i18n/routing";
import type { OccupiedVehicleSlot } from "../queries";
import {
  TOUR_CATEGORIES,
  type TourCategory,
  type TourPackage,
  type TourSiteContent,
} from "../schemas";
import { TourBookingSection } from "./TourBookingSection";

interface TourSiteProps {
  businessId: string;
  content: TourSiteContent;
  locale: AppLocale;
  occupiedSlots: OccupiedVehicleSlot[];
  showBooking?: boolean;
  isDraftPreview?: boolean;
  defaultGuestName?: string;
  isSignedIn?: boolean;
  requireAuth?: boolean;
  floatingSlot?: ReactNode;
}

export function TourSite({
  businessId,
  content,
  locale,
  occupiedSlots,
  showBooking = true,
  isDraftPreview = false,
  defaultGuestName = "",
  isSignedIn = false,
  requireAuth = false,
  floatingSlot,
}: TourSiteProps) {
  const t = useTranslations("TourSite");
  const copy = content.languages[locale] ?? content.languages.ka;

  const activeVehicles = useMemo(
    () => content.vehicles.filter((v) => v.active),
    [content.vehicles]
  );
  const activeTours = useMemo(
    () => content.tours.filter((tour) => tour.active),
    [content.tours]
  );

  const [vehiclePhotoIndex, setVehiclePhotoIndex] = useState<
    Record<string, number>
  >({});
  const [selectedCategory, setSelectedCategory] = useState<
    "all" | TourCategory
  >("all");
  const [inspectTour, setInspectTour] = useState<TourPackage | null>(null);

  const [bookingMode, setBookingMode] = useState<
    "vehicle_only" | "tour_package"
  >("tour_package");
  const [selectedVehicleId, setSelectedVehicleId] = useState(
    activeVehicles[0]?.id ?? ""
  );
  const [selectedTourId, setSelectedTourId] = useState(
    activeTours[0]?.id ?? ""
  );

  const filteredTours = useMemo(
    () =>
      selectedCategory === "all"
        ? activeTours
        : activeTours.filter((tour) => tour.category === selectedCategory),
    [activeTours, selectedCategory]
  );

  const scrollToBooking = (opts: {
    mode: "vehicle_only" | "tour_package";
    vehicleId?: string;
    tourId?: string;
  }) => {
    setBookingMode(opts.mode);
    if (opts.vehicleId) setSelectedVehicleId(opts.vehicleId);
    if (opts.tourId) setSelectedTourId(opts.tourId);
    document.getElementById("booking")?.scrollIntoView({ behavior: "smooth" });
  };

  const { lat, lng } = content.shared.coordinates;
  const osmEmbedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.04}%2C${lat - 0.025}%2C${lng + 0.04}%2C${lat + 0.025}&layer=mapnik&marker=${lat}%2C${lng}`;
  const googleMapsUrl = `https://www.google.com/maps?q=${lat},${lng}`;
  const whatsappClean = content.shared.whatsapp.replace(/[^\d]/g, "");

  return (
    <div id="top" className="flex flex-1 flex-col bg-background text-foreground">
      {isDraftPreview && (
        <div className="border-b border-border bg-muted px-4 py-2 text-center text-xs font-medium text-foreground">
          {t("draftPreviewBanner")}
        </div>
      )}

      {/* 1. Hero Section */}
      <section className="relative overflow-hidden border-b border-border">
        <div className="absolute inset-0">
          <ResponsivePicture
            src={content.shared.heroImage.url}
            avifSrc={content.shared.heroImage.avifUrl}
            alt={copy.title}
            loading="eager"
            className="site-image-frame h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-linear-to-b from-black/70 via-black/60 to-black/80" />
        </div>

        <div className="relative mx-auto flex max-w-6xl flex-col gap-6 px-4 py-16 text-white sm:px-6 sm:py-24">
          {copy.heroBadge && (
            <Badge
              variant="secondary"
              className="w-fit bg-white/15 text-white backdrop-blur-sm"
            >
              {copy.heroBadge}
            </Badge>
          )}
          <h1 className="site-heading max-w-3xl text-3xl font-bold sm:text-5xl">
            {copy.title}
          </h1>
          <p className="max-w-2xl text-base text-white/85 sm:text-lg">
            {copy.subtitle}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button
              type="button"
              size="lg"
              className="gap-2"
              onClick={() => scrollToBooking({ mode: "tour_package" })}
            >
              <CompassIcon className="size-4" />
              <span>{t("heroCtaTours")}</span>
            </Button>
            <Button
              type="button"
              size="lg"
              variant="secondary"
              className="gap-2"
              onClick={() => scrollToBooking({ mode: "vehicle_only" })}
            >
              <CarFrontIcon className="size-4" />
              <span>{t("heroCtaVehicle")}</span>
            </Button>
          </div>

          {copy.trustPoints.length > 0 && (
            <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {copy.trustPoints.map((point, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-xs text-white/90 backdrop-blur-sm"
                >
                  <ShieldCheckIcon className="size-4 shrink-0 text-emerald-300" />
                  <span>{point}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 2. Fleet & Drivers Section (anchored to #spaces for unified header nav) */}
      <section
        id="spaces"
        className="scroll-mt-16 mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-20"
      >
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge variant="outline" className="mb-2 gap-1.5 text-xs">
              <CarFrontIcon className="size-3.5" />
              {t("fleetEyebrow")}
            </Badge>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {t("fleetTitle")}
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
              {t("fleetSubtitle")}
            </p>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {activeVehicles.map((vehicle) => {
            const activePhotoIdx = vehiclePhotoIndex[vehicle.id] ?? 0;
            const mainImg =
              vehicle.images[activePhotoIdx] ?? vehicle.images[0] ?? null;

            return (
              <Card key={vehicle.id} className="flex flex-col overflow-hidden">
                <div className="relative aspect-16/10 bg-muted">
                  {mainImg ? (
                    <ResponsivePicture
                      src={mainImg.url}
                      avifSrc={mainImg.avifUrl}
                      alt={vehicle.name}
                      className="site-image-frame h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-muted-foreground">
                      <CarFrontIcon className="size-10" />
                    </div>
                  )}
                  <Badge className="absolute top-3 left-3 text-xs">
                    {t(`vehicleCategories.${vehicle.category}`)}
                  </Badge>
                </div>

                {vehicle.images.length > 1 && (
                  <div className="flex gap-1.5 border-b border-border bg-muted/20 px-4 py-2">
                    {vehicle.images.map((img, idx) => (
                      <Button
                        key={`${vehicle.id}-thumb-${idx}`}
                        type="button"
                        variant={idx === activePhotoIdx ? "default" : "outline"}
                        size="xs"
                        className="h-6 px-2 text-[10px]"
                        onClick={() =>
                          setVehiclePhotoIndex((prev) => ({
                            ...prev,
                            [vehicle.id]: idx,
                          }))
                        }
                      >
                        {idx + 1}
                      </Button>
                    ))}
                  </div>
                )}

                <CardHeader className="pb-3">
                  <CardTitle className="text-base">{vehicle.name}</CardTitle>
                  <CardDescription className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span>
                      {t("driverLabel")}: {vehicle.driverName}
                    </span>
                    <span>·</span>
                    <span className="font-mono">
                      {vehicle.driverLanguages.join(" / ")}
                    </span>
                  </CardDescription>
                </CardHeader>

                <CardContent className="flex flex-1 flex-col gap-3">
                  <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                    <Badge variant="secondary" className="gap-1">
                      <UsersIcon className="size-3" />
                      {t("seatsCount", { count: vehicle.seats })}
                    </Badge>
                    <Badge variant="secondary" className="gap-1">
                      <BriefcaseIcon className="size-3" />
                      {t("luggageCount", { count: vehicle.luggage })}
                    </Badge>
                  </div>

                  {vehicle.amenities.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {vehicle.amenities.map((amenity) => (
                        <Badge
                          key={amenity}
                          variant="outline"
                          className="text-[10px]"
                        >
                          {t(`amenities.${amenity}`, { defaultValue: amenity })}
                        </Badge>
                      ))}
                    </div>
                  )}

                  <div className="mt-auto grid grid-cols-2 gap-2 rounded-lg border border-border bg-muted/30 p-2.5 text-xs">
                    <div className="flex flex-col">
                      <span className="text-muted-foreground">
                        {t("pricePerDay")}
                      </span>
                      <span className="font-semibold text-foreground">
                        {vehicle.pricePerDay} {content.shared.currency}
                      </span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-muted-foreground">
                        {t("pricePerTransfer")}
                      </span>
                      <span className="font-semibold text-foreground">
                        {vehicle.pricePerTransfer} {content.shared.currency}
                      </span>
                    </div>
                  </div>
                </CardContent>

                <CardFooter className="border-t pt-3">
                  <Button
                    type="button"
                    size="sm"
                    className="w-full gap-1.5"
                    onClick={() =>
                      scrollToBooking({
                        mode: "vehicle_only",
                        vehicleId: vehicle.id,
                      })
                    }
                  >
                    <CarFrontIcon className="size-3.5" />
                    <span>{t("bookThisVehicle")}</span>
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      </section>

      <Separator />

      {/* 3. Guided Tours & Packages Section (anchored to #menu for unified header nav) */}
      <section
        id="menu"
        className="scroll-mt-16 mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-20"
      >
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge variant="outline" className="mb-2 gap-1.5 text-xs">
              <CompassIcon className="size-3.5" />
              {t("toursEyebrow")}
            </Badge>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {t("toursTitle")}
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
              {t("toursSubtitle")}
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <Button
              type="button"
              size="xs"
              variant={selectedCategory === "all" ? "default" : "outline"}
              onClick={() => setSelectedCategory("all")}
            >
              {t("tourCategories.all")}
            </Button>
            {TOUR_CATEGORIES.map((cat) => (
              <Button
                key={cat}
                type="button"
                size="xs"
                variant={selectedCategory === cat ? "default" : "outline"}
                onClick={() => setSelectedCategory(cat)}
              >
                {t(`tourCategories.${cat}`)}
              </Button>
            ))}
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {filteredTours.map((tour) => {
            const cover = tour.images[0] ?? null;
            return (
              <Card key={tour.id} className="flex flex-col overflow-hidden">
                <div className="relative aspect-16/9 bg-muted">
                  {cover ? (
                    <ResponsivePicture
                      src={cover.url}
                      avifSrc={cover.avifUrl}
                      alt={tour.title[locale] || tour.title.ka}
                      className="site-image-frame h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-muted-foreground">
                      <CompassIcon className="size-10" />
                    </div>
                  )}
                  <div className="absolute top-3 left-3 flex gap-1.5">
                    <Badge className="text-xs">
                      {t(`tourCategories.${tour.category}`)}
                    </Badge>
                    <Badge variant="secondary" className="gap-1 text-xs">
                      <ClockIcon className="size-3" />
                      {t("durationDaysBadge", { days: tour.durationDays })}
                      {tour.durationHours ? ` · ${tour.durationHours}h` : ""}
                    </Badge>
                  </div>
                </div>

                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-3">
                    <CardTitle className="text-lg">
                      {tour.title[locale] || tour.title.ka}
                    </CardTitle>
                    <Badge variant="default" className="shrink-0 font-mono text-sm">
                      {tour.pricePerVehicle} {content.shared.currency}
                    </Badge>
                  </div>
                  <CardDescription className="text-sm">
                    {tour.summary[locale] || tour.summary.ka}
                  </CardDescription>
                </CardHeader>

                <CardContent className="flex flex-1 flex-col gap-3">
                  {tour.routeStops.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                      <MapPinIcon className="size-3.5 shrink-0 text-primary" />
                      <span>{tour.routeStops.join(" → ")}</span>
                    </div>
                  )}
                </CardContent>

                <CardFooter className="flex gap-2 border-t pt-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => setInspectTour(tour)}
                  >
                    {t("tourDetailsButton")}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    className="flex-1 gap-1.5"
                    onClick={() =>
                      scrollToBooking({
                        mode: "tour_package",
                        tourId: tour.id,
                      })
                    }
                  >
                    <CompassIcon className="size-3.5" />
                    <span>{t("bookThisTour")}</span>
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      </section>

      {/* 4. Dual-Mode Booking Section */}
      {showBooking && (
        <TourBookingSection
          businessId={businessId}
          content={content}
          locale={locale}
          occupiedSlots={occupiedSlots}
          isDraftPreview={isDraftPreview}
          defaultGuestName={defaultGuestName}
          isSignedIn={isSignedIn}
          requireAuth={requireAuth}
          bookingMode={bookingMode}
          onBookingModeChange={setBookingMode}
          selectedVehicleId={selectedVehicleId}
          onSelectVehicleId={setSelectedVehicleId}
          selectedTourId={selectedTourId}
          onSelectTourId={setSelectedTourId}
        />
      )}

      {/* 5. About Driver, Contact & Map */}
      <section
        id="contact"
        className="scroll-mt-16 border-t border-border bg-background py-14 sm:py-20"
      >
        <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 lg:grid-cols-2">
          <div className="flex flex-col gap-5">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">
                {t("contactTitle")}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {copy.driverBio}
              </p>
            </div>

            <div className="flex flex-col gap-3 text-sm">
              <div className="flex items-start gap-2.5">
                <MapPinIcon className="mt-0.5 size-4 shrink-0 text-primary" />
                <span>{copy.address}</span>
              </div>
              <div className="flex items-start gap-2.5">
                <ClockIcon className="mt-0.5 size-4 shrink-0 text-primary" />
                <span>{copy.hours}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {content.shared.phones.map((phone) => (
                  <a
                    key={phone}
                    href={`tel:${phone.replace(/\s+/g, "")}`}
                    className={buttonVariants({
                      variant: "outline",
                      size: "sm",
                      className: "gap-1.5 font-mono text-xs",
                    })}
                  >
                    <PhoneIcon className="size-3.5" />
                    <span>{phone}</span>
                  </a>
                ))}
                {whatsappClean && (
                  <a
                    href={`https://wa.me/${whatsappClean}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonVariants({
                      variant: "default",
                      size: "sm",
                      className: "gap-1.5",
                    })}
                  >
                    <MessageCircleIcon className="size-3.5" />
                    <span>WhatsApp</span>
                  </a>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <div className="aspect-16/10 overflow-hidden rounded-xl border border-border bg-muted">
              <iframe
                title={copy.brandShort}
                src={osmEmbedUrl}
                className="h-full w-full border-0"
                loading="lazy"
              />
            </div>
            <div className="flex justify-end">
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({
                  variant: "outline",
                  size: "xs",
                  className: "gap-1.5",
                })}
              >
                <span>{t("openGoogleMaps")}</span>
                <ExternalLinkIcon className="size-3" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Tour Detail Dialog */}
      <Dialog
        open={Boolean(inspectTour)}
        onOpenChange={(open) => {
          if (!open) setInspectTour(null);
        }}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
          {inspectTour && (
            <>
              <DialogHeader>
                <DialogTitle>
                  {inspectTour.title[locale] || inspectTour.title.ka}
                </DialogTitle>
                <DialogDescription>
                  {t("durationDaysBadge", { days: inspectTour.durationDays })}
                  {inspectTour.durationHours
                    ? ` · ${inspectTour.durationHours}h`
                    : ""}{" "}
                  · {inspectTour.pricePerVehicle} {content.shared.currency}
                </DialogDescription>
              </DialogHeader>

              <div className="flex flex-col gap-4 py-2">
                {inspectTour.images.length > 0 && (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {inspectTour.images.map((img, idx) => (
                      <div
                        key={idx}
                        className="aspect-16/10 overflow-hidden rounded-lg border border-border"
                      >
                        <ResponsivePicture
                          src={img.url}
                          avifSrc={img.avifUrl}
                          alt={inspectTour.title[locale] || inspectTour.title.ka}
                        />
                      </div>
                    ))}
                  </div>
                )}

                <p className="text-sm leading-relaxed text-foreground">
                  {inspectTour.description[locale] || inspectTour.description.ka}
                </p>

                {inspectTour.routeStops.length > 0 && (
                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      {t("routeStopsLabel")}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {inspectTour.routeStops.map((stop, idx) => (
                        <Badge key={idx} variant="outline" className="text-xs">
                          {idx + 1}. {stop}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-lg border border-border bg-muted/30 p-3">
                    <span className="flex items-center gap-1 text-xs font-semibold text-foreground">
                      <CheckIcon className="size-3.5 text-emerald-500" />
                      {t("includedLabel")}
                    </span>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {inspectTour.included[locale] || inspectTour.included.ka}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-muted/30 p-3">
                    <span className="text-xs font-semibold text-foreground">
                      {t("excludedLabel")}
                    </span>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {inspectTour.excluded[locale] || inspectTour.excluded.ka}
                    </p>
                  </div>
                </div>
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setInspectTour(null)}
                >
                  {t("close")}
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    const tourId = inspectTour.id;
                    setInspectTour(null);
                    scrollToBooking({ mode: "tour_package", tourId });
                  }}
                >
                  {t("bookThisTour")}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {floatingSlot}
    </div>
  );
}
