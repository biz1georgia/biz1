"use client";

import { useState, useTransition } from "react";
import {
  ChevronDownIcon,
  KeyRoundIcon,
  LayersIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useRouter } from "@/i18n/navigation";
import {
  createPermissionAction,
  createUserScopeAction,
  deletePermissionAction,
  deleteUserScopeAction,
} from "../rbac-actions";
import {
  resolveLocalized,
  type PermissionRow,
  type RbacTargetOption,
  type RoleWithPermissions,
  type UserScopeRow,
} from "../rbac-types";
import { ScopedRolesManager } from "./ScopedRolesManager";

interface AdminRbacMatrixProps {
  scopes: UserScopeRow[];
  activeScope: string;
  permissions: PermissionRow[];
  roles: RoleWithPermissions[];
  tenants: RbacTargetOption[];
  businesses: RbacTargetOption[];
  selectedTenantId: string | null;
  selectedBusinessId: string | null;
  locale: string;
  autoOpenCreateRole?: boolean;
  returnTo?: string | null;
}

export function AdminRbacMatrix({
  scopes,
  activeScope,
  permissions,
  roles,
  tenants,
  businesses,
  selectedTenantId,
  selectedBusinessId,
  locale,
  autoOpenCreateRole = false,
  returnTo = null,
}: AdminRbacMatrixProps) {
  const t = useTranslations("Rbac");
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [scopeDialogOpen, setScopeDialogOpen] = useState(false);
  const [scopeKey, setScopeKey] = useState("");
  const [scopeLabel, setScopeLabel] = useState("");
  const [scopeDescription, setScopeDescription] = useState("");

  const [permDialogOpen, setPermDialogOpen] = useState(false);
  const [permKey, setPermKey] = useState("");
  const [permCategory, setPermCategory] = useState("");
  const [permLabel, setPermLabel] = useState("");

  const activeScopeObj =
    scopes.find((s) => s.key === activeScope) ?? scopes[0] ?? null;

  const selectedTenant =
    tenants.find((item) => item.id === selectedTenantId) ?? null;
  const selectedBusiness =
    businesses.find((item) => item.id === selectedBusinessId) ?? null;

  const navigateTo = (next: {
    scope: string;
    tenantId?: string | null;
    businessId?: string | null;
  }) => {
    const params = new URLSearchParams();
    params.set("scope", next.scope);
    if (next.scope === "tenant" && next.tenantId) {
      params.set("tenantId", next.tenantId);
    }
    if (next.scope === "business" && next.businessId) {
      params.set("businessId", next.businessId);
    }
    router.push(`/dashboard/p/roles?${params.toString()}`);
  };

  const handleCreateScope = () => {
    startTransition(async () => {
      const result = await createUserScopeAction({
        key: scopeKey,
        label: scopeLabel,
        description: scopeDescription,
      });
      if (!result.ok) {
        toast.error(t(`errors.${result.error}`, { defaultValue: result.error }));
        return;
      }
      setScopeKey("");
      setScopeLabel("");
      setScopeDescription("");
      setScopeDialogOpen(false);
      toast.success(t("scopeCreated", { key: result.data.key }));
      navigateTo({ scope: result.data.key });
      router.refresh();
    });
  };

  const handleDeleteScope = (key: string) => {
    startTransition(async () => {
      const result = await deleteUserScopeAction(key);
      if (!result.ok) {
        toast.error(t(`errors.${result.error}`, { defaultValue: result.error }));
        return;
      }
      toast.success(t("scopeDeleted", { key }));
      navigateTo({ scope: "platform" });
      router.refresh();
    });
  };

  const handleCreatePermission = () => {
    startTransition(async () => {
      const result = await createPermissionAction({
        scopeKey: activeScope,
        key: permKey,
        category: permCategory || undefined,
        label: permLabel,
      });
      if (!result.ok) {
        toast.error(t(`errors.${result.error}`, { defaultValue: result.error }));
        return;
      }
      setPermKey("");
      setPermCategory("");
      setPermLabel("");
      setPermDialogOpen(false);
      toast.success(t("permissionCreated", { key: result.data.key }));
      router.refresh();
    });
  };

  const handleDeletePermission = (key: string) => {
    startTransition(async () => {
      const result = await deletePermissionAction(activeScope, key);
      if (!result.ok) {
        toast.error(t(`errors.${result.error}`, { defaultValue: result.error }));
        return;
      }
      toast.success(t("permissionDeleted", { key }));
      router.refresh();
    });
  };

  const targetLabel =
    activeScope === "tenant"
      ? selectedTenant?.label
      : activeScope === "business"
        ? selectedBusiness?.label
        : activeScopeObj
          ? resolveLocalized(activeScopeObj.name, locale, activeScopeObj.key)
          : activeScope;

  const targetReady =
    activeScope === "tenant"
      ? Boolean(selectedTenantId)
      : activeScope === "business"
        ? Boolean(selectedBusinessId)
        : true;

  return (
    <div className="flex flex-col gap-6">
      {/* 1. User Scopes Registry */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <LayersIcon className="size-4 text-muted-foreground" />
                {t("scopesTitle")}
              </CardTitle>
              <CardDescription className="mt-1">
                {t("scopesDescription")}
              </CardDescription>
            </div>

            <Dialog open={scopeDialogOpen} onOpenChange={setScopeDialogOpen}>
              <DialogTrigger
                render={
                  <Button variant="outline" size="sm" className="gap-1.5">
                    <PlusIcon className="size-4" />
                    <span>{t("addScope")}</span>
                  </Button>
                }
              />
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>{t("addScopeTitle")}</DialogTitle>
                  <DialogDescription>
                    {t("addScopeDescription")}
                  </DialogDescription>
                </DialogHeader>
                <div className="flex flex-col gap-3 py-2">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="scope-key">{t("scopeKeyLabel")}</Label>
                    <Input
                      id="scope-key"
                      value={scopeKey}
                      onChange={(e) => setScopeKey(e.target.value)}
                      placeholder={t("scopeKeyPlaceholder")}
                      className="font-mono text-xs"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="scope-label">{t("scopeNameLabel")}</Label>
                    <Input
                      id="scope-label"
                      value={scopeLabel}
                      onChange={(e) => setScopeLabel(e.target.value)}
                      placeholder={t("scopeNamePlaceholder")}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="scope-desc">
                      {t("scopeDescriptionLabel")}
                    </Label>
                    <Input
                      id="scope-desc"
                      value={scopeDescription}
                      onChange={(e) => setScopeDescription(e.target.value)}
                      placeholder={t("scopeDescriptionPlaceholder")}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setScopeDialogOpen(false)}
                  >
                    {t("cancel")}
                  </Button>
                  <Button
                    type="button"
                    disabled={
                      isPending || !scopeKey.trim() || !scopeLabel.trim()
                    }
                    onClick={handleCreateScope}
                  >
                    {t("addScope")}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>

        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {scopes.map((scope) => {
              const isSelected = scope.key === activeScope;
              return (
                <div
                  key={scope.key}
                  className={`flex flex-col justify-between gap-3 rounded-lg border p-3 transition-colors ${
                    isSelected
                      ? "border-primary bg-primary/5"
                      : "border-border bg-card hover:bg-muted/40"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      className="h-auto flex-1 flex-col items-start justify-start gap-1 p-0 text-left hover:bg-transparent"
                      onClick={() =>
                        navigateTo({
                          scope: scope.key,
                          tenantId:
                            scope.key === "tenant"
                              ? (selectedTenantId ?? tenants[0]?.id ?? null)
                              : null,
                          businessId:
                            scope.key === "business"
                              ? (selectedBusinessId ?? businesses[0]?.id ?? null)
                              : null,
                        })
                      }
                    >
                      <span className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-foreground">
                          {resolveLocalized(scope.name, locale, scope.key)}
                        </span>
                        <Badge variant="outline" className="font-mono text-[10px]">
                          {scope.key}
                        </Badge>
                      </span>
                      <span className="line-clamp-2 whitespace-normal text-xs font-normal text-muted-foreground">
                        {resolveLocalized(scope.description, locale)}
                      </span>
                    </Button>

                    {!scope.isSystem ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label={t("deleteScope")}
                        disabled={isPending || scope.roleCount > 0}
                        onClick={() => handleDeleteScope(scope.key)}
                      >
                        <Trash2Icon className="size-3.5 text-destructive" />
                      </Button>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                    <Badge variant="secondary" className="text-[11px]">
                      {t("permissionsCount", { count: scope.permissionCount })}
                    </Badge>
                    <Badge variant="secondary" className="text-[11px]">
                      {t("rolesCount", { count: scope.roleCount })}
                    </Badge>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* 2. Permissions Catalog for Active Scope */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <KeyRoundIcon className="size-4 text-muted-foreground" />
                {t("permissionsRegistryTitle")}
                <Badge variant="outline" className="font-mono text-xs">
                  {activeScope}
                </Badge>
              </CardTitle>
              <CardDescription className="mt-1">
                {t("permissionsRegistryDescription")}
              </CardDescription>
            </div>

            <Dialog open={permDialogOpen} onOpenChange={setPermDialogOpen}>
              <DialogTrigger
                render={
                  <Button variant="outline" size="sm" className="gap-1.5">
                    <PlusIcon className="size-4" />
                    <span>{t("addPermission")}</span>
                  </Button>
                }
              />
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>{t("addPermissionTitle")}</DialogTitle>
                  <DialogDescription>
                    {t("addPermissionDescription", { scope: activeScope })}
                  </DialogDescription>
                </DialogHeader>
                <div className="flex flex-col gap-3 py-2">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="perm-key">{t("permissionKeyLabel")}</Label>
                    <Input
                      id="perm-key"
                      value={permKey}
                      onChange={(e) => setPermKey(e.target.value)}
                      placeholder={t("permissionKeyPlaceholder")}
                      className="font-mono text-xs"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="perm-label">
                      {t("permissionNameLabel")}
                    </Label>
                    <Input
                      id="perm-label"
                      value={permLabel}
                      onChange={(e) => setPermLabel(e.target.value)}
                      placeholder={t("permissionNamePlaceholder")}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="perm-cat">
                      {t("permissionCategoryLabel")}
                    </Label>
                    <Input
                      id="perm-cat"
                      value={permCategory}
                      onChange={(e) => setPermCategory(e.target.value)}
                      placeholder={t("permissionCategoryPlaceholder")}
                      className="font-mono text-xs"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setPermDialogOpen(false)}
                  >
                    {t("cancel")}
                  </Button>
                  <Button
                    type="button"
                    disabled={isPending || !permKey.trim() || !permLabel.trim()}
                    onClick={handleCreatePermission}
                  >
                    {t("addPermission")}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>

        <CardContent>
          {permissions.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {t("noPermissionsInScope")}
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {permissions.map((perm) => (
                <div
                  key={perm.key}
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/30 px-2.5 py-1 text-xs"
                >
                  <span className="font-medium text-foreground">
                    {resolveLocalized(perm.name, locale, perm.key)}
                  </span>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {perm.key}
                  </span>
                  {!perm.isSystem ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      className="size-5"
                      aria-label={t("deletePermission")}
                      disabled={isPending}
                      onClick={() => handleDeletePermission(perm.key)}
                    >
                      <Trash2Icon className="size-3 text-destructive" />
                    </Button>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 3. Target Selector for Tenant / Business Scopes */}
      {(activeScope === "tenant" || activeScope === "business") && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card p-3">
          <span className="text-sm font-medium text-foreground">
            {activeScope === "tenant"
              ? t("selectTenantLabel")
              : t("selectBusinessLabel")}
          </span>

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button variant="outline" size="sm" className="gap-2">
                  <span>
                    {activeScope === "tenant"
                      ? (selectedTenant?.label ?? t("chooseTarget"))
                      : (selectedBusiness?.label ?? t("chooseTarget"))}
                  </span>
                  <ChevronDownIcon className="size-3.5 text-muted-foreground" />
                </Button>
              }
            />
            <DropdownMenuContent align="start" className="max-h-72 overflow-y-auto">
              {(activeScope === "tenant" ? tenants : businesses).map((item) => (
                <DropdownMenuItem
                  key={item.id}
                  onClick={() =>
                    navigateTo({
                      scope: activeScope,
                      tenantId: activeScope === "tenant" ? item.id : null,
                      businessId: activeScope === "business" ? item.id : null,
                    })
                  }
                >
                  <div className="flex flex-col">
                    <span className="text-sm font-medium">{item.label}</span>
                    {item.sublabel ? (
                      <span className="text-xs text-muted-foreground">
                        {item.sublabel}
                      </span>
                    ) : null}
                  </div>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}

      {/* 4. Roles × Permissions Checkbox Matrix */}
      {targetReady ? (
        <ScopedRolesManager
          key={`${activeScope}:${selectedTenantId ?? ""}:${selectedBusinessId ?? ""}:${permissions.length}:${autoOpenCreateRole ? "1" : "0"}`}
          scopeKey={activeScope}
          tenantId={activeScope === "tenant" ? selectedTenantId : null}
          businessId={activeScope === "business" ? selectedBusinessId : null}
          permissions={permissions}
          initialRoles={roles}
          locale={locale}
          targetLabel={targetLabel}
          autoOpenCreate={autoOpenCreateRole}
          returnTo={returnTo}
        />
      ) : (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            {t("noTargetsAvailable")}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
