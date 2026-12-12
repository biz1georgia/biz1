"use client";

import { useState, useTransition } from "react";
import {
  ChevronDownIcon,
  ClockIcon,
  KeyRoundIcon,
  Link2Icon,
  ShieldCheckIcon,
  StoreIcon,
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
import { usePathname, useRouter } from "@/i18n/navigation";
import { useStaffDraftStore } from "@/stores/staff-draft-store";
import type { PermissionRow, RoleWithPermissions } from "../rbac-types";
import {
  removeStaffAction,
  revokeStaffInvitationAction,
  updateStaffRoleAction,
} from "../staff-actions";
import type {
  BusinessStaffRow,
  PendingInvitationRow,
  StaffBusinessOption,
  StaffRoleOption,
  TenantStaffRow,
} from "../staff-types";
import { AddStaffDialog, type ProvisionMethod } from "./AddStaffDialog";
import { ScopedRolesManager } from "./ScopedRolesManager";

interface TenantTeamManagerProps {
  tenantId: string;
  tenantName: string;
  tenantStaff: TenantStaffRow[];
  businessStaff: BusinessStaffRow[];
  businesses: StaffBusinessOption[];
  tenantRoles: StaffRoleOption[];
  businessRolesByBusinessId: Record<string, StaffRoleOption[]>;
  invitations: PendingInvitationRow[];
  tenantPermissions: PermissionRow[];
  tenantRolesWithPermissions: RoleWithPermissions[];
  locale: string;
}

export function TenantTeamManager({
  tenantId,
  tenantName,
  tenantStaff,
  businessStaff,
  businesses,
  tenantRoles,
  businessRolesByBusinessId,
  invitations,
  tenantPermissions,
  tenantRolesWithPermissions,
  locale,
}: TenantTeamManagerProps) {
  const t = useTranslations("Staff");
  const router = useRouter();
  const pathname = usePathname();
  const storedDraft = useStaffDraftStore((s) => s.draft);
  const markRoleCreated = useStaffDraftStore((s) => s.markRoleCreated);
  const clearDraft = useStaffDraftStore((s) => s.clearDraft);
  const matchingDraft =
    storedDraft &&
    storedDraft.returnPath === pathname &&
    storedDraft.readyToReopen
      ? storedDraft
      : null;

  const [isPending, startTransition] = useTransition();
  const [activeTab, setActiveTab] = useState("tenant-staff");
  const [rolesCreateKey, setRolesCreateKey] = useState(0);
  const [autoOpenRoleCreate, setAutoOpenRoleCreate] = useState(false);
  const [localTenantRoles, setLocalTenantRoles] =
    useState<StaffRoleOption[]>(tenantRoles);
  const [dialogOpen, setDialogOpen] = useState(Boolean(matchingDraft));
  const [dialogMethod, setDialogMethod] = useState<ProvisionMethod>(
    matchingDraft?.method ?? "direct"
  );
  const [activeDraft, setActiveDraft] = useState(matchingDraft);
  const [dialogSession, setDialogSession] = useState(0);

  const mergedTenantRoles =
    tenantRoles.length >= localTenantRoles.length
      ? tenantRoles
      : localTenantRoles;

  const openDialog = (method: ProvisionMethod) => {
    clearDraft();
    setActiveDraft(null);
    setDialogMethod(method);
    setDialogSession((prev) => prev + 1);
    setDialogOpen(true);
  };

  const handleUpdateRole = (params: {
    scope: "tenant" | "business";
    businessId?: string | null;
    userId: string;
    roleId: string;
  }) => {
    startTransition(async () => {
      const res = await updateStaffRoleAction({
        scope: params.scope,
        tenantId: params.scope === "tenant" ? tenantId : null,
        businessId: params.businessId ?? null,
        userId: params.userId,
        roleId: params.roleId,
      });
      if (!res.ok) {
        toast.error(t(`errors.${res.error}`, { defaultValue: t("errors.generic") }));
        return;
      }
      toast.success(t("roleUpdatedSuccess"));
      router.refresh();
    });
  };

  const handleRemoveStaff = (params: {
    scope: "tenant" | "business";
    businessId?: string | null;
    userId: string;
  }) => {
    startTransition(async () => {
      const res = await removeStaffAction({
        scope: params.scope,
        tenantId: params.scope === "tenant" ? tenantId : null,
        businessId: params.businessId ?? null,
        userId: params.userId,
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
            {t("tenantTeamTitle")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("tenantTeamDescription", { tenantName })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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

      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(String(v))}
        className="flex flex-col gap-4"
      >
        <TabsList className="w-fit flex-wrap">
          <TabsTrigger value="tenant-staff">
            {t("tabTenantStaff", { count: tenantStaff.length })}
          </TabsTrigger>
          <TabsTrigger value="business-staff">
            {t("tabBusinessStaff", { count: businessStaff.length })}
          </TabsTrigger>
          <TabsTrigger value="invitations">
            {t("tabInvitations", { count: invitations.length })}
          </TabsTrigger>
          <TabsTrigger value="roles">{t("tabTenantRoles")}</TabsTrigger>
        </TabsList>

        {/* Tenant Staff List */}
        <TabsContent value="tenant-staff" className="mt-0 flex flex-col gap-3">
          {tenantStaff.map((member) => (
            <Card key={member.userId} size="sm">
              <CardContent className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex min-w-0 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-foreground">
                      {member.name}
                    </span>
                    {member.isSuperAdmin ? (
                      <Badge variant="default" className="gap-1 text-[11px]">
                        <ShieldCheckIcon className="size-3" />
                        {t("ownerBadge")}
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="text-[11px]">
                        {member.businessScope === "all"
                          ? t("allBusinessesBadge")
                          : t("selectedBusinessesBadge", {
                              count: member.selectedBusinessIds.length,
                            })}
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
                        {tenantRoles.map((r) => (
                          <DropdownMenuItem
                            key={r.id}
                            onClick={() =>
                              handleUpdateRole({
                                scope: "tenant",
                                userId: member.userId,
                                roleId: r.id,
                              })
                            }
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
                      onClick={() =>
                        handleRemoveStaff({
                          scope: "tenant",
                          userId: member.userId,
                        })
                      }
                    >
                      <Trash2Icon className="size-3.5" />
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        {/* Business Staff List across all tenant businesses */}
        <TabsContent
          value="business-staff"
          className="mt-0 flex flex-col gap-3"
        >
          {businessStaff.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                {t("emptyBusinessStaff")}
              </CardContent>
            </Card>
          ) : (
            businessStaff.map((member) => {
              const bizRoles =
                businessRolesByBusinessId[member.businessId] ?? [];
              return (
                <Card
                  key={`${member.businessId}:${member.userId}`}
                  size="sm"
                >
                  <CardContent className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex min-w-0 flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-foreground">
                          {member.name}
                        </span>
                        <Badge
                          variant="outline"
                          className="gap-1 font-mono text-[11px]"
                        >
                          <StoreIcon className="size-3" />
                          {member.businessSlug}
                        </Badge>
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
                          <span>{member.roleName}</span>
                          <ChevronDownIcon className="size-3.5 text-muted-foreground" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {bizRoles.map((r) => (
                            <DropdownMenuItem
                              key={r.id}
                              onClick={() =>
                                handleUpdateRole({
                                  scope: "business",
                                  businessId: member.businessId,
                                  userId: member.userId,
                                  roleId: r.id,
                                })
                              }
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
                        onClick={() =>
                          handleRemoveStaff({
                            scope: "business",
                            businessId: member.businessId,
                            userId: member.userId,
                          })
                        }
                      >
                        <Trash2Icon className="size-3.5" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </TabsContent>

        {/* Pending Invitations */}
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
                  <div className="flex min-w-0 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-foreground">
                        {inv.email}
                      </span>
                      <Badge variant="secondary" className="text-[11px]">
                        {inv.roleName}
                      </Badge>
                      <Badge variant="outline" className="font-mono text-[11px]">
                        {inv.businessSlug
                          ? inv.businessSlug
                          : t("scopeOwnTenantTitle")}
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

        {/* Tenant Roles Matrix */}
        <TabsContent value="roles" className="mt-0">
          <ScopedRolesManager
            key={rolesCreateKey}
            scopeKey="tenant"
            tenantId={tenantId}
            permissions={tenantPermissions}
            initialRoles={tenantRolesWithPermissions}
            locale={locale}
            targetLabel={tenantName}
            autoOpenCreate={autoOpenRoleCreate}
            onRoleCreated={(createdRole) => {
              setLocalTenantRoles((prev) =>
                prev.some((r) => r.id === createdRole.id)
                  ? prev
                  : [
                      ...prev,
                      {
                        id: createdRole.id,
                        key: createdRole.key,
                        name: createdRole.name,
                        scope: createdRole.scope,
                        businessId: null,
                      },
                    ]
              );
              const currentDraft = useStaffDraftStore.getState().draft;
              if (currentDraft && currentDraft.returnPath === pathname) {
                markRoleCreated(createdRole.id);
                const updatedDraft = useStaffDraftStore.getState().draft;
                setAutoOpenRoleCreate(false);
                setActiveTab("tenant-staff");
                setActiveDraft(updatedDraft);
                setDialogMethod(updatedDraft?.method ?? "direct");
                setDialogSession((prev) => prev + 1);
                setDialogOpen(true);
              }
            }}
          />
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
        contextMode="tenant-hub"
        tenantId={tenantId}
        tenantRoles={mergedTenantRoles}
        businesses={businesses}
        businessRolesByBusinessId={businessRolesByBusinessId}
        onRequestLocalCreateRole={() => {
          setAutoOpenRoleCreate(true);
          setRolesCreateKey((prev) => prev + 1);
          setActiveTab("roles");
        }}
      />
    </div>
  );
}
