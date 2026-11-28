"use client";

import { useState, type ReactNode } from "react";
import {
  Building2Icon,
  GlobeIcon,
  LayoutDashboardIcon,
  LayoutTemplateIcon,
  PanelLeftIcon,
  StoreIcon,
  UsersIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { UserMenu } from "@/components/global-header/UserMenu";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Link, usePathname } from "@/i18n/navigation";
import type { UserType } from "@/modules/auth/roles";
import type { TenantSidebarBusiness } from "@/modules/websites/queries";

interface DashboardShellProps {
  user: {
    name: string;
    email: string;
    userType: UserType;
  } | {
    name: string;
    email: string;
    userType: "businessUser";
    businessSlug: string;
  };
  businesses?: TenantSidebarBusiness[];
  userMenu?: ReactNode;
  children: ReactNode;
}

export function DashboardShell({
  user,
  businesses = [],
  userMenu,
  children,
}: DashboardShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();
  const t = useTranslations("Dashboard");

  const activeBusinessMatch = /^\/dashboard\/b\/([^/]+)/.exec(pathname);
  const activeBusinessId = activeBusinessMatch?.[1] ?? null;
  const activeBusiness =
    businesses.find((b) => b.id === activeBusinessId) ?? null;

  const topNavItems =
    user.userType === "businessUser"
      ? [
          {
            href: `/s/${user.businessSlug}/dashboard`,
            label: t("nav.overview"),
            icon: LayoutDashboardIcon,
          },
        ]
      : [
          {
            href: "/dashboard",
            label: t("nav.overview"),
            icon: LayoutDashboardIcon,
          },
          ...(user.userType === "platformAdmin"
            ? [
                {
                  href: "/dashboard/tenants",
                  label: t("nav.tenants"),
                  icon: Building2Icon,
                },
                {
                  href: "/dashboard/demos",
                  label: t("nav.demos"),
                  icon: LayoutTemplateIcon,
                },
              ]
            : []),
        ];

  const renderNav = (onSelect?: () => void) => (
    <nav aria-label={t("title")} className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        {topNavItems.map((item) => {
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
      </div>

      {user.userType === "tenant" && businesses.length > 0 && (
        <>
          <Separator />
          <div className="flex flex-col gap-1.5">
            <span className="px-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              {t("nav.businesses")}
            </span>

            {businesses.map((biz) => {
              const isSelected = activeBusinessId === biz.id;
              const websiteHref = `/dashboard/b/${biz.id}/website`;
              const usersHref = `/dashboard/b/${biz.id}/users`;

              return (
                <div key={biz.id} className="flex flex-col gap-1">
                  <Button
                    variant={isSelected ? "secondary" : "ghost"}
                    nativeButton={false}
                    className="w-full justify-between gap-2"
                    render={<Link href={websiteHref} onClick={onSelect} />}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <StoreIcon className="size-4 shrink-0" />
                      <span className="truncate font-mono text-xs">
                        {biz.slug}
                      </span>
                    </span>
                    <Badge
                      variant={
                        biz.status === "published" ? "default" : "outline"
                      }
                      className="text-[10px]"
                    >
                      {biz.status === "published"
                        ? t("statusPublishedShort")
                        : t("statusDraftShort")}
                    </Badge>
                  </Button>

                  {isSelected && (
                    <div className="ml-4 flex flex-col gap-0.5 border-l border-border pl-2">
                      <Button
                        variant={
                          pathname === websiteHref ? "secondary" : "ghost"
                        }
                        size="sm"
                        nativeButton={false}
                        className="w-full justify-start gap-2"
                        render={<Link href={websiteHref} onClick={onSelect} />}
                      >
                        <GlobeIcon className="size-3.5" />
                        <span>{t("nav.website")}</span>
                      </Button>
                      <Button
                        variant={pathname === usersHref ? "secondary" : "ghost"}
                        size="sm"
                        nativeButton={false}
                        className="w-full justify-start gap-2"
                        render={<Link href={usersHref} onClick={onSelect} />}
                      >
                        <UsersIcon className="size-3.5" />
                        <span>{t("nav.users")}</span>
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </nav>
  );

  return (
    <div
      data-user-type={user.userType}
      className="flex flex-1 bg-(--dashboard-bg) transition-colors"
    >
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
            {user.userType === "businessUser" ? (
              <>
                <span className="text-muted-foreground">/</span>
                <Badge variant="secondary" className="font-mono text-xs">
                  {user.businessSlug}
                </Badge>
              </>
            ) : activeBusiness ? (
              <>
                <span className="text-muted-foreground">/</span>
                <Badge variant="secondary" className="font-mono text-xs">
                  {activeBusiness.slug}
                </Badge>
              </>
            ) : null}
          </div>

          {userMenu ??
            (user.userType === "businessUser" ? null : (
              <UserMenu showNavigation={false} />
            ))}
        </div>

        <div className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">
          {children}
        </div>
      </div>
    </div>
  );
}
