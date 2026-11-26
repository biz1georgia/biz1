import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { routing, type AppLocale } from "@/i18n/routing";
import { getPublishedWebsiteBySlug } from "@/modules/websites";
import { RestaurantSite } from "@/modules/websites/components/RestaurantSite";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; tenant: string }>;
}): Promise<Metadata> {
  const { locale, tenant } = await params;
  if (!hasLocale(routing.locales, locale)) return {};

  const site = await getPublishedWebsiteBySlug(tenant);
  if (!site) return {};

  const copy = site.content.languages[locale] ?? site.content.languages.ka;
  return {
    title: copy.name,
    description: copy.subtitle,
  };
}

async function TenantSiteContent({
  locale,
  tenant,
}: {
  locale: AppLocale;
  tenant: string;
}) {
  const site = await getPublishedWebsiteBySlug(tenant);
  if (!site) {
    notFound();
  }

  return <RestaurantSite content={site.content} locale={locale} mode="public" />;
}

export default async function TenantPage({
  params,
}: {
  params: Promise<{ locale: string; tenant: string }>;
}) {
  const { locale, tenant } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);

  return (
    <Suspense fallback={null}>
      <TenantSiteContent locale={locale} tenant={tenant} />
    </Suspense>
  );
}
