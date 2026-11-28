"use client";

import {
  LayoutDashboardIcon,
  LogOutIcon,
  UserIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useRouter } from "@/i18n/navigation";
import { businessUserSignOutAction } from "../actions";
import type { BusinessUserSessionViewer } from "../session";

interface BusinessUserMenuProps {
  user: BusinessUserSessionViewer;
  dashboardHref: string;
  signInHref: string;
}

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export function BusinessUserMenu({
  user,
  dashboardHref,
  signInHref,
}: BusinessUserMenuProps) {
  const router = useRouter();
  const t = useTranslations("BusinessDashboard");
  const tUserMenu = useTranslations("UserMenu");

  const handleSignOut = async () => {
    const result = await businessUserSignOutAction();
    if (!result.ok) {
      toast.error(t("signOutError"));
      return;
    }

    toast.success(tUserMenu("signedOut"));
    router.push(signInHref);
    router.refresh();
  };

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
          <AvatarFallback className="text-xs font-medium">
            {getInitials(user.name) || <UserIcon className="size-3.5" />}
          </AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-64 p-1.5">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex flex-col gap-2.5 p-2 font-normal">
            <Badge variant="secondary" className="w-fit text-[11px]">
              {user.type === "staff" ? t("staff") : t("customer")}
            </Badge>

            <div className="flex items-center gap-2.5">
              <Avatar size="default">
                <AvatarFallback className="text-xs font-medium">
                  {getInitials(user.name) || <UserIcon className="size-4" />}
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
          onClick={() => router.push(dashboardHref)}
          className="flex items-center gap-2"
        >
          <LayoutDashboardIcon className="size-4" />
          <span>{t("dashboard")}</span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onClick={handleSignOut}
          className="flex items-center gap-2"
        >
          <LogOutIcon className="size-4" />
          <span>{tUserMenu("signOut")}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
