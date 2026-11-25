import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { MobileNav } from "./MobileNav";
import { ThemeToggle } from "./ThemeToggle";
import { UserMenu } from "./UserMenu";
import type { GlobalHeaderProps } from "./types";

const DEFAULT_BRAND = {
  label: "AppTemplate",
  href: "/",
};

export function GlobalHeader({
  brand = DEFAULT_BRAND,
  navItems = [],
  actions,
  sticky = true,
  showLanguageSwitcher = true,
  showThemeToggle = true,
  showUserMenu = true,
  menuLabel,
}: GlobalHeaderProps) {
  const brandHref = brand.href ?? "/";

  return (
    <header
      className={`${
        sticky ? "sticky top-0 z-40" : "relative"
      } w-full border-b border-border bg-background/80 backdrop-blur-md`}
    >
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href={brandHref}
          className="text-base font-semibold tracking-tight text-foreground transition-opacity hover:opacity-80"
        >
          {brand.label}
        </Link>

        {navItems.length > 0 && (
          <nav aria-label="Main navigation" className="hidden md:block">
            <ul className="flex items-center gap-1">
              {navItems.map((item) => (
                <li key={item.href}>
                  {item.external ? (
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={buttonVariants({ variant: "ghost", size: "sm" })}
                    >
                      {item.label}
                    </a>
                  ) : (
                    <Link
                      href={item.href}
                      className={buttonVariants({ variant: "ghost", size: "sm" })}
                    >
                      {item.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        )}

        <div className="flex items-center gap-2">
          {showLanguageSwitcher && <LanguageSwitcher />}
          {showThemeToggle && <ThemeToggle />}
          {actions}
          <MobileNav
            brandLabel={brand.label}
            navItems={navItems}
            menuLabel={menuLabel}
          />
          {showUserMenu && <UserMenu />}
        </div>
      </div>
    </header>
  );
}
