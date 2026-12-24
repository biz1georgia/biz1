import type { ReactNode } from "react";
import Image from "next/image";
import {
  ClockIcon,
  ExternalLinkIcon,
  MailIcon,
  MapPinIcon,
  PhoneIcon,
} from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { AppLocale } from "@/i18n/routing";
import type { RestaurantContent } from "../schemas";
import { MenuCatalog } from "./MenuCatalog";
import { WebsiteHeader } from "./WebsiteHeader";

interface RestaurantSiteProps {
  content: RestaurantContent;
  locale: AppLocale;
  mode?: "public" | "editor";
  isDraftPreview?: boolean;
  showHeader?: boolean;
  bookingSlot?: ReactNode;
  floatingSlot?: ReactNode;
}

export async function RestaurantSite({
  content,
  locale,
  mode = "public",
  isDraftPreview = false,
  showHeader = true,
  bookingSlot,
  floatingSlot,
}: RestaurantSiteProps) {
  const t = await getTranslations({ locale, namespace: "RestaurantSite" });
  const copy = content.languages[locale] ?? content.languages.ka;
  const { shared } = content;
  const { lat, lng } = shared.coordinates;
  const delta = 0.0045;
  const osmEmbedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${lng - delta},${lat - delta},${lng + delta},${lat + delta}&layer=mapnik&marker=${lat},${lng}`;
  const mapsUrl = `https://www.google.com/maps?q=${lat},${lng}`;

  return (
    <div
      id="top"
      data-site-mode={mode}
      className="flex min-h-full flex-1 flex-col bg-background text-foreground"
    >
      {isDraftPreview && (
        <div className="border-b border-border bg-muted px-4 py-2 text-xs text-foreground">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-2 text-center">
            <Badge variant="outline">{t("draftPreviewBadge")}</Badge>
            <span className="text-muted-foreground">
              {t("draftPreviewBanner")}
            </span>
          </div>
        </div>
      )}

      {showHeader && (
        <WebsiteHeader
          brandShort={copy.brandShort}
          labels={{
            spaces: t("navSpaces"),
            menu: t("navMenu"),
            booking: bookingSlot ? t("navBooking") : undefined,
            contact: t("navContact"),
          }}
        />
      )}

      <main className="flex flex-1 flex-col">
        {/* Viewport 1: Hero + 4 Spaces */}
        <div className="flex min-h-[calc(100dvh-3.5rem)] flex-col">
          <section className="site-section border-b border-border bg-card/60">
            <div className="mx-auto flex max-w-3xl flex-col items-center gap-3.5 px-4 text-center sm:px-6">
              <Badge variant="secondary">{copy.badge}</Badge>
              <h1 className="site-heading text-3xl font-bold sm:text-4xl">
                {copy.name}
              </h1>
              <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                {copy.subtitle}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-muted-foreground sm:text-sm">
                <span className="inline-flex items-center gap-1.5">
                  <ClockIcon className="size-4 shrink-0" />
                  {copy.hours}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPinIcon className="size-4 shrink-0" />
                  {copy.address}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                <a href="#menu" className={buttonVariants({ size: "lg" })}>
                  {t("viewMenu")}
                </a>
                {bookingSlot ? (
                  <a
                    href="#booking"
                    className={buttonVariants({
                      variant: "outline",
                      size: "lg",
                    })}
                  >
                    {t("navBooking")}
                  </a>
                ) : (
                  shared.phones[0] && (
                    <a
                      href={`tel:${shared.phones[0].replace(/\s+/g, "")}`}
                      className={buttonVariants({
                        variant: "outline",
                        size: "lg",
                      })}
                    >
                      <PhoneIcon className="size-4" />
                      <span>{t("callNow")}</span>
                    </a>
                  )
                )}
              </div>
            </div>
          </section>

          <section
            id="spaces"
            className="site-section flex flex-1 scroll-mt-14 items-center"
          >
            <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 sm:px-6">
              <h2 className="text-center text-lg font-semibold tracking-tight sm:text-xl">
                {t("spacesTitle")}
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {copy.spaces.map((space) => (
                  <Card
                    key={space.key}
                    size="sm"
                    className="overflow-hidden pt-0"
                  >
                    <div className="site-image-frame relative aspect-[4/3] w-full overflow-hidden bg-muted">
                      <Image
                        src={shared.spaceImages[space.key]}
                        alt={space.title}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                        className="object-cover"
                      />
                    </div>
                    <CardHeader>
                      <CardTitle>{space.title}</CardTitle>
                      <CardDescription>{space.description}</CardDescription>
                    </CardHeader>
                  </Card>
                ))}
              </div>
            </div>
          </section>
        </div>

        <Separator />

        {/* Viewport 2: Menu Catalog */}
        <section
          id="menu"
          className="site-section min-h-[calc(100dvh-3.5rem)] scroll-mt-14"
        >
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 sm:px-6">
            <h2 className="site-heading text-2xl font-semibold">
              {t("menuTitle")}
            </h2>
            <MenuCatalog
              categories={copy.categories}
              items={copy.menu}
              currency={shared.currency}
              searchPlaceholder={t("searchPlaceholder")}
              emptyMessage={t("emptyMenu")}
            />
          </div>
        </section>

        {/* Viewport 3: Booking Plugin Slot (rendered when enabled) */}
        {bookingSlot && (
          <>
            <Separator />
            <section
              id="booking"
              className="site-section flex min-h-[calc(100dvh-3.5rem)] scroll-mt-14 items-center bg-muted/30"
            >
              <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
                {bookingSlot}
              </div>
            </section>
          </>
        )}

        <Separator />

        {/* Viewport 4: Contact & OpenStreetMap Showcase */}
        <section
          id="contact"
          className="site-section flex min-h-[calc(100dvh-3.5rem)] scroll-mt-14 items-center"
        >
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
            <Card className="overflow-hidden">
              <CardContent className="grid gap-6 p-5 md:grid-cols-[1.15fr_1fr] md:items-center md:p-6">
                <div className="site-image-frame relative h-80 w-full overflow-hidden border border-border bg-muted">
                  <iframe
                    src={osmEmbedUrl}
                    title={copy.name}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    className="size-full border-0"
                  />
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonVariants({
                      size: "sm",
                      className: "absolute bottom-3 left-3 gap-1.5 shadow-md",
                    })}
                  >
                    <span>{t("openMap")}</span>
                    <ExternalLinkIcon className="size-3.5" />
                  </a>
                </div>

                <div className="flex flex-col gap-4">
                  <h2 className="site-heading text-2xl font-semibold">
                    {t("contactTitle")}
                  </h2>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="flex flex-col gap-1 rounded-lg border border-border bg-muted/40 p-3.5">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                        <ClockIcon className="size-3.5" />
                        {t("hoursLabel")}
                      </span>
                      <span className="text-sm font-medium text-foreground">
                        {copy.hours}
                      </span>
                    </div>

                    <div className="flex flex-col gap-1 rounded-lg border border-border bg-muted/40 p-3.5">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                        <MapPinIcon className="size-3.5" />
                        {t("addressLabel")}
                      </span>
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm font-medium text-foreground hover:underline"
                      >
                        {copy.address}
                      </a>
                    </div>

                    <div className="flex flex-col gap-1 rounded-lg border border-border bg-muted/40 p-3.5">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                        <PhoneIcon className="size-3.5" />
                        {t("phonesLabel")}
                      </span>
                      <div className="flex flex-col gap-0.5 text-sm font-medium">
                        {shared.phones.map((phone) => (
                          <a
                            key={phone}
                            href={`tel:${phone.replace(/\s+/g, "")}`}
                            className="text-foreground hover:underline"
                          >
                            {phone}
                          </a>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col gap-1 rounded-lg border border-border bg-muted/40 p-3.5">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                        <MailIcon className="size-3.5" />
                        Email
                      </span>
                      <a
                        href={`mailto:${shared.email}`}
                        className="break-all text-sm font-medium text-foreground hover:underline"
                      >
                        {shared.email}
                      </a>
                      {(shared.social.facebook || shared.social.instagram) && (
                        <div className="mt-1.5 flex items-center gap-1.5">
                          {shared.social.facebook && (
                            <a
                              href={shared.social.facebook}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={buttonVariants({
                                variant: "outline",
                                size: "xs",
                              })}
                            >
                              FB
                            </a>
                          )}
                          {shared.social.instagram && (
                            <a
                              href={shared.social.instagram}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={buttonVariants({
                                variant: "outline",
                                size: "xs",
                              })}
                            >
                              IG
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} {copy.name}
      </footer>

      {floatingSlot}
    </div>
  );
}
