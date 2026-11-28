import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { getBusinessLoginContext } from "@/modules/business-users";
import { BusinessLoginForm } from "@/modules/business-users/components/BusinessLoginForm";
import { WebsiteHeader } from "@/modules/websites/components/WebsiteHeader";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; tenant: string }>;
}): Promise<Metadata> {
  const { locale, tenant } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const context = await getBusinessLoginContext(tenant);
  if (!context) return {};
  return { title: `${context.brandShort} — ${tenant}` };
}

async function BusinessLoginContent({
  tenant,
}: {
  tenant: string;
}) {
  const context = await getBusinessLoginContext(tenant);
  if (!context) {
    notFound();
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <WebsiteHeader brandShort={context.brandShort} />
      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <BusinessLoginForm slug={context.slug} brandShort={context.brandShort} />
      </main>
    </div>
  );
}

export default async function BusinessLoginPage({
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
      <BusinessLoginContent tenant={tenant} />
    </Suspense>
  );
}