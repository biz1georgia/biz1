import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getHostSession } from "@/modules/access/session";
import { SignInForm } from "@/modules/auth/components/SignInForm";
import { getBusinessAuthSite } from "@/modules/auth/business-site";
import { getRootProtocol } from "@/modules/auth/host";
import { getRootHost } from "@/modules/auth/request-context";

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

async function BusinessSignInContent({
  locale,
  businessSlug,
}: {
  locale: string;
  businessSlug: string;
}) {
  const site = await getBusinessAuthSite(businessSlug);
  if (!site) {
    notFound();
  }

  if (await getHostSession()) {
    redirect({ href: "/dashboard", locale });
  }

  const rootHost = getRootHost();
  if (!rootHost) {
    throw new Error("NEXT_PUBLIC_ROOT_DOMAIN must be configured for authentication.");
  }
  const protocol = getRootProtocol(
    rootHost,
    process.env.NODE_ENV === "development"
  );
  const rootUrl = `${protocol}://${rootHost}`;
  const localePath = locale === routing.defaultLocale ? "" : `/${locale}`;
  const forgotPasswordHref = new URL(
    `${localePath}/forgot-password`,
    rootUrl
  ).toString();

  return (
    <main className="flex flex-1 items-center justify-center bg-background px-4 py-10">
      <SignInForm
        googleEnabled={false}
        businessSlug={site.slug}
        forgotPasswordHref={forgotPasswordHref}
      />
    </main>
  );
}

export default async function BusinessLoginPage({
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
      <BusinessSignInContent locale={locale} businessSlug={businessSlug} />
    </Suspense>
  );
}
