"use client";

import { useState, type ReactNode } from "react";
import {
  BotIcon,
  Building2Icon,
  CalendarCheck2Icon,
  GlobeIcon,
  LayoutDashboardIcon,
  LayoutTemplateIcon,
  PanelLeftIcon,
  ShieldCheckIcon,
  StoreIcon,
  UserCogIcon,
  UsersIcon,
  UsersRoundIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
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

interface SidebarBusiness {
  id: string;
  slug: string;
  status: "draft" | "published";
  canEditWebsite: boolean;
  canManageStaff: boolean;
}

interface SidebarTenant {
  tenantId: string;
  tenantName: string;
  businesses: SidebarBusiness[];
}

type DashboardShellProps =
  | {
      context: "platform";
      user: { name: string; email: string };
      canReadTenants: boolean;
      canManageTemplates: boolean;
      canManageRoles?: boolean;
      canManagePlatformStaff?: boolean;
      canManageTenantTeam?: boolean;
      tenants: SidebarTenant[];
      children: ReactNode;
    }
  | {
      context: "business";
      user: { name: string; email: string };
      businessSlug: string;
      children: ReactNode;
    };

export function DashboardShell(props: DashboardShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();
  const t = useTranslations("Dashboard");

  const activeBusinessMatch = /^\/dashboard\/b\/([^/]+)/.exec(pathname);
  const activeBusinessId = activeBusinessMatch?.[1] ?? null;
  const activeBusiness =
    props.context === "platform"
      ? props.tenants
          .flatMap((tenant) => tenant.businesses)
          .find((business) => business.id === activeBusinessId) ?? null
      : null;
  const businessRouteBase =
    props.context === "business" &&
    pathname.startsWith(`/sites/${props.businessSlug}/`)
      ? `/sites/${props.businessSlug}`
      : "";

  const topNavItems =
    props.context === "business"
      ? [
          {
            href: `${businessRouteBase}/dashboard` || "/dashboard",
            label: t("nav.overview"),
            icon: LayoutDashboardIcon,
          },
        ]
      : [
          ...(props.tenants.length > 0
            ? [
                {
                  href: "/dashboard/t",
                  label: t("nav.overview"),
                  icon: LayoutDashboardIcon,
                },
              ]
            : []),
          ...(props.canManageTenantTeam
            ? [
                {
                  href: "/dashboard/t/team",
                  label: t("nav.team"),
                  icon: UsersRoundIcon,
                },
              ]
            : []),
          ...(props.canReadTenants
            ? [
                {
                  href: "/dashboard/p/tenants",
                  label: t("nav.tenants"),
                  icon: Building2Icon,
                },
              ]
            : []),
          ...(props.canManageTemplates
            ? [
                {
                  href: "/dashboard/p/demos",
                  label: t("nav.demos"),
                  icon: LayoutTemplateIcon,
                },
              ]
            : []),
          ...(props.canManageRoles
            ? [
                {
                  href: "/dashboard/p/roles",
                  label: t("nav.roles"),
                  icon: ShieldCheckIcon,
                },
              ]
            : []),
          ...(props.canManagePlatformStaff
            ? [
                {
                  href: "/dashboard/p/staff",
                  label: t("nav.platformStaff"),
                  icon: UserCogIcon,
                },
              ]
            : []),
        ];

  const renderNav = (onSelect?: () => void) => (
    <nav aria-label={t("title")} className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        {topNavItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/dashboard" || item.href === "/dashboard/t"
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);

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

      {props.context === "platform" && props.tenants.length > 0 && (
        <>
          <Separator />
          <div className="flex flex-col gap-3">
            {props.tenants.map((tenant) => (
              <div key={tenant.tenantId} className="flex flex-col gap-1.5">
                <span className="px-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  {tenant.tenantName}
                </span>

                {tenant.businesses.map((business) => {
                  const isSelected = activeBusinessId === business.id;
                  const websiteHref = `/dashboard/b/${business.id}/website`;
                  const usersHref = `/dashboard/b/${business.id}/users`;
                  const aiAssistantHref = `/dashboard/b/${business.id}/ai-assistant`;
                  const bookingHref = `/dashboard/b/${business.id}/booking`;
                  const defaultHref = business.canEditWebsite
                    ? websiteHref
                    : business.canManageStaff
                      ? usersHref
                      : null;

                  return (
                    <div key={business.id} className="flex flex-col gap-1">
                      {defaultHref ? (
                        <Button
                          variant={isSelected ? "secondary" : "ghost"}
                          nativeButton={false}
                          className="w-full justify-between gap-2"
                          render={<Link href={defaultHref} onClick={onSelect} />}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <StoreIcon className="size-4 shrink-0" />
                            <span className="truncate font-mono text-xs">
                              {business.slug}
                            </span>
                          </span>
                          <Badge
                            variant={
                              business.status === "published"
                                ? "default"
                                : "outline"
                            }
                            className="text-[10px]"
                          >
                            {business.status === "published"
                              ? t("statusPublishedShort")
                              : t("statusDraftShort")}
                          </Badge>
                        </Button>
                      ) : (
                        <div className="flex items-center justify-between gap-2 px-2 py-2 text-sm text-muted-foreground">
                        <span className="flex min-w-0 items-center gap-2">
                          <StoreIcon className="size-4 shrink-0" />
                          <span className="truncate font-mono text-xs">
                            {business.slug}
                          </span>
                        </span>
                          <Badge variant="outline" className="text-[10px]">
                            {business.status === "published"
                              ? t("statusPublishedShort")
                              : t("statusDraftShort")}
                          </Badge>
                        </div>
                      )}

                      {isSelected && (
                        <div className="ml-4 flex flex-col gap-0.5 border-l border-border pl-2">
                          {business.canEditWebsite && (
                            <Button
                              variant={
                                pathname === websiteHref
                                  ? "secondary"
                                  : "ghost"
                              }
                              size="sm"
                              nativeButton={false}
                              className="w-full justify-start gap-2"
                              render={
                                <Link href={websiteHref} onClick={onSelect} />
                              }
                            >
                              <GlobeIcon className="size-3.5" />
                              <span>{t("nav.website")}</span>
                            </Button>
                          )}
                          {business.canManageStaff && (
                            <Button
                              variant={
                                pathname === usersHref ? "secondary" : "ghost"
                              }
                              size="sm"
                              nativeButton={false}
                              className="w-full justify-start gap-2"
                              render={
                                <Link href={usersHref} onClick={onSelect} />
                              }
                            >
                              <UsersIcon className="size-3.5" />
                              <span>{t("nav.users")}</span>
                            </Button>
                          )}
                          {business.canEditWebsite && (
                            <>
                              <Button
                                variant={
                                  pathname === aiAssistantHref
                                    ? "secondary"
                                    : "ghost"
                                }
                                size="sm"
                                nativeButton={false}
                                className="w-full justify-start gap-2"
                                render={
                                  <Link
                                    href={aiAssistantHref}
                                    onClick={onSelect}
                                  />
                                }
                              >
                                <BotIcon className="size-3.5" />
                                <span>{t("nav.aiAssistant")}</span>
                              </Button>
                              <Button
                                variant={
                                  pathname === bookingHref
                                    ? "secondary"
                                    : "ghost"
                                }
                                size="sm"
                                nativeButton={false}
                                className="w-full justify-start gap-2"
                                render={
                                  <Link href={bookingHref} onClick={onSelect} />
                                }
                              >
                                <CalendarCheck2Icon className="size-3.5" />
                                <span>{t("nav.booking")}</span>
                              </Button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </>
      )}
    </nav>
  );

  return (
    <div
      data-dashboard-context={props.context}
      className="flex flex-1 bg-(--dashboard-bg) transition-colors"
    >
      <aside className="hidden w-60 shrink-0 border-r border-border bg-card/40 md:flex md:flex-col">
        <div className="sticky top-14 flex flex-col gap-4 p-4">
          <div className="flex flex-col gap-1 px-2">
            <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {t("workspaceLabel")}
            </span>
            <span className="truncate text-sm font-semibold text-foreground">
              {props.user.name}
            </span>
          </div>
          {renderNav()}
        </div>
      </aside>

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
            {props.context === "business" ? (
              <>
                <span className="text-muted-foreground">/</span>
                <Badge variant="secondary" className="font-mono text-xs">
                  {props.businessSlug}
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
        </div>

        <div className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">
          {props.children}
        </div>
      </div>
    </div>
  );
}
