import { Suspense, type ReactNode } from "react";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { UserMenu } from "@/components/global-header/UserMenu";
import { routing, type AppLocale } from "@/i18n/routing";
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

  const [t, requestHeaders] = await Promise.all([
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
  const protocol = process.env.NODE_ENV === "development" ? "http" : "https";
  const businessOrigin = rootDomain
    ? `${protocol}://${site.slug}.${rootDomain}`
    : null;
  const canAuthenticate = !site.isTemplate;

  return (
    <>
      <WebsiteHeader
        brandShort={copy.brandShort}
        labels={{
          spaces: t("navSpaces"),
          menu: t("navMenu"),
          contact: t("navContact"),
        }}
        authHref={
          !canAuthenticate || isTenantSubdomain
            ? undefined
            : businessOrigin
              ? `${businessOrigin}${localePrefix}/signin`
              : undefined
        }
        authLabel={
          !canAuthenticate || isTenantSubdomain ? undefined : t("signIn")
        }
        authContent={
          canAuthenticate && isTenantSubdomain ? (
            <UserMenu dashboardHref="/dashboard" signInHref="/signin" />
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
