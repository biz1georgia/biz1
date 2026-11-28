import { Suspense, type ReactNode } from "react";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing, type AppLocale } from "@/i18n/routing";
import { getBusinessUserSession } from "@/modules/business-users";
import { BusinessUserMenu } from "@/modules/business-users/components/BusinessUserMenu";
import {
  DRAFT_SUBDOMAIN_SUFFIX,
  getBusinessWebsiteHeaderBySlug,
} from "@/modules/websites";
import { WebsiteHeader } from "@/modules/websites/components/WebsiteHeader";

export const instant = false;

async function TenantGlobalLayout({
  locale,
  tenant,
  children,
}: {
  locale: AppLocale;
  tenant: string;
  children: ReactNode;
}) {
  if (tenant.endsWith(DRAFT_SUBDOMAIN_SUFFIX)) {
    return children;
  }

  const site = await getBusinessWebsiteHeaderBySlug(tenant);
  if (!site) {
    notFound();
  }

  const [viewer, t, requestHeaders] = await Promise.all([
    getBusinessUserSession(),
    getTranslations({ locale, namespace: "RestaurantSite" }),
    headers(),
  ]);
  const copy = site.content.languages[locale];
  const host = requestHeaders.get("host")?.split(":")[0].toLowerCase();
  const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN?.trim().toLowerCase();
  const isTenantSubdomain =
    host === `${site.slug}.localhost` ||
    (rootDomain && host === `${site.slug}.${rootDomain}`);
  const routeBase = isTenantSubdomain ? "" : `/s/${site.slug}`;
  const localePrefix = locale === routing.defaultLocale ? "" : `/${locale}`;
  const publicSiteHref = `${localePrefix}${routeBase}` || "/";
  const signInHref =
    `${publicSiteHref === "/" ? "" : publicSiteHref}/signin` || "/signin";
  const dashboardHref = `${routeBase}/dashboard` || "/dashboard";
  const businessSignInHref = `${routeBase}/signin` || "/signin";
  const activeViewer = viewer?.businessId === site.id ? viewer : null;

  return (
    <>
      <WebsiteHeader
        brandShort={copy.brandShort}
        labels={{
          spaces: t("navSpaces"),
          menu: t("navMenu"),
          contact: t("navContact"),
        }}
        authHref={activeViewer ? undefined : signInHref}
        authLabel={activeViewer ? undefined : t("signIn")}
        authContent={
          activeViewer ? (
            <BusinessUserMenu
              user={activeViewer}
              dashboardHref={dashboardHref}
              signInHref={businessSignInHref}
            />
          ) : undefined
        }
        brandHref={publicSiteHref}
        sectionHrefBase={publicSiteHref}
      />
      <div className="flex flex-1 flex-col">{children}</div>
    </>
  );
}

export default async function TenantLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string; tenant: string }>;
}) {
  const { locale, tenant } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "RestaurantSite" });

  return (
    <Suspense
      fallback={
        <WebsiteHeader
          brandShort={tenant}
          labels={{
            spaces: t("navSpaces"),
            menu: t("navMenu"),
            contact: t("navContact"),
          }}
        />
      }
    >
      <TenantGlobalLayout locale={locale} tenant={tenant}>
        {children}
      </TenantGlobalLayout>
    </Suspense>
  );
}
