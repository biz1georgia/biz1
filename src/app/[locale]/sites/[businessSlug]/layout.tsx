import { Suspense, type ReactNode } from "react";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { UserMenu } from "@/components/global-header/UserMenu";
import { routing, type AppLocale } from "@/i18n/routing";
import { getRootProtocol } from "@/modules/auth/host";
import { isPluginActiveOnSite, listBusinessPlugins } from "@/modules/plugins";
import {
  DRAFT_SUBDOMAIN_SUFFIX,
  getBusinessWebsiteHeaderBySlug,
} from "@/modules/websites";
import { SiteThemeRoot } from "@/modules/themes";
import { WebsiteHeader } from "@/modules/websites/components/WebsiteHeader";

export const instant = false;

async function BusinessSiteGlobalLayout({
  locale,
  businessSlug,
  children,
}: {
  locale: AppLocale;
  businessSlug: string;
  children: ReactNode;
}) {
  const isDraftHost = businessSlug.endsWith(DRAFT_SUBDOMAIN_SUFFIX);
  const resolvedSlug = isDraftHost
    ? businessSlug.slice(0, -DRAFT_SUBDOMAIN_SUFFIX.length)
    : businessSlug;
  const site = await getBusinessWebsiteHeaderBySlug(resolvedSlug);
  if (!site) {
    notFound();
  }

  if (isDraftHost) {
    return (
      <SiteThemeRoot templateKey={site.templateKey} themeKey={site.themeKey}>
        {children}
      </SiteThemeRoot>
    );
  }

  const [t, tTour, requestHeaders, plugins] = await Promise.all([
    getTranslations({ locale, namespace: "RestaurantSite" }),
    getTranslations({ locale, namespace: "TourSite" }),
    headers(),
    listBusinessPlugins(site.id),
  ]);
  const copy = site.content.languages[locale];
  const isToursSite = site.businessTypeId === "private-tours";
  const bookingPlugin = plugins.find((p) => p.pluginKey === "booking");
  const showBooking =
    Boolean(bookingPlugin) && isPluginActiveOnSite(bookingPlugin!, "live");
  const host = requestHeaders.get("host")?.split(":")[0].toLowerCase();
  const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN?.trim().toLowerCase();
  const isBusinessSubdomain =
    host === `${site.slug}.localhost` ||
    (rootDomain && host === `${site.slug}.${rootDomain}`);
  const routeBase = isBusinessSubdomain ? "" : `/sites/${site.slug}`;
  const localePrefix = locale === routing.defaultLocale ? "" : `/${locale}`;
  const publicSiteHref = `${localePrefix}${routeBase}` || "/";
  const protocol = getRootProtocol(
    rootDomain,
    process.env.NODE_ENV === "development"
  );
  const businessOrigin = rootDomain
    ? `${protocol}://${site.slug}.${rootDomain}`
    : null;
  const canAuthenticate = !site.isTemplate;

  return (
    <SiteThemeRoot templateKey={site.templateKey} themeKey={site.themeKey}>
      <WebsiteHeader
        brandShort={copy.brandShort}
        labels={{
          spaces: isToursSite ? tTour("navFleet") : t("navSpaces"),
          menu: isToursSite ? tTour("navTours") : t("navMenu"),
          booking: showBooking
            ? isToursSite
              ? tTour("navBooking")
              : t("navBooking")
            : undefined,
          contact: isToursSite ? tTour("navContact") : t("navContact"),
        }}
        authHref={
          !canAuthenticate || isBusinessSubdomain
            ? undefined
            : businessOrigin
              ? `${businessOrigin}${localePrefix}/signin`
              : undefined
        }
        authLabel={
          !canAuthenticate || isBusinessSubdomain ? undefined : t("signIn")
        }
        authContent={
          canAuthenticate && isBusinessSubdomain ? (
            <UserMenu dashboardHref="/dashboard" signInHref="/signin" />
          ) : undefined
        }
        brandHref={publicSiteHref}
        sectionHrefBase={publicSiteHref}
      />
      <div className="flex flex-1 flex-col">{children}</div>
    </SiteThemeRoot>
  );
}

export default async function BusinessSiteLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string; businessSlug: string }>;
}) {
  const { locale, businessSlug } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "RestaurantSite" });

  return (
    <Suspense
      fallback={
        <WebsiteHeader
          brandShort={businessSlug}
          labels={{
            spaces: t("navSpaces"),
            menu: t("navMenu"),
            contact: t("navContact"),
          }}
        />
      }
    >
      <BusinessSiteGlobalLayout locale={locale} businessSlug={businessSlug}>
        {children}
      </BusinessSiteGlobalLayout>
    </Suspense>
  );
}
