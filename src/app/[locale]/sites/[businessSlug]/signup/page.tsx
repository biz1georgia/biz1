import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getHostSession } from "@/modules/access/session";
import { getBusinessAuthSite } from "@/modules/auth/business-site";
import { SignUpForm } from "@/modules/auth/components/SignUpForm";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; businessSlug: string }>;
}): Promise<Metadata> {
  const { locale, businessSlug } = await params;
  if (!hasLocale(routing.locales, locale)) return {};

  const site = await getBusinessAuthSite(businessSlug);
  if (!site) return {};

  const copy = site.content.languages[locale] ?? site.content.languages.ka;
  return { title: `${copy.brandShort} — ${businessSlug}` };
}

async function BusinessSignUpContent({
  locale,
  businessSlug,
}: {
  locale: string;
  businessSlug: string;
}) {
  const site = await getBusinessAuthSite(businessSlug);
  if (!site) notFound();

  if (await getHostSession()) {
    redirect({ href: "/dashboard", locale });
  }

  return (
    <main className="flex flex-1 items-center justify-center bg-background px-4 py-10">
      <SignUpForm googleEnabled={false} businessSlug={site.slug} />
    </main>
  );
}

export default async function BusinessSignUpPage({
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
      <BusinessSignUpContent locale={locale} businessSlug={businessSlug} />
    </Suspense>
  );
}
