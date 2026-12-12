import { Suspense } from "react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { routing, type AppLocale } from "@/i18n/routing";
import { AiChatWidget } from "@/modules/ai-assistant/components/AiChatWidget";
import { RestaurantBookingSection } from "@/modules/booking/components/RestaurantBookingSection";
import { isPluginActiveOnSite, listBusinessPlugins } from "@/modules/plugins";
import {
  DRAFT_PREVIEW_COOKIE,
  DRAFT_SUBDOMAIN_SUFFIX,
  getDraftWebsiteBySlug,
  getPublishedWebsiteBySlug,
} from "@/modules/websites";
import { RestaurantSite } from "@/modules/websites/components/RestaurantSite";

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
  const showBooking =
    Boolean(bookingPlugin) && isPluginActiveOnSite(bookingPlugin!, "live");
  const showAi = Boolean(aiPlugin) && isPluginActiveOnSite(aiPlugin!, "live");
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
