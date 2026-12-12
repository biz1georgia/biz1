import type { ReactNode } from "react";
import { LanguageSwitcher } from "@/components/global-header/LanguageSwitcher";
import { ThemeToggle } from "@/components/global-header/ThemeToggle";
import { buttonVariants } from "@/components/ui/button";
import { WebsiteHomeButton } from "./WebsiteHomeButton";

interface WebsiteHeaderProps {
  brandShort: string;
  labels?: {
    spaces: string;
    menu: string;
    booking?: string;
    contact: string;
  };
  authHref?: string;
  authLabel?: string;
  authContent?: ReactNode;
  brandHref?: string;
  sectionHrefBase?: string;
}

export function WebsiteHeader({
  brandShort,
  labels,
  authHref,
  authLabel,
  authContent,
  brandHref,
  sectionHrefBase,
}: WebsiteHeaderProps) {
  const sectionHref = (section: string) =>
    sectionHrefBase ? `${sectionHrefBase}#${section}` : `#${section}`;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <a
          href={brandHref ?? "#top"}
          className="text-base font-semibold tracking-tight text-foreground transition-opacity hover:opacity-80"
        >
          {brandShort}
        </a>

        {labels && (
          <nav aria-label="Site navigation" className="hidden md:block">
            <ul className="flex items-center gap-1">
              <li>
                <WebsiteHomeButton />
              </li>
              <li>
                <a
                  href={sectionHref("spaces")}
                  className={buttonVariants({ variant: "ghost", size: "sm" })}
                >
                  {labels.spaces}
                </a>
              </li>
              <li>
                <a
                  href={sectionHref("menu")}
                  className={buttonVariants({ variant: "ghost", size: "sm" })}
                >
                  {labels.menu}
                </a>
              </li>
              {labels.booking && (
                <li>
                  <a
                    href={sectionHref("booking")}
                    className={buttonVariants({ variant: "ghost", size: "sm" })}
                  >
                    {labels.booking}
                  </a>
                </li>
              )}
              <li>
                <a
                  href={sectionHref("contact")}
                  className={buttonVariants({ variant: "ghost", size: "sm" })}
                >
                  {labels.contact}
                </a>
              </li>
            </ul>
          </nav>
        )}

        <div className="flex items-center gap-1.5">
          <WebsiteHomeButton className="md:hidden" />
          {labels?.booking && (
            <a
              href={sectionHref("booking")}
              className={buttonVariants({
                variant: "outline",
                size: "sm",
                className: "md:hidden",
              })}
            >
              {labels.booking}
            </a>
          )}
          {authContent ??
            (authHref && authLabel ? (
              <a
                href={authHref}
                className={buttonVariants({ variant: "default", size: "sm" })}
              >
                {authLabel}
              </a>
            ) : null)}
          <LanguageSwitcher />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
