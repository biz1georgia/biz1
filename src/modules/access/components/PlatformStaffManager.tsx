"use client";

import { useState, useTransition } from "react";
import {
  ChevronDownIcon,
  ClockIcon,
  KeyRoundIcon,
  Link2Icon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
  Trash2Icon,
  UserPlusIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { useStaffDraftStore } from "@/stores/staff-draft-store";
import {
  removeStaffAction,
  revokeStaffInvitationAction,
  updateStaffRoleAction,
} from "../staff-actions";
import type {
  PendingInvitationRow,
  PlatformStaffRow,
  StaffRoleOption,
} from "../staff-types";
import { AddStaffDialog, type ProvisionMethod } from "./AddStaffDialog";

interface PlatformStaffManagerProps {
  staff: PlatformStaffRow[];
  roles: StaffRoleOption[];
  invitations: PendingInvitationRow[];
}

export function PlatformStaffManager({
  staff,
  roles,
  invitations,
}: PlatformStaffManagerProps) {
  const t = useTranslations("Staff");
  const router = useRouter();
  const pathname = usePathname();
  const storedDraft = useStaffDraftStore((s) => s.draft);
  const clearDraft = useStaffDraftStore((s) => s.clearDraft);
  const matchingDraft =
    storedDraft &&
    storedDraft.returnPath === pathname &&
    storedDraft.readyToReopen
      ? storedDraft
      : null;

  const [isPending, startTransition] = useTransition();
  const [dialogOpen, setDialogOpen] = useState(Boolean(matchingDraft));
  const [dialogMethod, setDialogMethod] = useState<ProvisionMethod>(
    matchingDraft?.method ?? "direct"
  );
  const [activeDraft, setActiveDraft] = useState(matchingDraft);
  const [dialogSession, setDialogSession] = useState(0);

  const openDialog = (method: ProvisionMethod) => {
    clearDraft();
    setActiveDraft(null);
    setDialogMethod(method);
    setDialogSession((prev) => prev + 1);
    setDialogOpen(true);
  };

  const handleUpdateRole = (userId: string, roleId: string) => {
    startTransition(async () => {
      const res = await updateStaffRoleAction({
        scope: "platform",
        userId,
        roleId,
      });
      if (!res.ok) {
        toast.error(t(`errors.${res.error}`, { defaultValue: t("errors.generic") }));
        return;
      }
      toast.success(t("roleUpdatedSuccess"));
      router.refresh();
    });
  };

  const handleRemoveStaff = (userId: string) => {
    startTransition(async () => {
      const res = await removeStaffAction({
        scope: "platform",
        userId,
      });
      if (!res.ok) {
        toast.error(t(`errors.${res.error}`, { defaultValue: t("errors.generic") }));
        return;
      }
      toast.success(t("staffRemovedSuccess"));
      router.refresh();
    });
  };

  const handleRevokeInvite = (invitationId: string) => {
    startTransition(async () => {
      const res = await revokeStaffInvitationAction(invitationId);
      if (!res.ok) {
        toast.error(t(`errors.${res.error}`, { defaultValue: t("errors.generic") }));
        return;
      }
      toast.success(t("inviteRevokedSuccess"));
      router.refresh();
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            {t("platformStaffTitle")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("platformStaffDescription")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            nativeButton={false}
            className="gap-1.5"
            render={<Link href="/dashboard/p/roles?scope=platform" />}
          >
            <SlidersHorizontalIcon className="size-4" />
            <span>{t("managePlatformRoles")}</span>
          </Button>
          <Button
            type="button"
            size="sm"
            className="gap-1.5"
            onClick={() => openDialog("direct")}
          >
            <UserPlusIcon className="size-4" />
            <span>{t("addUserButton")}</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={() => openDialog("invite")}
          >
            <Link2Icon className="size-4" />
            <span>{t("inviteViaLinkButton")}</span>
          </Button>
        </div>
      </div>

      {roles.length === 0 && (
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4 text-sm text-muted-foreground">
            <span>{t("createPlatformRoleFirstHint")}</span>
            <Button
              variant="outline"
              size="xs"
              nativeButton={false}
              render={<Link href="/dashboard/p/roles?scope=platform" />}
            >
              {t("managePlatformRoles")}
            </Button>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="staff" className="flex flex-col gap-4">
        <TabsList className="w-fit">
          <TabsTrigger value="staff">
            {t("tabPlatformStaff", { count: staff.length })}
          </TabsTrigger>
          <TabsTrigger value="invitations">
            {t("tabInvitations", { count: invitations.length })}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="staff" className="mt-0 flex flex-col gap-3">
          {staff.map((member) => (
            <Card key={member.userId} size="sm">
              <CardContent className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex min-w-0 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-foreground">
                      {member.name}
                    </span>
                    {member.isSuperAdmin && (
                      <Badge variant="default" className="gap-1 text-[11px]">
                        <ShieldCheckIcon className="size-3" />
                        {t("superAdminBadge")}
                      </Badge>
                    )}
                    {member.mustChangePassword && (
                      <Badge variant="outline" className="gap-1 text-[11px]">
                        <KeyRoundIcon className="size-3" />
                        {t("otpPendingBadge")}
                      </Badge>
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {member.email}
                  </span>
                </div>

                {!member.isSuperAdmin && (
                  <div className="flex items-center gap-2">
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            disabled={isPending}
                            className="gap-1.5"
                          />
                        }
                      >
                        <span>{member.roleName ?? t("noRole")}</span>
                        <ChevronDownIcon className="size-3.5 text-muted-foreground" />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {roles.map((r) => (
                          <DropdownMenuItem
                            key={r.id}
                            onClick={() => handleUpdateRole(member.userId, r.id)}
                          >
                            {r.name}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>

                    <Button
                      type="button"
                      variant="destructive"
                      size="icon-xs"
                      aria-label={t("removeStaff")}
                      disabled={isPending}
                      onClick={() => handleRemoveStaff(member.userId)}
                    >
                      <Trash2Icon className="size-3.5" />
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="invitations" className="mt-0 flex flex-col gap-3">
          {invitations.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                {t("emptyInvitations")}
              </CardContent>
            </Card>
          ) : (
            invitations.map((inv) => (
              <Card key={inv.id} size="sm">
                <CardContent className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-foreground">
                        {inv.email}
                      </span>
                      <Badge variant="secondary" className="text-[11px]">
                        {inv.roleName}
                      </Badge>
                    </div>
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <ClockIcon className="size-3" />
                      {t("expiresAtLabel", {
                        date: new Date(inv.expiresAt).toLocaleDateString(),
                      })}
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    disabled={isPending}
                    onClick={() => handleRevokeInvite(inv.id)}
                    className="text-destructive"
                  >
                    {t("revokeInvite")}
                  </Button>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>

      <AddStaffDialog
        key={`${dialogSession}:${activeDraft?.createdRoleId ?? ""}`}
        open={dialogOpen}
        onOpenChange={(next) => {
          setDialogOpen(next);
          if (!next) setActiveDraft(null);
        }}
        initialMethod={dialogMethod}
        initialDraft={activeDraft}
        contextMode="platform"
        platformRoles={roles}
      />
    </div>
  );
}
