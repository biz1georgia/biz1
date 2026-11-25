import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { GlobalHeader } from "@/components/global-header";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { ACTIVE_FONT_PRESET, fontVariablesClass } from "@/config/fonts";
import { SITE_BRAND } from "@/config/navigation";
import { THEME_IDS } from "@/config/themes";
import { routing } from "@/i18n/routing";
import "../globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    return {};
  }

  const t = await getTranslations({ locale, namespace: "Metadata" });

  return {
    title: t("title"),
    description: t("description"),
  };
}

export default async function LocaleLayout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);

  const tNav = await getTranslations("Nav");
  const navItems = [
    { label: tNav("home"), href: "/" },
    { label: tNav("about"), href: "/about" },
    { label: tNav("contact"), href: "/contact" },
  ];

  return (
    <html
      lang={locale}
      data-font={ACTIVE_FONT_PRESET}
      suppressHydrationWarning
      className={`${fontVariablesClass} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">
        <NextIntlClientProvider>
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            themes={THEME_IDS}
            enableSystem
            disableTransitionOnChange
          >
            <GlobalHeader
              brand={SITE_BRAND}
              navItems={navItems}
              menuLabel={tNav("openMenu")}
            />
            <main className="flex flex-1 flex-col">{children}</main>
            <Toaster richColors closeButton />
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
