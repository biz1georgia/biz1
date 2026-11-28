import { Suspense } from "react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { routing, type AppLocale } from "@/i18n/routing";
import { getCurrentSession } from "@/modules/auth";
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
  params: Promise<{ locale: string; tenant: string }>;
}): Promise<Metadata> {
  const { locale, tenant } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  if (tenant.endsWith(DRAFT_SUBDOMAIN_SUFFIX)) return {};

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
  if (tenant.endsWith(DRAFT_SUBDOMAIN_SUFFIX)) {
    const realSlug = tenant.slice(0, -DRAFT_SUBDOMAIN_SUFFIX.length);
    const [cookieStore, session] = await Promise.all([
      cookies(),
      getCurrentSession(),
    ]);
    const previewToken = cookieStore.get(DRAFT_PREVIEW_COOKIE)?.value ?? null;
    const site = await getDraftWebsiteBySlug(realSlug, {
      viewer: session?.user ?? null,
      previewToken,
    });
    if (!site) {
      notFound();
    }

    return (
      <RestaurantSite
        content={site.content}
        locale={locale}
        mode="public"
        isDraftPreview
      />
    );
  }

  const site = await getPublishedWebsiteBySlug(tenant);
  if (!site) {
    notFound();
  }

  const localePath = locale === "ka" ? "" : `/${locale}`;

  return (
    <RestaurantSite
      content={site.content}
      locale={locale}
      mode="public"
      authHref={`${localePath}/signin`}
    />
  );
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
