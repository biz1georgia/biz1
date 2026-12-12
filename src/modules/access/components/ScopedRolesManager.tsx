"use client";

import { useMemo, useState, useTransition } from "react";
import {
  CheckSquareIcon,
  PlusIcon,
  SaveIcon,
  ShieldIcon,
  SparklesIcon,
  Trash2Icon,
  UsersIcon,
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
import { Checkbox } from "@/components/ui/checkbox";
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
import { Separator } from "@/components/ui/separator";
import { useRouter } from "@/i18n/navigation";
import { useStaffDraftStore } from "@/stores/staff-draft-store";
import { getPresetsForScope } from "../presets";
import {
  createRoleAction,
  deleteRoleAction,
  updateRolePermissionsAction,
} from "../rbac-actions";
import {
  resolveLocalized,
  type PermissionRow,
  type RoleWithPermissions,
} from "../rbac-types";

interface ScopedRolesManagerProps {
  scopeKey: string;
  tenantId?: string | null;
  businessId?: string | null;
  permissions: PermissionRow[];
  initialRoles: RoleWithPermissions[];
  locale: string;
  targetLabel?: string;
  autoOpenCreate?: boolean;
  returnTo?: string | null;
  onRoleCreated?: (createdRole: RoleWithPermissions) => void;
}

function groupPermissionsByCategory(permissions: PermissionRow[]) {
  const map = new Map<string, PermissionRow[]>();
  for (const perm of permissions) {
    const list = map.get(perm.category);
    if (list) {
      list.push(perm);
    } else {
      map.set(perm.category, [perm]);
    }
  }
  return Array.from(map.entries());
}

function sameStringSet(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const setA = new Set(a);
  return b.every((item) => setA.has(item));
}

export function ScopedRolesManager({
  scopeKey,
  tenantId = null,
  businessId = null,
  permissions,
  initialRoles,
  locale,
  targetLabel,
  autoOpenCreate = false,
  returnTo = null,
  onRoleCreated,
}: ScopedRolesManagerProps) {
  const t = useTranslations("Rbac");
  const router = useRouter();
  const markRoleCreated = useStaffDraftStore((s) => s.markRoleCreated);
  const [roles, setRoles] = useState<RoleWithPermissions[]>(initialRoles);
  const [drafts, setDrafts] = useState<Record<string, string[]>>(() => {
    const initial: Record<string, string[]> = {};
    for (const r of initialRoles) {
      initial[r.id] = r.permissions;
    }
    return initial;
  });
  const [savingRoleId, setSavingRoleId] = useState<string | null>(null);
  const [deletingRoleId, setDeletingRoleId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(autoOpenCreate);
  const [newRoleName, setNewRoleName] = useState("");
  const [newRoleKey, setNewRoleKey] = useState("");
  const [newRolePerms, setNewRolePerms] = useState<string[]>([]);
  const [isPending, startTransition] = useTransition();

  const groupedPermissions = useMemo(
    () => groupPermissionsByCategory(permissions),
    [permissions]
  );

  const presets = useMemo(() => {
    const allowedSet = new Set(permissions.map((p) => p.key));
    return getPresetsForScope(scopeKey).map((preset) => ({
      ...preset,
      permissions: preset.permissions.filter((p) => allowedSet.has(p)),
    }));
  }, [permissions, scopeKey]);

  const toggleRolePermission = (
    roleId: string,
    permKey: string,
    checked: boolean
  ) => {
    setDrafts((prev) => {
      const current = prev[roleId] ?? [];
      const next = checked
        ? Array.from(new Set([...current, permKey])).sort()
        : current.filter((p) => p !== permKey);
      return { ...prev, [roleId]: next };
    });
  };

  const applyPresetToRole = (roleId: string, presetPerms: readonly string[]) => {
    setDrafts((prev) => ({
      ...prev,
      [roleId]: [...presetPerms].sort(),
    }));
  };

  const handleSaveRole = (roleItem: RoleWithPermissions) => {
    const nextPerms = drafts[roleItem.id] ?? roleItem.permissions;
    setSavingRoleId(roleItem.id);
    startTransition(async () => {
      try {
        const result = await updateRolePermissionsAction({
          roleId: roleItem.id,
          permissions: nextPerms,
        });
        if (!result.ok) {
          toast.error(t(`errors.${result.error}`, { defaultValue: result.error }));
          return;
        }
        setRoles((prev) =>
          prev.map((r) =>
            r.id === roleItem.id
              ? { ...r, permissions: result.data.permissions }
              : r
          )
        );
        setDrafts((prev) => ({
          ...prev,
          [roleItem.id]: result.data.permissions,
        }));
        toast.success(t("roleSaved", { name: roleItem.name }));
      } finally {
        setSavingRoleId(null);
      }
    });
  };

  const handleDeleteRole = (roleItem: RoleWithPermissions) => {
    setDeletingRoleId(roleItem.id);
    startTransition(async () => {
      try {
        const result = await deleteRoleAction(roleItem.id);
        if (!result.ok) {
          toast.error(t(`errors.${result.error}`, { defaultValue: result.error }));
          return;
        }
        setRoles((prev) => prev.filter((r) => r.id !== roleItem.id));
        setDrafts((prev) => {
          const next = { ...prev };
          delete next[roleItem.id];
          return next;
        });
        toast.success(t("roleDeleted", { name: roleItem.name }));
      } finally {
        setDeletingRoleId(null);
      }
    });
  };

  const handleCreateRole = () => {
    if (!newRoleName.trim()) {
      toast.error(t("errors.invalid_input"));
      return;
    }

    startTransition(async () => {
      const result = await createRoleAction({
        scopeKey,
        tenantId,
        businessId,
        name: newRoleName.trim(),
        key: newRoleKey.trim() || undefined,
        permissions: newRolePerms,
      });

      if (!result.ok) {
        toast.error(t(`errors.${result.error}`, { defaultValue: result.error }));
        return;
      }

      setRoles((prev) => [...prev, result.data]);
      setDrafts((prev) => ({
        ...prev,
        [result.data.id]: result.data.permissions,
      }));
      setNewRoleName("");
      setNewRoleKey("");
      setNewRolePerms([]);
      setCreateOpen(false);
      toast.success(t("roleCreated", { name: result.data.name }));
      onRoleCreated?.(result.data);
      if (returnTo && returnTo.startsWith("/dashboard")) {
        markRoleCreated(result.data.id);
        router.push(returnTo);
      }
      router.refresh();
    });
  };

  const toggleNewRolePerm = (permKey: string, checked: boolean) => {
    setNewRolePerms((prev) =>
      checked
        ? Array.from(new Set([...prev, permKey])).sort()
        : prev.filter((p) => p !== permKey)
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ShieldIcon className="size-4 text-muted-foreground" />
          <h2 className="text-base font-semibold text-foreground">
            {t("rolesHeading")}
          </h2>
          {targetLabel ? (
            <Badge variant="secondary" className="font-mono text-xs">
              {targetLabel}
            </Badge>
          ) : null}
          <Badge variant="outline" className="text-xs">
            {t("rolesCount", { count: roles.length })}
          </Badge>
        </div>

        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger
            render={
              <Button size="sm" className="gap-1.5">
                <PlusIcon className="size-4" />
                <span>{t("createRole")}</span>
              </Button>
            }
          />
          <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>{t("createRoleTitle")}</DialogTitle>
              <DialogDescription>{t("createRoleDescription")}</DialogDescription>
            </DialogHeader>

            <div className="flex flex-col gap-4 py-2">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="new-role-name">{t("roleNameLabel")}</Label>
                  <Input
                    id="new-role-name"
                    value={newRoleName}
                    onChange={(e) => setNewRoleName(e.target.value)}
                    placeholder={t("roleNamePlaceholder")}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="new-role-key">{t("roleKeyLabel")}</Label>
                  <Input
                    id="new-role-key"
                    value={newRoleKey}
                    onChange={(e) => setNewRoleKey(e.target.value)}
                    placeholder={t("roleKeyPlaceholder")}
                    className="font-mono text-xs"
                  />
                </div>
              </div>

              {presets.length > 0 && (
                <div className="flex flex-col gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <SparklesIcon className="size-3.5" />
                    {t("presetsQuickFill")}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {presets.map((preset) => (
                      <Button
                        key={preset.key}
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => setNewRolePerms([...preset.permissions])}
                      >
                        {resolveLocalized(preset.name, locale, preset.key)}
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              <Separator />

              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    {t("permissionsLabel")}
                  </span>
                  <div className="flex gap-1.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() =>
                        setNewRolePerms(permissions.map((p) => p.key))
                      }
                    >
                      {t("selectAll")}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() => setNewRolePerms([])}
                    >
                      {t("clearAll")}
                    </Button>
                  </div>
                </div>

                {permissions.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    {t("noPermissionsInScope")}
                  </p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {groupedPermissions.map(([category, perms]) => (
                      <div key={category} className="flex flex-col gap-2">
                        <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                          {category}
                        </span>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {perms.map((perm) => {
                            const checkboxId = `new-role-perm-${perm.key}`;
                            const isChecked = newRolePerms.includes(perm.key);
                            return (
                              <Label
                                key={perm.key}
                                htmlFor={checkboxId}
                                className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border p-2.5 hover:bg-muted/40"
                              >
                                <Checkbox
                                  id={checkboxId}
                                  checked={isChecked}
                                  onCheckedChange={(checked) =>
                                    toggleNewRolePerm(perm.key, Boolean(checked))
                                  }
                                />
                                <span className="flex min-w-0 flex-col gap-0.5">
                                  <span className="text-xs font-medium text-foreground">
                                    {resolveLocalized(perm.name, locale, perm.key)}
                                  </span>
                                  <span className="font-mono text-[11px] text-muted-foreground">
                                    {perm.key}
                                  </span>
                                </span>
                              </Label>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
              >
                {t("cancel")}
              </Button>
              <Button
                type="button"
                disabled={isPending || !newRoleName.trim()}
                onClick={handleCreateRole}
              >
                {t("createRole")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {roles.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            {t("noRolesYet")}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {roles.map((roleItem) => {
            const currentDraft = drafts[roleItem.id] ?? roleItem.permissions;
            const isDirty = !sameStringSet(currentDraft, roleItem.permissions);
            const isSavingThis = savingRoleId === roleItem.id;
            const isDeletingThis = deletingRoleId === roleItem.id;

            return (
              <Card key={roleItem.id}>
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <CardTitle className="text-base">
                          {roleItem.name}
                        </CardTitle>
                        <Badge variant="outline" className="font-mono text-xs">
                          {roleItem.key}
                        </Badge>
                        <Badge variant="secondary" className="gap-1 text-xs">
                          <UsersIcon className="size-3" />
                          {t("assignedCount", {
                            count: roleItem.assignedMemberCount,
                          })}
                        </Badge>
                        {isDirty ? (
                          <Badge variant="default" className="text-[11px]">
                            {t("unsavedChanges")}
                          </Badge>
                        ) : null}
                      </div>
                      <CardDescription className="text-xs">
                        {t("selectedPermissionsCount", {
                          selected: currentDraft.length,
                          total: permissions.length,
                        })}
                      </CardDescription>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {presets.length > 0 && (
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            render={
                              <Button
                                variant="outline"
                                size="sm"
                                className="gap-1.5"
                              >
                                <SparklesIcon className="size-3.5" />
                                <span>{t("applyPreset")}</span>
                              </Button>
                            }
                          />
                          <DropdownMenuContent align="end">
                            {presets.map((preset) => (
                              <DropdownMenuItem
                                key={preset.key}
                                onClick={() =>
                                  applyPresetToRole(
                                    roleItem.id,
                                    preset.permissions
                                  )
                                }
                              >
                                <div className="flex flex-col">
                                  <span className="text-sm font-medium">
                                    {resolveLocalized(
                                      preset.name,
                                      locale,
                                      preset.key
                                    )}
                                  </span>
                                  <span className="text-xs text-muted-foreground">
                                    {resolveLocalized(
                                      preset.description,
                                      locale
                                    )}
                                  </span>
                                </div>
                              </DropdownMenuItem>
                            ))}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}

                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="gap-1.5"
                        onClick={() =>
                          applyPresetToRole(
                            roleItem.id,
                            currentDraft.length === permissions.length
                              ? []
                              : permissions.map((p) => p.key)
                          )
                        }
                      >
                        <CheckSquareIcon className="size-3.5" />
                        <span>
                          {currentDraft.length === permissions.length
                            ? t("clearAll")
                            : t("selectAll")}
                        </span>
                      </Button>

                      <Button
                        type="button"
                        size="sm"
                        className="gap-1.5"
                        disabled={!isDirty || isSavingThis}
                        onClick={() => handleSaveRole(roleItem)}
                      >
                        <SaveIcon className="size-3.5" />
                        <span>{t("saveRole")}</span>
                      </Button>

                      <Button
                        type="button"
                        variant="destructive"
                        size="icon-sm"
                        aria-label={t("deleteRole")}
                        disabled={
                          roleItem.assignedMemberCount > 0 || isDeletingThis
                        }
                        onClick={() => handleDeleteRole(roleItem)}
                      >
                        <Trash2Icon className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="flex flex-col gap-4">
                  {permissions.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      {t("noPermissionsInScope")}
                    </p>
                  ) : (
                    groupedPermissions.map(([category, perms]) => (
                      <div key={category} className="flex flex-col gap-2">
                        <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                          {category}
                        </span>
                        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                          {perms.map((perm) => {
                            const checkboxId = `role-${roleItem.id}-${perm.key}`;
                            const isChecked = currentDraft.includes(perm.key);
                            return (
                              <Label
                                key={perm.key}
                                htmlFor={checkboxId}
                                className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border p-2.5 transition-colors hover:bg-muted/40"
                              >
                                <Checkbox
                                  id={checkboxId}
                                  checked={isChecked}
                                  onCheckedChange={(checked) =>
                                    toggleRolePermission(
                                      roleItem.id,
                                      perm.key,
                                      Boolean(checked)
                                    )
                                  }
                                />
                                <span className="flex min-w-0 flex-col gap-0.5">
                                  <span className="text-xs font-medium text-foreground">
                                    {resolveLocalized(
                                      perm.name,
                                      locale,
                                      perm.key
                                    )}
                                  </span>
                                  <span className="font-mono text-[11px] text-muted-foreground">
                                    {perm.key}
                                  </span>
                                </span>
                              </Label>
                            );
                          })}
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
