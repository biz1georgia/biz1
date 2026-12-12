"use client";

import { useState, useTransition } from "react";
import {
  CheckIcon,
  ChevronDownIcon,
  CopyIcon,
  KeyRoundIcon,
  Link2Icon,
  PlusIcon,
  RefreshCwIcon,
  UserPlusIcon,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePathname, useRouter } from "@/i18n/navigation";
import {
  useStaffDraftStore,
  type StaffDialogDraft,
} from "@/stores/staff-draft-store";
import {
  createStaffDirectAction,
  createStaffInvitationAction,
} from "../staff-actions";
import type {
  StaffBusinessOption,
  StaffRoleOption,
  StaffScope,
} from "../staff-types";

export type AddStaffContextMode = "platform" | "tenant-hub" | "business";
export type ProvisionMethod = "direct" | "invite";

interface AddStaffDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialMethod?: ProvisionMethod;
  initialDraft?: StaffDialogDraft | null;
  contextMode: AddStaffContextMode;
  tenantId?: string | null;
  fixedBusinessId?: string | null;
  fixedBusinessSlug?: string | null;
  platformRoles?: StaffRoleOption[];
  tenantRoles?: StaffRoleOption[];
  businesses?: StaffBusinessOption[];
  businessRolesByBusinessId?: Record<string, StaffRoleOption[]>;
  onRequestLocalCreateRole?: () => void;
}

function generateTempPassword(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$";
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

export function AddStaffDialog({
  open,
  onOpenChange,
  initialMethod = "direct",
  initialDraft = null,
  contextMode,
  tenantId = null,
  fixedBusinessId = null,
  fixedBusinessSlug = null,
  platformRoles = [],
  tenantRoles = [],
  businesses = [],
  businessRolesByBusinessId = {},
  onRequestLocalCreateRole,
}: AddStaffDialogProps) {
  const t = useTranslations("Staff");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const saveDraft = useStaffDraftStore((s) => s.saveDraft);
  const clearDraft = useStaffDraftStore((s) => s.clearDraft);
  const [isPending, startTransition] = useTransition();

  const [method, setMethod] = useState<ProvisionMethod>(
    initialDraft?.method ?? initialMethod
  );
  const [selectedScope, setSelectedScope] = useState<StaffScope>(() => {
    if (contextMode === "platform") return "platform";
    if (contextMode === "business") return "business";
    return initialDraft?.scope === "business" ? "business" : "tenant";
  });
  const [selectedBusinessId, setSelectedBusinessId] = useState<string>(
    fixedBusinessId ?? initialDraft?.businessId ?? businesses[0]?.id ?? ""
  );
  const [selectedRoleId, setSelectedRoleId] = useState<string>(() => {
    if (initialDraft?.createdRoleId) return initialDraft.createdRoleId;
    if (contextMode === "platform") return platformRoles[0]?.id ?? "";
    if (contextMode === "business" && fixedBusinessId) {
      return businessRolesByBusinessId[fixedBusinessId]?.[0]?.id ?? "";
    }
    if (initialDraft?.scope === "business" && initialDraft.businessId) {
      return businessRolesByBusinessId[initialDraft.businessId]?.[0]?.id ?? "";
    }
    return tenantRoles[0]?.id ?? "";
  });

  const [businessScope, setBusinessScope] = useState<"all" | "selected">(
    initialDraft?.businessScope ?? "all"
  );
  const [selectedBusinessIds, setSelectedBusinessIds] = useState<string[]>(
    initialDraft?.selectedBusinessIds ?? []
  );
  const [name, setName] = useState(initialDraft?.name ?? "");
  const [email, setEmail] = useState(initialDraft?.email ?? "");
  const [tempPassword, setTempPassword] = useState(
    () => initialDraft?.tempPassword || generateTempPassword()
  );

  const [createdResult, setCreatedResult] = useState<
    | {
        kind: "direct";
        email: string;
        signInUrl: string;
        existingAccountReused: boolean;
        temporaryPassword: string | null;
      }
    | {
        kind: "invite";
        email: string;
        inviteUrl: string;
      }
    | null
  >(null);

  const effectiveScope: StaffScope =
    contextMode === "platform"
      ? "platform"
      : contextMode === "business"
        ? "business"
        : selectedScope;

  const effectiveBusinessId =
    effectiveScope === "business"
      ? (fixedBusinessId ?? selectedBusinessId)
      : null;

  const availableRoles: StaffRoleOption[] =
    effectiveScope === "platform"
      ? platformRoles
      : effectiveScope === "tenant"
        ? tenantRoles
        : effectiveBusinessId
          ? (businessRolesByBusinessId[effectiveBusinessId] ?? [])
          : [];

  const activeRole =
    availableRoles.find((r) => r.id === selectedRoleId) ?? availableRoles[0];
  const activeBusiness =
    businesses.find((b) => b.id === effectiveBusinessId) ?? null;

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      clearDraft();
    }
    onOpenChange(nextOpen);
  };

  const handleScopeChange = (nextScope: StaffScope) => {
    setSelectedScope(nextScope);
    if (nextScope === "tenant") {
      setSelectedRoleId(tenantRoles[0]?.id ?? "");
    } else if (nextScope === "business") {
      const nextBizId = selectedBusinessId || businesses[0]?.id || "";
      setSelectedBusinessId(nextBizId);
      setSelectedRoleId(businessRolesByBusinessId[nextBizId]?.[0]?.id ?? "");
    }
  };

  const handleBusinessSelect = (bizId: string) => {
    setSelectedBusinessId(bizId);
    setSelectedRoleId(businessRolesByBusinessId[bizId]?.[0]?.id ?? "");
  };

  const toggleSelectedBusiness = (bizId: string, checked: boolean) => {
    setSelectedBusinessIds((prev) =>
      checked
        ? Array.from(new Set([...prev, bizId]))
        : prev.filter((id) => id !== bizId)
    );
  };

  const handleAddRoleClick = () => {
    saveDraft({
      returnPath: pathname,
      method,
      scope: effectiveScope,
      businessId: effectiveBusinessId ?? "",
      businessScope,
      selectedBusinessIds,
      name,
      email,
      tempPassword,
    });

    onOpenChange(false);

    if (
      (contextMode === "business" ||
        (contextMode === "tenant-hub" && effectiveScope === "tenant")) &&
      onRequestLocalCreateRole
    ) {
      onRequestLocalCreateRole();
      return;
    }

    const encodedReturn = encodeURIComponent(pathname);
    if (effectiveScope === "platform") {
      router.push(
        `/dashboard/p/roles?scope=platform&createRole=1&returnTo=${encodedReturn}`
      );
      return;
    }

    if (effectiveScope === "business" && effectiveBusinessId) {
      router.push(
        `/dashboard/b/${effectiveBusinessId}/users?tab=roles&createRole=1&returnTo=${encodedReturn}`
      );
      return;
    }

    router.push(`/dashboard/t/team?tab=roles&createRole=1&returnTo=${encodedReturn}`);
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(t("copied"));
    } catch {
      toast.error(t("errors.generic"));
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!activeRole) {
      toast.error(t("errors.role_not_found"));
      return;
    }
    if (effectiveScope === "business" && !effectiveBusinessId) {
      toast.error(t("errors.business_required"));
      return;
    }

    startTransition(async () => {
      if (method === "direct") {
        const res = await createStaffDirectAction({
          scope: effectiveScope,
          tenantId: effectiveScope === "tenant" ? tenantId : null,
          businessId: effectiveBusinessId,
          roleId: activeRole.id,
          name,
          email,
          temporaryPassword: tempPassword,
          businessScope: effectiveScope === "tenant" ? businessScope : "all",
          selectedBusinessIds:
            effectiveScope === "tenant" && businessScope === "selected"
              ? selectedBusinessIds
              : [],
          locale,
        });

        if (!res.ok) {
          toast.error(
            t(`errors.${res.error}`, { defaultValue: t("errors.generic") })
          );
          return;
        }

        clearDraft();
        setCreatedResult({
          kind: "direct",
          email: res.data.email,
          signInUrl: res.data.signInUrl,
          existingAccountReused: res.data.existingAccountReused,
          temporaryPassword: res.data.temporaryPassword,
        });
        toast.success(t("staffCreatedSuccess"));
        router.refresh();
      } else {
        const res = await createStaffInvitationAction({
          scope: effectiveScope,
          tenantId: effectiveScope === "tenant" ? tenantId : null,
          businessId: effectiveBusinessId,
          roleId: activeRole.id,
          email,
          businessScope: effectiveScope === "tenant" ? businessScope : "all",
          selectedBusinessIds:
            effectiveScope === "tenant" && businessScope === "selected"
              ? selectedBusinessIds
              : [],
          locale,
        });

        if (!res.ok) {
          toast.error(
            t(`errors.${res.error}`, { defaultValue: t("errors.generic") })
          );
          return;
        }

        clearDraft();
        setCreatedResult({
          kind: "invite",
          email: email.trim().toLowerCase(),
          inviteUrl: res.data.inviteUrl,
        });
        toast.success(t("inviteCreatedSuccess"));
        router.refresh();
      }
    });
  };

  const canCreateRoleForCurrentTarget =
    effectiveScope !== "business" || Boolean(effectiveBusinessId);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {method === "direct" ? (
              <UserPlusIcon className="size-4" />
            ) : (
              <Link2Icon className="size-4" />
            )}
            <span>
              {method === "direct" ? t("addUserTitle") : t("inviteUserTitle")}
            </span>
          </DialogTitle>
          <DialogDescription>
            {fixedBusinessSlug
              ? t("businessTargetHint", { slug: fixedBusinessSlug })
              : contextMode === "platform"
                ? t("platformTargetHint")
                : t("tenantHubTargetHint")}
          </DialogDescription>
        </DialogHeader>

        {createdResult ? (
          <div className="flex flex-col gap-4 py-2">
            <div className="rounded-lg border border-primary/30 bg-primary/5 p-4">
              <p className="text-sm font-semibold text-foreground">
                {createdResult.kind === "direct"
                  ? t("credentialsReadyTitle")
                  : t("inviteLinkReadyTitle")}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {createdResult.kind === "direct"
                  ? createdResult.existingAccountReused
                    ? t("existingAccountReusedNote")
                    : t("oneTimePasswordNote")
                  : t("inviteLinkNote")}
              </p>

              <div className="mt-3 flex flex-col gap-2.5">
                <div className="flex flex-col gap-1">
                  <span className="text-[11px] font-medium text-muted-foreground">
                    {t("emailLabel")}
                  </span>
                  <div className="flex items-center justify-between gap-2 rounded-md border border-border bg-background px-2.5 py-1.5 font-mono text-xs">
                    <span className="truncate">{createdResult.email}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      aria-label={t("copy")}
                      onClick={() => copyToClipboard(createdResult.email)}
                    >
                      <CopyIcon className="size-3.5" />
                    </Button>
                  </div>
                </div>

                {createdResult.kind === "direct" &&
                  createdResult.temporaryPassword && (
                    <div className="flex flex-col gap-1">
                      <span className="text-[11px] font-medium text-muted-foreground">
                        {t("oneTimePasswordLabel")}
                      </span>
                      <div className="flex items-center justify-between gap-2 rounded-md border border-border bg-background px-2.5 py-1.5 font-mono text-xs">
                        <span className="truncate">
                          {createdResult.temporaryPassword}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          aria-label={t("copy")}
                          onClick={() =>
                            copyToClipboard(createdResult.temporaryPassword!)
                          }
                        >
                          <CopyIcon className="size-3.5" />
                        </Button>
                      </div>
                    </div>
                  )}

                <div className="flex flex-col gap-1">
                  <span className="text-[11px] font-medium text-muted-foreground">
                    {createdResult.kind === "direct"
                      ? t("signInUrlLabel")
                      : t("inviteUrlLabel")}
                  </span>
                  <div className="flex items-center justify-between gap-2 rounded-md border border-border bg-background px-2.5 py-1.5 font-mono text-xs">
                    <span className="truncate">
                      {createdResult.kind === "direct"
                        ? createdResult.signInUrl
                        : createdResult.inviteUrl}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      aria-label={t("copy")}
                      onClick={() =>
                        copyToClipboard(
                          createdResult.kind === "direct"
                            ? createdResult.signInUrl
                            : createdResult.inviteUrl
                        )
                      }
                    >
                      <CopyIcon className="size-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setCreatedResult(null);
                  setName("");
                  setEmail("");
                  setTempPassword(generateTempPassword());
                }}
              >
                {t("addAnother")}
              </Button>
              <Button type="button" onClick={() => handleOpenChange(false)}>
                {t("done")}
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-1">
            {/* Provisioning Mode Switcher */}
            <Tabs
              value={method}
              onValueChange={(v) => setMethod(v as ProvisionMethod)}
            >
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="direct" className="gap-1.5 text-xs">
                  <KeyRoundIcon className="size-3.5" />
                  <span>{t("methodDirectTab")}</span>
                </TabsTrigger>
                <TabsTrigger value="invite" className="gap-1.5 text-xs">
                  <Link2Icon className="size-3.5" />
                  <span>{t("methodInviteTab")}</span>
                </TabsTrigger>
              </TabsList>
            </Tabs>

            {/* Tenant Hub Scope Picker: Own (Tenant Staff) vs Business (Business Staff) */}
            {contextMode === "tenant-hub" && (
              <div className="flex flex-col gap-2">
                <Label>{t("staffLevelLabel")}</Label>
                <RadioGroup
                  value={selectedScope}
                  onValueChange={(v) => handleScopeChange(v as StaffScope)}
                  className="grid grid-cols-2 gap-2"
                >
                  <Label
                    htmlFor="staff-scope-tenant"
                    className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 transition-colors ${
                      selectedScope === "tenant"
                        ? "border-primary bg-primary/5"
                        : "border-border hover:bg-muted/40"
                    }`}
                  >
                    <RadioGroupItem
                      id="staff-scope-tenant"
                      value="tenant"
                      className="mt-0.5"
                    />
                    <span className="flex flex-col gap-0.5">
                      <span className="text-xs font-semibold text-foreground">
                        {t("scopeOwnTenantTitle")}
                      </span>
                      <span className="text-[11px] font-normal text-muted-foreground">
                        {t("scopeOwnTenantDesc")}
                      </span>
                    </span>
                  </Label>

                  <Label
                    htmlFor="staff-scope-business"
                    className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 transition-colors ${
                      selectedScope === "business"
                        ? "border-primary bg-primary/5"
                        : "border-border hover:bg-muted/40"
                    }`}
                  >
                    <RadioGroupItem
                      id="staff-scope-business"
                      value="business"
                      className="mt-0.5"
                    />
                    <span className="flex flex-col gap-0.5">
                      <span className="text-xs font-semibold text-foreground">
                        {t("scopeBusinessTitle")}
                      </span>
                      <span className="text-[11px] font-normal text-muted-foreground">
                        {t("scopeBusinessDesc")}
                      </span>
                    </span>
                  </Label>
                </RadioGroup>
              </div>
            )}

            {/* Business Dropdown when creating Business Staff from Tenant Hub */}
            {contextMode === "tenant-hub" && selectedScope === "business" && (
              <div className="flex flex-col gap-1.5">
                <Label>{t("selectBusinessLabel")}</Label>
                {businesses.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    {t("noBusinessesForStaff")}
                  </p>
                ) : (
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button
                          type="button"
                          variant="outline"
                          className="w-full justify-between"
                        />
                      }
                    >
                      <span className="font-mono text-xs">
                        {activeBusiness?.slug ?? t("chooseBusiness")}
                      </span>
                      <ChevronDownIcon className="size-4 text-muted-foreground" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="w-72">
                      {businesses.map((biz) => (
                        <DropdownMenuItem
                          key={biz.id}
                          onClick={() => handleBusinessSelect(biz.id)}
                          className="flex items-center justify-between gap-2"
                        >
                          <span className="font-mono text-xs">{biz.slug}</span>
                          {biz.id === activeBusiness?.id && (
                            <CheckIcon className="size-3.5" />
                          )}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
            )}

            {/* Role Picker with inline + Add Role */}
            <div className="flex flex-col gap-1.5">
              <Label>{t("roleLabel")}</Label>
              {availableRoles.length === 0 ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-border bg-muted/30 px-3 py-2.5">
                  <span className="text-xs text-muted-foreground">
                    {t("noRolesAvailableForTarget")}
                  </span>
                  {canCreateRoleForCurrentTarget && (
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      className="gap-1"
                      onClick={handleAddRoleClick}
                    >
                      <PlusIcon className="size-3.5" />
                      <span>{t("addRoleAction")}</span>
                    </Button>
                  )}
                </div>
              ) : (
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full justify-between"
                      />
                    }
                  >
                    <span className="flex items-center gap-2">
                      <span>{activeRole?.name}</span>
                      {activeRole && (
                        <Badge variant="outline" className="font-mono text-[10px]">
                          {activeRole.key}
                        </Badge>
                      )}
                    </span>
                    <ChevronDownIcon className="size-4 text-muted-foreground" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="w-72">
                    {availableRoles.map((r) => (
                      <DropdownMenuItem
                        key={r.id}
                        onClick={() => setSelectedRoleId(r.id)}
                        className="flex items-center justify-between gap-2"
                      >
                        <span className="flex items-center gap-2">
                          <span>{r.name}</span>
                          <span className="font-mono text-[11px] text-muted-foreground">
                            {r.key}
                          </span>
                        </span>
                        {r.id === activeRole?.id && (
                          <CheckIcon className="size-3.5" />
                        )}
                      </DropdownMenuItem>
                    ))}
                    {canCreateRoleForCurrentTarget && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={handleAddRoleClick}
                          className="gap-1.5 font-medium text-primary"
                        >
                          <PlusIcon className="size-3.5" />
                          <span>{t("addRoleAction")}</span>
                        </DropdownMenuItem>
                      </>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>

            {/* Tenant Staff Business Access Scope */}
            {effectiveScope === "tenant" && businesses.length > 0 && (
              <div className="flex flex-col gap-2 rounded-lg border border-border p-3">
                <Label className="text-xs">{t("businessAccessLabel")}</Label>
                <RadioGroup
                  value={businessScope}
                  onValueChange={(v) =>
                    setBusinessScope(v as "all" | "selected")
                  }
                  className="flex flex-wrap gap-4"
                >
                  <Label
                    htmlFor="biz-access-all"
                    className="flex cursor-pointer items-center gap-2 text-xs"
                  >
                    <RadioGroupItem id="biz-access-all" value="all" />
                    <span>{t("businessAccessAll")}</span>
                  </Label>
                  <Label
                    htmlFor="biz-access-selected"
                    className="flex cursor-pointer items-center gap-2 text-xs"
                  >
                    <RadioGroupItem id="biz-access-selected" value="selected" />
                    <span>{t("businessAccessSelected")}</span>
                  </Label>
                </RadioGroup>

                {businessScope === "selected" && (
                  <div className="mt-1 grid gap-1.5 sm:grid-cols-2">
                    {businesses.map((biz) => {
                      const cbId = `select-biz-${biz.id}`;
                      const checked = selectedBusinessIds.includes(biz.id);
                      return (
                        <Label
                          key={biz.id}
                          htmlFor={cbId}
                          className="flex cursor-pointer items-center gap-2 rounded-md border border-border px-2.5 py-1.5 text-xs"
                        >
                          <Checkbox
                            id={cbId}
                            checked={checked}
                            onCheckedChange={(val) =>
                              toggleSelectedBusiness(biz.id, Boolean(val))
                            }
                          />
                          <span className="truncate font-mono">{biz.slug}</span>
                        </Label>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <Separator />

            {/* User Identity Fields */}
            {method === "direct" && (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="staff-name">{t("fullNameLabel")}</Label>
                <Input
                  id="staff-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t("fullNamePlaceholder")}
                  required
                />
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="staff-email">{t("emailLabel")}</Label>
              <Input
                id="staff-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t("emailPlaceholder")}
                required
              />
            </div>

            {method === "direct" && (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="staff-otp">{t("oneTimePasswordLabel")}</Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    className="gap-1 text-xs"
                    onClick={() => setTempPassword(generateTempPassword())}
                  >
                    <RefreshCwIcon className="size-3" />
                    <span>{t("generatePassword")}</span>
                  </Button>
                </div>
                <Input
                  id="staff-otp"
                  value={tempPassword}
                  onChange={(e) => setTempPassword(e.target.value)}
                  className="font-mono text-xs"
                  minLength={8}
                  required
                />
                <p className="text-xs text-muted-foreground">
                  {t("oneTimePasswordHint")}
                </p>
              </div>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
              >
                {t("cancel")}
              </Button>
              <Button
                type="submit"
                disabled={
                  isPending ||
                  !activeRole ||
                  (effectiveScope === "business" && !effectiveBusinessId)
                }
              >
                {method === "direct"
                  ? t("createUserSubmit")
                  : t("sendInviteSubmit")}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
