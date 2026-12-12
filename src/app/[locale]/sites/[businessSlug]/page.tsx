import { Suspense } from "react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing, type AppLocale } from "@/i18n/routing";
import { getHostSession } from "@/modules/access/session";
import { AiChatWidget } from "@/modules/ai-assistant/components/AiChatWidget";
import { RestaurantBookingSection } from "@/modules/booking/components/RestaurantBookingSection";
import { isPluginActiveOnSite, listBusinessPlugins } from "@/modules/plugins";
import { TourSite } from "@/modules/tours/components/TourSite";
import { listOccupiedVehicleSlots } from "@/modules/tours/queries";
import { isTourSiteContent } from "@/modules/tours/schemas";
import {
  DRAFT_PREVIEW_COOKIE,
  DRAFT_SUBDOMAIN_SUFFIX,
  getDraftWebsiteBySlug,
  getPublishedWebsiteBySlug,
} from "@/modules/websites";
import { RestaurantSite } from "@/modules/websites/components/RestaurantSite";
import { WebsiteHeader } from "@/modules/websites/components/WebsiteHeader";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; businessSlug: string }>;
}): Promise<Metadata> {
  const { locale, businessSlug } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  if (businessSlug.endsWith(DRAFT_SUBDOMAIN_SUFFIX)) return {};

  const site = await getPublishedWebsiteBySlug(businessSlug);
  if (!site) return {};

  if (isTourSiteContent(site.content)) {
    const copy = site.content.languages[locale] ?? site.content.languages.ka;
    return {
      title: copy.title,
      description: copy.subtitle,
    };
  }

  const copy = site.content.languages[locale] ?? site.content.languages.ka;
  return {
    title: copy.name,
    description: copy.subtitle,
  };
}

async function BusinessSiteContent({
  locale,
  businessSlug,
}: {
  locale: AppLocale;
  businessSlug: string;
}) {
  if (businessSlug.endsWith(DRAFT_SUBDOMAIN_SUFFIX)) {
    const realSlug = businessSlug.slice(0, -DRAFT_SUBDOMAIN_SUFFIX.length);
    const cookieStore = await cookies();
    const previewToken = cookieStore.get(DRAFT_PREVIEW_COOKIE)?.value ?? null;
    const site = await getDraftWebsiteBySlug(realSlug, previewToken);
    if (!site) {
      notFound();
    }

    const plugins = await listBusinessPlugins(site.id);
    const bookingPlugin = plugins.find((p) => p.pluginKey === "booking");
    const aiPlugin = plugins.find((p) => p.pluginKey === "ai_assistant");
    const showBooking =
      Boolean(bookingPlugin) && isPluginActiveOnSite(bookingPlugin!, "draft");
    const showAi =
      Boolean(aiPlugin) && isPluginActiveOnSite(aiPlugin!, "draft");

    if (isTourSiteContent(site.content)) {
      const [tTour, copy] = [
        await getTranslations({ locale, namespace: "TourSite" }),
        site.content.languages[locale] ?? site.content.languages.ka,
      ];

      return (
        <>
          <WebsiteHeader
            brandShort={copy.brandShort}
            labels={{
              spaces: tTour("navFleet"),
              menu: tTour("navTours"),
              booking: showBooking ? tTour("navBooking") : undefined,
              contact: tTour("navContact"),
            }}
          />
          <TourSite
            businessId={site.id}
            content={site.content}
            locale={locale}
            occupiedSlots={[]}
            showBooking={showBooking}
            isDraftPreview
            floatingSlot={
              showAi ? (
                <AiChatWidget
                  businessId={site.id}
                  brandName={copy.brandShort}
                  locale={locale}
                  isDraftPreview
                />
              ) : undefined
            }
          />
        </>
      );
    }

    const copy = site.content.languages[locale] ?? site.content.languages.ka;
    const zones = copy.spaces
      .filter((s) => s.key !== "exterior")
      .map((s) => s.title);

    return (
      <RestaurantSite
        content={site.content}
        locale={locale}
        mode="public"
        isDraftPreview
        bookingSlot={
          showBooking ? (
            <RestaurantBookingSection
              businessId={site.id}
              isDraftPreview
              primaryPhone={site.content.shared.phones[0]}
              zones={zones}
            />
          ) : undefined
        }
        floatingSlot={
          showAi ? (
            <AiChatWidget
              businessId={site.id}
              brandName={copy.brandShort}
              locale={locale}
              isDraftPreview
            />
          ) : undefined
        }
      />
    );
  }

  const site = await getPublishedWebsiteBySlug(businessSlug);
  if (!site) {
    notFound();
  }

  const plugins = await listBusinessPlugins(site.id);
  const bookingPlugin = plugins.find((p) => p.pluginKey === "booking");
  const aiPlugin = plugins.find((p) => p.pluginKey === "ai_assistant");
  const usersPlugin = plugins.find((p) => p.pluginKey === "users");
  const showBooking =
    Boolean(bookingPlugin) && isPluginActiveOnSite(bookingPlugin!, "live");
  const showAi = Boolean(aiPlugin) && isPluginActiveOnSite(aiPlugin!, "live");
  const requireAuthForBooking =
    !site.isTemplate &&
    Boolean(usersPlugin) &&
    isPluginActiveOnSite(usersPlugin!, "live");

  const session = showBooking ? await getHostSession() : null;
  const isSignedInHere = Boolean(
    session &&
      session.context.type === "business" &&
      session.context.businessId === site.id
  );
  const defaultGuestName = isSignedInHere ? (session?.user.name ?? "") : "";

  if (isTourSiteContent(site.content)) {
    const occupiedSlots = showBooking
      ? await listOccupiedVehicleSlots(site.id)
      : [];
    const copy = site.content.languages[locale] ?? site.content.languages.ka;

    return (
      <TourSite
        businessId={site.id}
        content={site.content}
        locale={locale}
        occupiedSlots={occupiedSlots}
        showBooking={showBooking}
        defaultGuestName={defaultGuestName}
        isSignedIn={isSignedInHere}
        requireAuth={requireAuthForBooking}
        floatingSlot={
          showAi ? (
            <AiChatWidget
              businessId={site.id}
              brandName={copy.brandShort}
              locale={locale}
            />
          ) : undefined
        }
      />
    );
  }

  const copy = site.content.languages[locale] ?? site.content.languages.ka;
  const zones = copy.spaces
    .filter((s) => s.key !== "exterior")
    .map((s) => s.title);

  return (
    <RestaurantSite
      content={site.content}
      locale={locale}
      mode="public"
      showHeader={false}
      bookingSlot={
        showBooking ? (
          <RestaurantBookingSection
            businessId={site.id}
            primaryPhone={site.content.shared.phones[0]}
            zones={zones}
            defaultGuestName={defaultGuestName}
            isSignedIn={isSignedInHere}
            requireAuth={requireAuthForBooking}
          />
        ) : undefined
      }
      floatingSlot={
        showAi ? (
          <AiChatWidget
            businessId={site.id}
            brandName={copy.brandShort}
            locale={locale}
          />
        ) : undefined
      }
    />
  );
}

export default async function BusinessSitePage({
  params,
}: {
  params: Promise<{ locale: string; businessSlug: string }>;
}) {
  const { locale, businessSlug } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);

  return (
    <Suspense fallback={null}>
      <BusinessSiteContent locale={locale} businessSlug={businessSlug} />
    </Suspense>
  );
}
