"use client";

import { MenuIcon } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Link } from "@/i18n/navigation";
import { useUiStore } from "@/stores/ui-store";
import type { NavItem } from "./types";

interface MobileNavProps {
  brandLabel: string;
  navItems: readonly NavItem[];
  menuLabel?: string;
}

export function MobileNav({
  brandLabel,
  navItems,
  menuLabel = "Open navigation menu",
}: MobileNavProps) {
  const { mobileNavOpen, setMobileNavOpen, closeMobileNav } = useUiStore(
    useShallow((state) => ({
      mobileNavOpen: state.mobileNavOpen,
      setMobileNavOpen: state.setMobileNavOpen,
      closeMobileNav: state.closeMobileNav,
    }))
  );

  if (navItems.length === 0) return null;

  return (
    <div className="md:hidden">
      <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <SheetTrigger
          render={
            <Button variant="ghost" size="icon-sm" aria-label={menuLabel} />
          }
        >
          <MenuIcon />
        </SheetTrigger>

        <SheetContent side="right">
          <SheetHeader>
            <SheetTitle>{brandLabel}</SheetTitle>
          </SheetHeader>

          <nav aria-label="Mobile navigation" className="px-4">
            <ul className="flex flex-col gap-1">
              {navItems.map((item) => (
                <li key={item.href}>
                  {item.external ? (
                    <Button
                      variant="ghost"
                      nativeButton={false}
                      className="w-full justify-start"
                      render={
                        <a
                          href={item.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={closeMobileNav}
                        />
                      }
                    >
                      {item.label}
                    </Button>
                  ) : (
                    <Button
                      variant="ghost"
                      nativeButton={false}
                      className="w-full justify-start"
                      render={
                        <Link href={item.href} onClick={closeMobileNav} />
                      }
                    >
                      {item.label}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        </SheetContent>
      </Sheet>
    </div>
  );
}
