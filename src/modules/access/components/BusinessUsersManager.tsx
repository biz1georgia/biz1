"use client";

import { useState, useTransition } from "react";
import {
  BanIcon,
  CheckCircle2Icon,
  ChevronDownIcon,
  ClockIcon,
  KeyRoundIcon,
  Link2Icon,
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
  toggleBusinessCustomerStatusAction,
  updateStaffRoleAction,
} from "../staff-actions";
import type {
  BusinessCustomerRow,
  BusinessStaffRow,
  PendingInvitationRow,
  StaffRoleOption,
} from "../staff-types";
import { AddStaffDialog, type ProvisionMethod } from "./AddStaffDialog";
import { ScopedRolesManager } from "./ScopedRolesManager";

interface BusinessUsersManagerProps {
  businessId: string;
  businessSlug: string;
  staff: BusinessStaffRow[];
  customers: BusinessCustomerRow[];
  businessRoles: StaffRoleOption[];
  invitations: PendingInvitationRow[];
  permissions: PermissionRow[];
  rolesWithPermissions: RoleWithPermissions[];
  locale: string;
  initialTab?: "staff" | "customers" | "roles";
  autoOpenCreateRole?: boolean;
  returnTo?: string | null;
}

export function BusinessUsersManager({
  businessId,
  businessSlug,
  staff,
  customers,
  businessRoles,
  invitations,
  permissions,
  rolesWithPermissions,
  locale,
  initialTab = "staff",
  autoOpenCreateRole = false,
  returnTo = null,
}: BusinessUsersManagerProps) {
  const t = useTranslations("Staff");
  const tRbac = useTranslations("Rbac");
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
  const [activeTab, setActiveTab] = useState<string>(initialTab);
  const [rolesCreateKey, setRolesCreateKey] = useState(0);
  const [autoOpenRoleCreate, setAutoOpenRoleCreate] =
    useState(autoOpenCreateRole);
  const [localBusinessRoles, setLocalBusinessRoles] =
    useState<StaffRoleOption[]>(businessRoles);
  const [dialogOpen, setDialogOpen] = useState(Boolean(matchingDraft));
  const [dialogMethod, setDialogMethod] = useState<ProvisionMethod>(
    matchingDraft?.method ?? "direct"
  );
  const [activeDraft, setActiveDraft] = useState(matchingDraft);
  const [dialogSession, setDialogSession] = useState(0);

  const mergedBusinessRoles =
    businessRoles.length >= localBusinessRoles.length
      ? businessRoles
      : localBusinessRoles;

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
        scope: "business",
        businessId,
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
        scope: "business",
        businessId,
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

  const handleToggleCustomer = (
    customerId: string,
    nextStatus: "active" | "blocked"
  ) => {
    startTransition(async () => {
      const res = await toggleBusinessCustomerStatusAction({
        businessId,
        customerId,
        status: nextStatus,
      });
      if (!res.ok) {
        toast.error(t(`errors.${res.error}`, { defaultValue: t("errors.generic") }));
        return;
      }
      toast.success(t("customerStatusUpdated"));
      router.refresh();
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="font-mono text-xs">
            {businessSlug}
          </Badge>
          <span className="text-xs text-muted-foreground">
            {t("customerDefaultHint")}
          </span>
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
          <TabsTrigger value="staff">
            {t("tabBusinessStaff", { count: staff.length })}
          </TabsTrigger>
          <TabsTrigger value="customers">
            {t("tabCustomers", { count: customers.length })}
          </TabsTrigger>
          <TabsTrigger value="roles">{tRbac("rolesTab")}</TabsTrigger>
        </TabsList>

        <TabsContent value="staff" className="mt-0 flex flex-col gap-4">
          {staff.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                {t("emptyBusinessStaff")}
              </CardContent>
            </Card>
          ) : (
            <div className="flex flex-col gap-3">
              {staff.map((member) => (
                <Card key={member.userId} size="sm">
                  <CardContent className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex min-w-0 flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-foreground">
                          {member.name}
                        </span>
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
                          {businessRoles.map((r) => (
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
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {invitations.length > 0 && (
            <div className="flex flex-col gap-2">
              <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                {t("tabInvitations", { count: invitations.length })}
              </h3>
              {invitations.map((inv) => (
                <Card key={inv.id} size="sm">
                  <CardContent className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-foreground">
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
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="customers" className="mt-0 flex flex-col gap-3">
          {customers.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                {t("emptyCustomers")}
              </CardContent>
            </Card>
          ) : (
            customers.map((customer) => (
              <Card key={customer.id} size="sm">
                <CardContent className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex min-w-0 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-foreground">
                        {customer.name}
                      </span>
                      <Badge variant="secondary" className="text-[11px]">
                        {customer.roleName ?? t("defaultCustomerRole")}
                      </Badge>
                      <Badge
                        variant={
                          customer.status === "blocked"
                            ? "destructive"
                            : "outline"
                        }
                        className="text-[11px]"
                      >
                        {customer.status === "blocked"
                          ? t("statusBlocked")
                          : t("statusActive")}
                      </Badge>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {customer.email}
                    </span>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    disabled={isPending}
                    className="gap-1.5"
                    onClick={() =>
                      handleToggleCustomer(
                        customer.id,
                        customer.status === "active" ? "blocked" : "active"
                      )
                    }
                  >
                    {customer.status === "active" ? (
                      <>
                        <BanIcon className="size-3.5 text-destructive" />
                        <span>{t("blockCustomer")}</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2Icon className="size-3.5" />
                        <span>{t("unblockCustomer")}</span>
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="roles" className="mt-0">
          <ScopedRolesManager
            key={rolesCreateKey}
            scopeKey="business"
            businessId={businessId}
            permissions={permissions}
            initialRoles={rolesWithPermissions}
            locale={locale}
            targetLabel={businessSlug}
            autoOpenCreate={autoOpenRoleCreate}
            returnTo={returnTo}
            onRoleCreated={(createdRole) => {
              setLocalBusinessRoles((prev) =>
                prev.some((r) => r.id === createdRole.id)
                  ? prev
                  : [
                      ...prev,
                      {
                        id: createdRole.id,
                        key: createdRole.key,
                        name: createdRole.name,
                        scope: createdRole.scope,
                        businessId,
                      },
                    ]
              );
              const currentDraft = useStaffDraftStore.getState().draft;
              if (
                !returnTo &&
                currentDraft &&
                currentDraft.returnPath === pathname
              ) {
                markRoleCreated(createdRole.id);
                const updatedDraft = useStaffDraftStore.getState().draft;
                setAutoOpenRoleCreate(false);
                setActiveTab("staff");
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
        contextMode="business"
        fixedBusinessId={businessId}
        fixedBusinessSlug={businessSlug}
        businessRolesByBusinessId={{ [businessId]: mergedBusinessRoles }}
        onRequestLocalCreateRole={() => {
          setAutoOpenRoleCreate(true);
          setRolesCreateKey((prev) => prev + 1);
          setActiveTab("roles");
        }}
      />
    </div>
  );
}
