"use client";

import { useState, type ReactNode } from "react";
import {
  LayoutDashboardIcon,
  PanelLeftIcon,
  UserIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Link, usePathname } from "@/i18n/navigation";
import type { UserRole, UserType } from "@/modules/auth/roles";

interface DashboardShellProps {
  user: {
    name: string;
    email: string;
    userType: UserType;
    role: UserRole;
  };
  children: ReactNode;
}

export function DashboardShell({ user, children }: DashboardShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();
  const t = useTranslations("Dashboard");
  const tTypes = useTranslations("UserTypes");
  const tRoles = useTranslations("UserRoles");

  const navItems = [
    {
      href: "/dashboard",
      label: t("nav.overview"),
      icon: LayoutDashboardIcon,
    },
    {
      href: "/profile",
      label: t("nav.profile"),
      icon: UserIcon,
    },
  ] as const;

  const renderNav = (onSelect?: () => void) => (
    <nav aria-label={t("title")} className="flex flex-col gap-1">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = pathname === item.href;

        return (
          <Button
            key={item.href}
            variant={isActive ? "secondary" : "ghost"}
            nativeButton={false}
            className="w-full justify-start gap-2"
            render={<Link href={item.href} onClick={onSelect} />}
          >
            <Icon className="size-4" />
            <span>{item.label}</span>
          </Button>
        );
      })}
    </nav>
  );

  return (
    <div className="flex flex-1 bg-background">
      {/* Desktop Left Sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-border bg-card/40 md:flex md:flex-col">
        <div className="sticky top-14 flex flex-col gap-4 p-4">
          <div className="flex flex-col gap-1 px-2">
            <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {t("workspaceLabel")}
            </span>
            <span className="truncate text-sm font-semibold text-foreground">
              {user.name}
            </span>
          </div>
          {renderNav()}
        </div>
      </aside>

      {/* Main Column with Dashboard Sub-Header */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-12 items-center justify-between gap-4 border-b border-border bg-background/80 px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <div className="md:hidden">
              <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
                <SheetTrigger
                  render={
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t("toggleSidebar")}
                    />
                  }
                >
                  <PanelLeftIcon className="size-4" />
                </SheetTrigger>
                <SheetContent side="left" className="w-64">
                  <SheetHeader>
                    <SheetTitle>{t("title")}</SheetTitle>
                  </SheetHeader>
                  <div className="px-4">
                    {renderNav(() => setSidebarOpen(false))}
                  </div>
                </SheetContent>
              </Sheet>
            </div>
            <span className="text-sm font-semibold text-foreground">
              {t("title")}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <Badge variant="secondary" className="text-[11px]">
              {tTypes(user.userType)}
            </Badge>
            <Badge variant="outline" className="text-[11px]">
              {tRoles(user.role)}
            </Badge>
          </div>
        </div>

        <div className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">
          {children}
        </div>
      </div>
    </div>
  );
}
