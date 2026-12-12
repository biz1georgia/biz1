"use client";

import { useState } from "react";
import {
  CarFrontIcon,
  CheckIcon,
  ChevronDownIcon,
  CompassIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import type { AppLocale } from "@/i18n/routing";
import { MediaImageUploader } from "@/modules/media/components/MediaImageUploader";
import {
  TOUR_CATEGORIES,
  VEHICLE_AMENITIES,
  VEHICLE_CATEGORIES,
  type TourPackage,
  type TourSiteContent,
  type TourVehicle,
} from "../schemas";

interface TourContentEditorProps {
  businessId: string;
  editLocale: AppLocale;
  onEditLocaleChange: (locale: AppLocale) => void;
  content: TourSiteContent;
  onContentChange: (updater: (prev: TourSiteContent) => TourSiteContent) => void;
  phonesInput: string;
  onPhonesInputChange: (val: string) => void;
}

const LOCALE_LABELS: Record<AppLocale, string> = {
  ka: "KA — ქართული",
  en: "EN — English",
  ru: "RU — Русский",
};

export function TourContentEditor({
  businessId,
  editLocale,
  onEditLocaleChange,
  content,
  onContentChange,
  phonesInput,
  onPhonesInputChange,
}: TourContentEditorProps) {
  const t = useTranslations("TourEditor");
  const tSite = useTranslations("TourSite");
  const [activeTab, setActiveTab] = useState("hero");

  const langCopy = content.languages[editLocale];

  const updateLangCopy = (
    patch: Partial<TourSiteContent["languages"][AppLocale]>
  ) => {
    onContentChange((prev) => ({
      ...prev,
      languages: {
        ...prev.languages,
        [editLocale]: {
          ...prev.languages[editLocale],
          ...patch,
        },
      },
    }));
  };

  const updateShared = (patch: Partial<TourSiteContent["shared"]>) => {
    onContentChange((prev) => ({
      ...prev,
      shared: { ...prev.shared, ...patch },
    }));
  };

  const handleAddVehicle = () => {
    const newVehicle: TourVehicle = {
      id: `veh-${Date.now()}`,
      name: "New Vehicle",
      category: "minivan",
      driverName: "Driver",
      driverLanguages: ["KA", "EN"],
      seats: 7,
      luggage: 6,
      pricePerDay: 300,
      pricePerTransfer: 150,
      amenities: ["ac", "water"],
      images: [],
      active: true,
    };
    onContentChange((prev) => ({
      ...prev,
      vehicles: [...prev.vehicles, newVehicle],
    }));
  };

  const updateVehicle = (
    vehicleId: string,
    patch: Partial<TourVehicle>
  ) => {
    onContentChange((prev) => ({
      ...prev,
      vehicles: prev.vehicles.map((v) =>
        v.id === vehicleId ? { ...v, ...patch } : v
      ),
    }));
  };

  const removeVehicle = (vehicleId: string) => {
    onContentChange((prev) => ({
      ...prev,
      vehicles: prev.vehicles.filter((v) => v.id !== vehicleId),
      tours: prev.tours.map((tour) => ({
        ...tour,
        compatibleVehicleIds: tour.compatibleVehicleIds.filter(
          (id) => id !== vehicleId
        ),
      })),
    }));
  };

  const handleAddTour = () => {
    const newTour: TourPackage = {
      id: `tour-${Date.now()}`,
      category: "day_trip",
      durationDays: 1,
      durationHours: 8,
      pricePerVehicle: 300,
      routeStops: ["Tbilisi"],
      title: { ka: "ახალი ტური", en: "New Tour", ru: "Новый тур" },
      summary: { ka: "", en: "", ru: "" },
      description: { ka: "", en: "", ru: "" },
      included: {
        ka: "ავტომობილი, მძღოლი, საწვავი",
        en: "Vehicle, driver, fuel",
        ru: "Автомобиль, водитель, топливо",
      },
      excluded: {
        ka: "კვება და ბილეთები",
        en: "Meals and entrance tickets",
        ru: "Питание и билеты",
      },
      compatibleVehicleIds: content.vehicles.map((v) => v.id),
      images: [],
      active: true,
    };
    onContentChange((prev) => ({
      ...prev,
      tours: [...prev.tours, newTour],
    }));
  };

  const updateTour = (tourId: string, patch: Partial<TourPackage>) => {
    onContentChange((prev) => ({
      ...prev,
      tours: prev.tours.map((tour) =>
        tour.id === tourId ? { ...tour, ...patch } : tour
      ),
    }));
  };

  const removeTour = (tourId: string) => {
    onContentChange((prev) => ({
      ...prev,
      tours: prev.tours.filter((tour) => tour.id !== tourId),
    }));
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Locale Selector */}
      <div className="flex flex-wrap items-center gap-2">
        {(["ka", "en", "ru"] as const).map((loc) => (
          <Button
            key={loc}
            type="button"
            size="xs"
            variant={editLocale === loc ? "default" : "outline"}
            onClick={() => onEditLocaleChange(loc)}
          >
            {LOCALE_LABELS[loc]}
          </Button>
        ))}
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(String(v))}
        className="flex flex-col gap-4"
      >
        <TabsList className="w-fit flex-wrap">
          <TabsTrigger value="hero">{t("tabHero")}</TabsTrigger>
          <TabsTrigger value="fleet">
            {t("tabFleet", { count: content.vehicles.length })}
          </TabsTrigger>
          <TabsTrigger value="tours">
            {t("tabTours", { count: content.tours.length })}
          </TabsTrigger>
          <TabsTrigger value="contact">{t("tabContact")}</TabsTrigger>
        </TabsList>

        {/* Tab 1: Hero & Brand Info */}
        <TabsContent value="hero" className="mt-0">
          <Card>
            <CardContent className="flex flex-col gap-4 pt-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label>{t("brandShortLabel")}</Label>
                  <Input
                    value={langCopy.brandShort}
                    onChange={(e) =>
                      updateLangCopy({ brandShort: e.target.value })
                    }
                    maxLength={32}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>{t("heroBadgeLabel")}</Label>
                  <Input
                    value={langCopy.heroBadge}
                    onChange={(e) =>
                      updateLangCopy({ heroBadge: e.target.value })
                    }
                    maxLength={60}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label>{t("heroTitleLabel")}</Label>
                <Input
                  value={langCopy.title}
                  onChange={(e) => updateLangCopy({ title: e.target.value })}
                  maxLength={90}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label>{t("heroSubtitleLabel")}</Label>
                <Textarea
                  rows={2}
                  value={langCopy.subtitle}
                  onChange={(e) => updateLangCopy({ subtitle: e.target.value })}
                  maxLength={260}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label>{t("driverBioLabel")}</Label>
                <Textarea
                  rows={3}
                  value={langCopy.driverBio}
                  onChange={(e) =>
                    updateLangCopy({ driverBio: e.target.value })
                  }
                  maxLength={600}
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label>{t("heroImageLabel")}</Label>
                <MediaImageUploader
                  businessId={businessId}
                  purpose="hero"
                  images={
                    content.shared.heroImage.url
                      ? [content.shared.heroImage]
                      : []
                  }
                  maxImages={1}
                  onChange={(imgs) => {
                    if (imgs[0]) {
                      updateShared({ heroImage: imgs[0] });
                    }
                  }}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 2: Fleet & Drivers (+ Add Vehicle) */}
        <TabsContent value="fleet" className="mt-0 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-sm font-medium text-foreground">
              <CarFrontIcon className="size-4 text-muted-foreground" />
              {t("fleetEditorHeading")}
            </span>
            <Button
              type="button"
              size="sm"
              className="gap-1.5"
              onClick={handleAddVehicle}
            >
              <PlusIcon className="size-4" />
              <span>{t("addVehicleButton")}</span>
            </Button>
          </div>

          {content.vehicles.map((vehicle) => (
            <Card key={vehicle.id}>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <span>{vehicle.name}</span>
                    <Badge variant="outline" className="text-xs">
                      {tSite(`vehicleCategories.${vehicle.category}`)}
                    </Badge>
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="xs"
                      variant={vehicle.active ? "default" : "outline"}
                      onClick={() =>
                        updateVehicle(vehicle.id, { active: !vehicle.active })
                      }
                    >
                      {vehicle.active ? t("activeLabel") : t("hiddenLabel")}
                    </Button>
                    <Button
                      type="button"
                      size="icon-xs"
                      variant="destructive"
                      aria-label={t("removeVehicle")}
                      onClick={() => removeVehicle(vehicle.id)}
                    >
                      <Trash2Icon className="size-3.5" />
                    </Button>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="flex flex-col gap-4">
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="flex flex-col gap-1.5 sm:col-span-2">
                    <Label>{t("vehicleNameLabel")}</Label>
                    <Input
                      value={vehicle.name}
                      onChange={(e) =>
                        updateVehicle(vehicle.id, { name: e.target.value })
                      }
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <Label>{t("vehicleCategoryLabel")}</Label>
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
                        <span>
                          {tSite(`vehicleCategories.${vehicle.category}`)}
                        </span>
                        <ChevronDownIcon className="size-4 text-muted-foreground" />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="start">
                        {VEHICLE_CATEGORIES.map((cat) => (
                          <DropdownMenuItem
                            key={cat}
                            onClick={() =>
                              updateVehicle(vehicle.id, { category: cat })
                            }
                            className="flex items-center justify-between gap-2"
                          >
                            <span>{tSite(`vehicleCategories.${cat}`)}</span>
                            {vehicle.category === cat && (
                              <CheckIcon className="size-3.5" />
                            )}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="flex flex-col gap-1.5">
                    <Label>{t("driverNameLabel")}</Label>
                    <Input
                      value={vehicle.driverName}
                      onChange={(e) =>
                        updateVehicle(vehicle.id, {
                          driverName: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label>{t("driverLanguagesLabel")}</Label>
                    <Input
                      value={vehicle.driverLanguages.join(", ")}
                      onChange={(e) =>
                        updateVehicle(vehicle.id, {
                          driverLanguages: e.target.value
                            .split(",")
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                      placeholder="KA, EN, RU"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label>{t("seatsLabel")}</Label>
                    <Input
                      type="number"
                      min={1}
                      max={60}
                      value={vehicle.seats}
                      onChange={(e) =>
                        updateVehicle(vehicle.id, {
                          seats: Math.max(
                            1,
                            Number.parseInt(e.target.value || "1", 10)
                          ),
                        })
                      }
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label>{t("luggageLabel")}</Label>
                    <Input
                      type="number"
                      min={0}
                      max={60}
                      value={vehicle.luggage}
                      onChange={(e) =>
                        updateVehicle(vehicle.id, {
                          luggage: Math.max(
                            0,
                            Number.parseInt(e.target.value || "0", 10)
                          ),
                        })
                      }
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <Label>
                      {t("pricePerDayLabel")} ({content.shared.currency})
                    </Label>
                    <Input
                      type="number"
                      min={0}
                      value={vehicle.pricePerDay}
                      onChange={(e) =>
                        updateVehicle(vehicle.id, {
                          pricePerDay: Math.max(
                            0,
                            Number.parseFloat(e.target.value || "0")
                          ),
                        })
                      }
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label>
                      {t("pricePerTransferLabel")} ({content.shared.currency})
                    </Label>
                    <Input
                      type="number"
                      min={0}
                      value={vehicle.pricePerTransfer}
                      onChange={(e) =>
                        updateVehicle(vehicle.id, {
                          pricePerTransfer: Math.max(
                            0,
                            Number.parseFloat(e.target.value || "0")
                          ),
                        })
                      }
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <Label className="text-xs">{t("amenitiesLabel")}</Label>
                  <div className="flex flex-wrap gap-3">
                    {VEHICLE_AMENITIES.map((amenity) => {
                      const cbId = `veh-${vehicle.id}-am-${amenity}`;
                      const checked = vehicle.amenities.includes(amenity);
                      return (
                        <Label
                          key={amenity}
                          htmlFor={cbId}
                          className="flex cursor-pointer items-center gap-1.5 text-xs"
                        >
                          <Checkbox
                            id={cbId}
                            checked={checked}
                            onCheckedChange={(val) =>
                              updateVehicle(vehicle.id, {
                                amenities: val
                                  ? [...vehicle.amenities, amenity]
                                  : vehicle.amenities.filter(
                                      (a) => a !== amenity
                                    ),
                              })
                            }
                          />
                          <span>{tSite(`amenities.${amenity}`)}</span>
                        </Label>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <Label className="text-xs">{t("vehiclePhotosLabel")}</Label>
                  <MediaImageUploader
                    businessId={businessId}
                    purpose="vehicles"
                    entityId={vehicle.id}
                    images={vehicle.images}
                    onChange={(nextImages) =>
                      updateVehicle(vehicle.id, { images: nextImages })
                    }
                  />
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        {/* Tab 3: Tours & Packages (+ Add Tour) */}
        <TabsContent value="tours" className="mt-0 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-sm font-medium text-foreground">
              <CompassIcon className="size-4 text-muted-foreground" />
              {t("toursEditorHeading")}
            </span>
            <Button
              type="button"
              size="sm"
              className="gap-1.5"
              onClick={handleAddTour}
            >
              <PlusIcon className="size-4" />
              <span>{t("addTourButton")}</span>
            </Button>
          </div>

          {content.tours.map((tour) => (
            <Card key={tour.id}>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <span>{tour.title[editLocale] || tour.title.ka}</span>
                    <Badge variant="outline" className="text-xs">
                      {tSite(`tourCategories.${tour.category}`)}
                    </Badge>
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="xs"
                      variant={tour.active ? "default" : "outline"}
                      onClick={() =>
                        updateTour(tour.id, { active: !tour.active })
                      }
                    >
                      {tour.active ? t("activeLabel") : t("hiddenLabel")}
                    </Button>
                    <Button
                      type="button"
                      size="icon-xs"
                      variant="destructive"
                      aria-label={t("removeTour")}
                      onClick={() => removeTour(tour.id)}
                    >
                      <Trash2Icon className="size-3.5" />
                    </Button>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="flex flex-col gap-4">
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="flex flex-col gap-1.5 sm:col-span-2">
                    <Label>
                      {t("tourTitleLabel")} ({editLocale.toUpperCase()})
                    </Label>
                    <Input
                      value={tour.title[editLocale]}
                      onChange={(e) =>
                        updateTour(tour.id, {
                          title: { ...tour.title, [editLocale]: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label>{t("tourCategoryLabel")}</Label>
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
                        <span>{tSite(`tourCategories.${tour.category}`)}</span>
                        <ChevronDownIcon className="size-4 text-muted-foreground" />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="start">
                        {TOUR_CATEGORIES.map((cat) => (
                          <DropdownMenuItem
                            key={cat}
                            onClick={() =>
                              updateTour(tour.id, { category: cat })
                            }
                            className="flex items-center justify-between gap-2"
                          >
                            <span>{tSite(`tourCategories.${cat}`)}</span>
                            {tour.category === cat && (
                              <CheckIcon className="size-3.5" />
                            )}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="flex flex-col gap-1.5">
                    <Label>{t("durationDaysLabel")}</Label>
                    <Input
                      type="number"
                      min={1}
                      max={30}
                      value={tour.durationDays}
                      onChange={(e) =>
                        updateTour(tour.id, {
                          durationDays: Math.max(
                            1,
                            Number.parseInt(e.target.value || "1", 10)
                          ),
                        })
                      }
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label>{t("durationHoursLabel")}</Label>
                    <Input
                      type="number"
                      min={1}
                      max={24}
                      value={tour.durationHours ?? 8}
                      onChange={(e) =>
                        updateTour(tour.id, {
                          durationHours: Math.max(
                            1,
                            Number.parseInt(e.target.value || "1", 10)
                          ),
                        })
                      }
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label>
                      {t("tourPriceLabel")} ({content.shared.currency})
                    </Label>
                    <Input
                      type="number"
                      min={0}
                      value={tour.pricePerVehicle}
                      onChange={(e) =>
                        updateTour(tour.id, {
                          pricePerVehicle: Math.max(
                            0,
                            Number.parseFloat(e.target.value || "0")
                          ),
                        })
                      }
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label>{t("routeStopsInputLabel")}</Label>
                  <Input
                    value={tour.routeStops.join(", ")}
                    onChange={(e) =>
                      updateTour(tour.id, {
                        routeStops: e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    placeholder="Tbilisi, Ananuri, Gudauri, Kazbegi"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label>
                    {t("tourSummaryLabel")} ({editLocale.toUpperCase()})
                  </Label>
                  <Input
                    value={tour.summary[editLocale]}
                    onChange={(e) =>
                      updateTour(tour.id, {
                        summary: {
                          ...tour.summary,
                          [editLocale]: e.target.value,
                        },
                      })
                    }
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label>
                    {t("tourDescriptionLabel")} ({editLocale.toUpperCase()})
                  </Label>
                  <Textarea
                    rows={3}
                    value={tour.description[editLocale]}
                    onChange={(e) =>
                      updateTour(tour.id, {
                        description: {
                          ...tour.description,
                          [editLocale]: e.target.value,
                        },
                      })
                    }
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <Label>
                      {t("tourIncludedLabel")} ({editLocale.toUpperCase()})
                    </Label>
                    <Input
                      value={tour.included[editLocale]}
                      onChange={(e) =>
                        updateTour(tour.id, {
                          included: {
                            ...tour.included,
                            [editLocale]: e.target.value,
                          },
                        })
                      }
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label>
                      {t("tourExcludedLabel")} ({editLocale.toUpperCase()})
                    </Label>
                    <Input
                      value={tour.excluded[editLocale]}
                      onChange={(e) =>
                        updateTour(tour.id, {
                          excluded: {
                            ...tour.excluded,
                            [editLocale]: e.target.value,
                          },
                        })
                      }
                    />
                  </div>
                </div>

                {content.vehicles.length > 0 && (
                  <div className="flex flex-col gap-2">
                    <Label className="text-xs">
                      {t("compatibleVehiclesLabel")}
                    </Label>
                    <div className="flex flex-wrap gap-3">
                      {content.vehicles.map((v) => {
                        const cbId = `tour-${tour.id}-veh-${v.id}`;
                        const checked = tour.compatibleVehicleIds.includes(v.id);
                        return (
                          <Label
                            key={v.id}
                            htmlFor={cbId}
                            className="flex cursor-pointer items-center gap-1.5 text-xs"
                          >
                            <Checkbox
                              id={cbId}
                              checked={checked}
                              onCheckedChange={(val) =>
                                updateTour(tour.id, {
                                  compatibleVehicleIds: val
                                    ? [...tour.compatibleVehicleIds, v.id]
                                    : tour.compatibleVehicleIds.filter(
                                        (id) => id !== v.id
                                      ),
                                })
                              }
                            />
                            <span>{v.name}</span>
                          </Label>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="flex flex-col gap-2">
                  <Label className="text-xs">{t("tourPhotosLabel")}</Label>
                  <MediaImageUploader
                    businessId={businessId}
                    purpose="tours"
                    entityId={tour.id}
                    images={tour.images}
                    onChange={(nextImages) =>
                      updateTour(tour.id, { images: nextImages })
                    }
                  />
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        {/* Tab 4: Contact & Coordinates */}
        <TabsContent value="contact" className="mt-0">
          <Card>
            <CardContent className="flex flex-col gap-4 pt-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label>{t("phonesLabel")}</Label>
                  <Input
                    value={phonesInput}
                    onChange={(e) => onPhonesInputChange(e.target.value)}
                    placeholder="+995 599 ..."
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>{t("whatsappLabel")}</Label>
                  <Input
                    value={content.shared.whatsapp}
                    onChange={(e) => updateShared({ whatsapp: e.target.value })}
                    placeholder="+995599..."
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>{t("emailLabel")}</Label>
                  <Input
                    type="email"
                    value={content.shared.email}
                    onChange={(e) => updateShared({ email: e.target.value })}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>{t("currencyLabel")}</Label>
                  <Input
                    value={content.shared.currency}
                    onChange={(e) => updateShared({ currency: e.target.value })}
                    maxLength={8}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>{t("hoursLabel")}</Label>
                  <Input
                    value={langCopy.hours}
                    onChange={(e) => updateLangCopy({ hours: e.target.value })}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>{t("addressLabel")}</Label>
                  <Input
                    value={langCopy.address}
                    onChange={(e) => updateLangCopy({ address: e.target.value })}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>Latitude</Label>
                  <Input
                    type="number"
                    step="0.0001"
                    value={content.shared.coordinates.lat}
                    onChange={(e) =>
                      updateShared({
                        coordinates: {
                          ...content.shared.coordinates,
                          lat: Number.parseFloat(e.target.value || "41.7151"),
                        },
                      })
                    }
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>Longitude</Label>
                  <Input
                    type="number"
                    step="0.0001"
                    value={content.shared.coordinates.lng}
                    onChange={(e) =>
                      updateShared({
                        coordinates: {
                          ...content.shared.coordinates,
                          lng: Number.parseFloat(e.target.value || "44.8271"),
                        },
                      })
                    }
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
