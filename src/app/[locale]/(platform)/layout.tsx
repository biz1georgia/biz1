import type { ReactNode } from "react";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { GlobalHeader } from "@/components/global-header";
import { SITE_BRAND } from "@/config/navigation";
import { routing } from "@/i18n/routing";

export default async function PlatformLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const resolvedLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;
  setRequestLocale(resolvedLocale);

  const tNav = await getTranslations({
    locale: resolvedLocale,
    namespace: "Nav",
  });
  const navItems = [
    { label: tNav("home"), href: "/" },
    { label: tNav("about"), href: "/about" },
    { label: tNav("contact"), href: "/contact" },
  ];

  return (
    <>
      <GlobalHeader
        brand={SITE_BRAND}
        navItems={navItems}
        menuLabel={tNav("openMenu")}
      />
      <main className="flex flex-1 flex-col">{children}</main>
    </>
  );
}
