"use client";

import { CheckIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { usePathname, useRouter } from "@/i18n/navigation";
import { LOCALE_META, routing, type AppLocale } from "@/i18n/routing";

function LocaleFlag({ locale }: { locale: AppLocale }) {
  switch (locale) {
    case "ka":
      return (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 16"
          className="h-3.5 w-5 shrink-0 rounded-[2px] ring-1 ring-border/60"
        >
          <rect width="24" height="16" fill="#fff" />
          <path d="M10.5 0h3v16h-3zM0 6.5h24v3H0z" fill="#e8112d" />
          <path
            d="M4.5 2.2h1v3h-1zM3.5 3.2h3v1h-3zM18.5 2.2h1v3h-1zM17.5 3.2h3v1h-3zM4.5 10.8h1v3h-1zM3.5 11.8h3v1h-3zM18.5 10.8h1v3h-1zM17.5 11.8h3v1h-3z"
            fill="#e8112d"
          />
        </svg>
      );
    case "en":
      return (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 16"
          className="h-3.5 w-5 shrink-0 rounded-[2px] ring-1 ring-border/60"
        >
          <rect width="24" height="16" fill="#012169" />
          <path
            d="M0 0l24 16M24 0L0 16"
            stroke="#fff"
            strokeWidth="3"
          />
          <path
            d="M0 0l24 16M24 0L0 16"
            stroke="#c8102e"
            strokeWidth="1.5"
          />
          <path d="M12 0v16M0 8h24" stroke="#fff" strokeWidth="5" />
          <path d="M12 0v16M0 8h24" stroke="#c8102e" strokeWidth="2.8" />
        </svg>
      );
    case "ru":
      return (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 16"
          className="h-3.5 w-5 shrink-0 rounded-[2px] ring-1 ring-border/60"
        >
          <rect width="24" height="5.34" y="0" fill="#fff" />
          <rect width="24" height="5.34" y="5.33" fill="#0039a6" />
          <rect width="24" height="5.34" y="10.66" fill="#d52b1e" />
        </svg>
      );
  }
}

export function LanguageSwitcher() {
  const locale = useLocale() as AppLocale;
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations("Nav");

  const handleSelect = (nextLocale: AppLocale) => {
    if (nextLocale === locale) return;
    router.replace(pathname, { locale: nextLocale });
  };

  const activeMeta = LOCALE_META[locale] ?? LOCALE_META[routing.defaultLocale];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="sm"
            aria-label={t("languageLabel")}
            className="gap-1.5 px-2"
          />
        }
      >
        <LocaleFlag locale={locale} />
        <span className="text-xs font-medium">{activeMeta.code}</span>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end">
        {routing.locales.map((item) => (
          <DropdownMenuItem
            key={item}
            onClick={() => handleSelect(item)}
            className="flex items-center justify-between gap-2"
          >
            <span className="flex items-center gap-2">
              <LocaleFlag locale={item} />
              <span>{LOCALE_META[item].name}</span>
            </span>
            {item === locale && <CheckIcon className="size-3.5" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
