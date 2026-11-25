"use client";

import {
  CheckIcon,
  MonitorIcon,
  MoonIcon,
  PaletteIcon,
  SunIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { APP_THEMES, type ThemeIconName } from "@/config/themes";

function ThemeIcon({ name }: { name: ThemeIconName }) {
  switch (name) {
    case "sun":
      return <SunIcon className="size-4" />;
    case "moon":
      return <MoonIcon className="size-4" />;
    case "monitor":
      return <MonitorIcon className="size-4" />;
    case "palette":
      return <PaletteIcon className="size-4" />;
  }
}

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const t = useTranslations("Theme");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="ghost" size="icon-sm" aria-label={t("toggle")} />
        }
      >
        <SunIcon className="size-4 scale-100 rotate-0 transition-transform dark:scale-0 dark:-rotate-90" />
        <MoonIcon className="absolute size-4 scale-0 rotate-90 transition-transform dark:scale-100 dark:rotate-0" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end">
        {APP_THEMES.map((option) => (
          <DropdownMenuItem
            key={option.id}
            onClick={() => setTheme(option.id)}
            className="flex items-center justify-between gap-2"
          >
            <span className="flex items-center gap-2">
              <ThemeIcon name={option.icon} />
              <span>{t(option.labelKey)}</span>
            </span>
            {theme === option.id && <CheckIcon className="size-3.5" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
