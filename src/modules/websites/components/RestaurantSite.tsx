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
  authHref?: string;
}

export async function RestaurantSite({
  content,
  locale,
  mode = "public",
  isDraftPreview = false,
  authHref,
}: RestaurantSiteProps) {
  const t = await getTranslations({ locale, namespace: "RestaurantSite" });
  const authLabel = authHref ? t("signIn") : undefined;
  const copy = content.languages[locale] ?? content.languages.ka;
  const { shared } = content;
  const mapsUrl = `https://www.google.com/maps?q=${shared.coordinates.lat},${shared.coordinates.lng}`;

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

      <WebsiteHeader
        brandShort={copy.brandShort}
        labels={{
          spaces: t("navSpaces"),
          menu: t("navMenu"),
          contact: t("navContact"),
        }}
        authHref={mode === "public" && !isDraftPreview ? authHref : undefined}
        authLabel={authLabel}
      />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-16 px-4 py-10 sm:px-6 sm:py-14">
        {/* Hero */}
        <section className="flex flex-col items-start gap-5">
          <Badge variant="secondary">{copy.badge}</Badge>
          <h1 className="max-w-3xl text-3xl font-bold tracking-tight sm:text-5xl">
            {copy.name}
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            {copy.subtitle}
          </p>

          <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <ClockIcon className="size-4 shrink-0" />
              {copy.hours}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPinIcon className="size-4 shrink-0" />
              {copy.address}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <a href="#menu" className={buttonVariants({ size: "lg" })}>
              {t("viewMenu")}
            </a>
            {shared.phones[0] && (
              <a
                href={`tel:${shared.phones[0].replace(/\s+/g, "")}`}
                className={buttonVariants({ variant: "outline", size: "lg" })}
              >
                <PhoneIcon className="size-4" />
                <span>{t("callNow")}</span>
              </a>
            )}
          </div>
        </section>

        {/* Spaces Showcase */}
        <section id="spaces" className="scroll-mt-20 flex flex-col gap-5">
          <h2 className="text-2xl font-semibold tracking-tight">
            {t("spacesTitle")}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {copy.spaces.map((space) => (
              <Card key={space.key} size="sm" className="overflow-hidden pt-0">
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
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
        </section>

        <Separator />

        {/* Menu Catalog */}
        <section id="menu" className="scroll-mt-20 flex flex-col gap-5">
          <h2 className="text-2xl font-semibold tracking-tight">
            {t("menuTitle")}
          </h2>
          <MenuCatalog
            categories={copy.categories}
            items={copy.menu}
            currency={shared.currency}
            searchPlaceholder={t("searchPlaceholder")}
            emptyMessage={t("emptyMenu")}
          />
        </section>

        <Separator />

        {/* Contact */}
        <section id="contact" className="scroll-mt-20 flex flex-col gap-5">
          <h2 className="text-2xl font-semibold tracking-tight">
            {t("contactTitle")}
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            <Card size="sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <ClockIcon className="size-4 text-muted-foreground" />
                  {t("hoursLabel")}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                {copy.hours}
              </CardContent>
            </Card>

            <Card size="sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <MapPinIcon className="size-4 text-muted-foreground" />
                  {t("addressLabel")}
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-3 text-sm text-muted-foreground">
                <span>{copy.address}</span>
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonVariants({
                    variant: "outline",
                    size: "xs",
                    className: "w-fit gap-1.5",
                  })}
                >
                  <span>{t("openMap")}</span>
                  <ExternalLinkIcon className="size-3" />
                </a>
              </CardContent>
            </Card>

            <Card size="sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <PhoneIcon className="size-4 text-muted-foreground" />
                  {t("phonesLabel")}
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-1.5 text-sm">
                {shared.phones.map((phone) => (
                  <a
                    key={phone}
                    href={`tel:${phone.replace(/\s+/g, "")}`}
                    className="text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {phone}
                  </a>
                ))}
                <a
                  href={`mailto:${shared.email}`}
                  className="mt-1 inline-flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-foreground"
                >
                  <MailIcon className="size-3.5" />
                  <span>{shared.email}</span>
                </a>
              </CardContent>
            </Card>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} {copy.name}
      </footer>
    </div>
  );
}
