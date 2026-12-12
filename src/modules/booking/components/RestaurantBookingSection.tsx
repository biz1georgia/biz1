"use client";

import { useState, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckIcon, ChevronDownIcon, PhoneIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useRouter } from "@/i18n/navigation";
import { createPublicBookingAction } from "../actions";
import { BookingAuthDialog } from "./BookingAuthDialog";
import {
  BOOKING_GUEST_OPTIONS,
  createBookingSchema,
  type CreateBookingInput,
} from "../schemas";

interface RestaurantBookingSectionProps {
  businessId: string;
  isDraftPreview?: boolean;
  primaryPhone?: string;
  zones: string[];
  defaultGuestName?: string;
  isSignedIn?: boolean;
  requireAuth?: boolean;
}

function getTodayDateString(): string {
  return new Date().toISOString().split("T")[0];
}

export function RestaurantBookingSection({
  businessId,
  isDraftPreview = false,
  primaryPhone,
  zones,
  defaultGuestName = "",
  isSignedIn = false,
  requireAuth = false,
}: RestaurantBookingSectionProps) {
  const t = useTranslations("Booking");
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [submittedDemo, setSubmittedDemo] = useState(false);
  const [authenticated, setAuthenticated] = useState(isSignedIn);
  const [authDialogOpen, setAuthDialogOpen] = useState(false);
  const [pendingValues, setPendingValues] = useState<CreateBookingInput | null>(
    null
  );

  const defaultZone = zones[0] ?? t("defaultZone");

  const form = useForm<CreateBookingInput>({
    resolver: zodResolver(createBookingSchema),
    defaultValues: {
      guestName: defaultGuestName,
      guestPhone: "",
      bookingDate: getTodayDateString(),
      bookingTime: "19:00",
      guestsCount: "4",
      zone: defaultZone,
      notes: "",
    },
  });

  const selectedGuests = useWatch({
    control: form.control,
    name: "guestsCount",
  });
  const selectedZone = useWatch({
    control: form.control,
    name: "zone",
  });

  const submitValues = (values: CreateBookingInput) => {
    setSubmittedDemo(false);
    startTransition(async () => {
      const result = await createPublicBookingAction({
        ...values,
        businessId,
        isDraftPreview,
      });

      if (!result.ok) {
        if (result.error === "auth_required") {
          setPendingValues(values);
          setAuthenticated(false);
          setAuthDialogOpen(true);
          return;
        }
        toast.error(t("submitError"));
        return;
      }

      if (result.data.isDemo) {
        setSubmittedDemo(true);
        toast.success(t("demoSuccess"));
      } else {
        toast.success(t("submitSuccess"));
        router.refresh();
      }

      form.reset({
        guestName: defaultGuestName,
        guestPhone: "",
        bookingDate: getTodayDateString(),
        bookingTime: "19:00",
        guestsCount: "4",
        zone: defaultZone,
        notes: "",
      });
    });
  };

  const onSubmit = (values: CreateBookingInput) => {
    if (requireAuth && !isDraftPreview && !authenticated) {
      setPendingValues(values);
      setAuthDialogOpen(true);
      return;
    }
    submitValues(values);
  };

  return (
    <div className="grid gap-8 md:grid-cols-[1fr_1.2fr] md:items-start">
      <div className="flex flex-col gap-4">
        <Badge variant="secondary" className="w-fit">
          {t("badge")}
        </Badge>
        <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {t("title")}
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
          {t("description")}
        </p>

        <ul className="flex flex-col gap-2 text-sm text-foreground">
          <li>• {t("perk1")}</li>
          <li>• {t("perk2")}</li>
          <li>• {t("perk3")}</li>
        </ul>

        {primaryPhone && (
          <Card size="sm" className="mt-1">
            <CardContent className="flex flex-col gap-1.5">
              <span className="text-xs text-muted-foreground">
                {t("directCallLabel")}
              </span>
              <a
                href={`tel:${primaryPhone.replace(/\s+/g, "")}`}
                className="inline-flex items-center gap-2 text-base font-semibold text-primary hover:underline"
              >
                <PhoneIcon className="size-4" />
                <span>{primaryPhone}</span>
              </a>
            </CardContent>
          </Card>
        )}
      </div>

      <Card>
        <CardContent className="pt-6">
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex flex-col gap-4"
            noValidate
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="booking-guest-name">{t("labelName")}</Label>
                <Input
                  id="booking-guest-name"
                  placeholder={t("placeholderName")}
                  {...form.register("guestName")}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="booking-guest-phone">{t("labelPhone")}</Label>
                <Input
                  id="booking-guest-phone"
                  type="tel"
                  placeholder="+995 5XX XX XX XX"
                  {...form.register("guestPhone")}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="booking-date">{t("labelDate")}</Label>
                <Input
                  id="booking-date"
                  type="date"
                  min={getTodayDateString()}
                  {...form.register("bookingDate")}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="booking-time">{t("labelTime")}</Label>
                <Input
                  id="booking-time"
                  type="time"
                  {...form.register("bookingTime")}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label>{t("labelGuests")}</Label>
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
                      {selectedGuests} {t("guestsSuffix")}
                    </span>
                    <ChevronDownIcon className="size-4 text-muted-foreground" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="w-44">
                    {BOOKING_GUEST_OPTIONS.map((opt) => (
                      <DropdownMenuItem
                        key={opt}
                        onClick={() => form.setValue("guestsCount", opt)}
                        className="flex items-center justify-between"
                      >
                        <span>
                          {opt} {t("guestsSuffix")}
                        </span>
                        {selectedGuests === opt && (
                          <CheckIcon className="size-3.5" />
                        )}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label>{t("labelZone")}</Label>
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
                    <span className="truncate">{selectedZone}</span>
                    <ChevronDownIcon className="size-4 text-muted-foreground" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="w-56">
                    {(zones.length > 0 ? zones : [defaultZone]).map((z) => (
                      <DropdownMenuItem
                        key={z}
                        onClick={() => form.setValue("zone", z)}
                        className="flex items-center justify-between"
                      >
                        <span>{z}</span>
                        {selectedZone === z && (
                          <CheckIcon className="size-3.5" />
                        )}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="booking-notes">{t("labelNotes")}</Label>
              <Textarea
                id="booking-notes"
                rows={2}
                placeholder={t("placeholderNotes")}
                {...form.register("notes")}
              />
            </div>

            <Button type="submit" disabled={isPending} className="w-full">
              {isPending ? t("submitting") : t("submitButton")}
            </Button>

            {submittedDemo && (
              <p className="text-center text-xs text-muted-foreground">
                {t("demoSuccess")}
              </p>
            )}
          </form>
        </CardContent>
      </Card>

      <BookingAuthDialog
        open={authDialogOpen}
        onOpenChange={setAuthDialogOpen}
        defaultName={form.getValues("guestName")}
        onAuthenticated={() => {
          setAuthenticated(true);
          if (pendingValues) {
            const valuesToSubmit = pendingValues;
            setPendingValues(null);
            submitValues(valuesToSubmit);
          }
        }}
      />
    </div>
  );
}
