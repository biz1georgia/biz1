"use client";

import { useEffect, useState } from "react";
import {
  LayoutDashboardIcon,
  LogOutIcon,
  UserIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { signOut, useSession } from "@/modules/auth/auth-client";

interface UserMenuProps {
  showNavigation?: boolean;
  dashboardHref?: string;
  signInHref?: string;
}

function getInitials(name?: string | null, email?: string | null): string {
  const source = name?.trim() || email?.trim() || "";
  if (!source) return "";
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

interface AccessSummary {
  userType:
    | "platformAdmin"
    | "tenant"
    | "appUser"
    | "businessStaff"
    | "businessCustomer";
  roleKey: "super_admin" | "owner" | "customer" | null;
  roleName: string | null;
  scopeLabel?: string | null;
}

export function UserMenu({
  showNavigation = true,
  dashboardHref: dashboardHrefProp,
  signInHref = "/signin",
}: UserMenuProps) {
  const { data: session, isPending } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations("UserMenu");
  const tTypes = useTranslations("UserTypes");
  const tRoles = useTranslations("UserRoles");
  const [access, setAccess] = useState<AccessSummary | null>(null);

  const userId = session?.user?.id;

  useEffect(() => {
    if (!userId) return;

    let cancelled = false;
    fetch("/api/access/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { access?: AccessSummary | null } | null) => {
        if (!cancelled) {
          setAccess(data?.access ?? null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAccess(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [userId, pathname]);

  if (isPending) {
    return <Skeleton aria-hidden="true" className="size-7 rounded-full" />;
  }

  if (!session?.user) {
    return (
      <Link href={signInHref} className={buttonVariants({ size: "sm" })}>
        {t("signIn")}
      </Link>
    );
  }

  const user = session.user;
  const initials = getInitials(user.name, user.email);
  const businessSlug = /^\/sites\/([^/]+)/.exec(pathname)?.[1];
  const dashboardHref =
    dashboardHrefProp ??
    (businessSlug ? `/sites/${businessSlug}/dashboard` : "/dashboard");
  const isInsideDashboard =
    pathname === dashboardHref || pathname.startsWith(`${dashboardHref}/`);
  const showDashboardLink = showNavigation && !isInsideDashboard;

  const handleSignOut = async () => {
    await signOut();
    toast.success(t("signedOut"));
    router.push("/");
    router.refresh();
  };

  const roleLabel = access?.roleKey
    ? tRoles(access.roleKey)
    : access?.roleName ?? null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t("accountMenu")}
            className="rounded-full p-0"
          />
        }
      >
        <Avatar size="sm" className="size-7">
          {user.image && <AvatarImage src={user.image} alt={user.name} />}
          <AvatarFallback className="text-xs font-medium">
            {initials || <UserIcon className="size-3.5" />}
          </AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-64 p-1.5">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex flex-col gap-2.5 p-2 font-normal">
            {access && (
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant="secondary" className="text-[11px]">
                  {access.scopeLabel || tTypes(access.userType)}
                </Badge>
                {roleLabel && (
                  <Badge variant="outline" className="text-[11px]">
                    {roleLabel}
                  </Badge>
                )}
              </div>
            )}
            <div className="flex items-center gap-2.5">
              <Avatar size="default">
                {user.image && <AvatarImage src={user.image} alt={user.name} />}
                <AvatarFallback className="text-xs font-medium">
                  {initials || <UserIcon className="size-4" />}
                </AvatarFallback>
              </Avatar>
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-sm font-medium text-foreground">
                  {user.name}
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  {user.email}
                </span>
              </div>
            </div>
          </DropdownMenuLabel>
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          variant="destructive"
          onClick={handleSignOut}
          className="flex items-center gap-2"
        >
          <LogOutIcon className="size-4" />
          <span>{t("signOut")}</span>
        </DropdownMenuItem>

        {showDashboardLink && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem
                onClick={() => router.push(dashboardHref)}
                className="flex items-center gap-2"
              >
                <LayoutDashboardIcon className="size-4" />
                <span>{t("dashboard")}</span>
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
