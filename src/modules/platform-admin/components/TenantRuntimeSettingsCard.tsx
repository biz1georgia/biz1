"use client";

import { useState, useTransition } from "react";
import { RotateCcwIcon, SaveIcon } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useRouter } from "@/i18n/navigation";
import { updateTenantRuntimeAction } from "../actions";
import type { TenantQuotaLimits, TenantQuotaOverrides } from "../schemas";

interface TenantRuntimeSettingsCardProps {
  tenantId: string;
  initialOverrides: TenantQuotaOverrides;
  globalDefaults: TenantQuotaLimits;
  initialSharedCustomers: boolean;
}

export function TenantRuntimeSettingsCard({
  tenantId,
  initialOverrides,
  globalDefaults,
  initialSharedCustomers,
}: TenantRuntimeSettingsCardProps) {
  const t = useTranslations("AdminTenants");
  const router = useRouter();

  const [draftDemoInput, setDraftDemoInput] = useState(
    initialOverrides.maxDraftDemoBusinesses !== null
      ? String(initialOverrides.maxDraftDemoBusinesses)
      : ""
  );
  const [trialInput, setTrialInput] = useState(
    initialOverrides.maxTrialBusinesses !== null
      ? String(initialOverrides.maxTrialBusinesses)
      : ""
  );
  const [paidInput, setPaidInput] = useState(
    initialOverrides.maxPaidBusinesses !== null
      ? String(initialOverrides.maxPaidBusinesses)
      : ""
  );
  const [sharedCustomers, setSharedCustomers] = useState(
    initialSharedCustomers
  );
  const [isPending, startTransition] = useTransition();

  const parseNullableInt = (
    raw: string,
    min: number,
    max: number
  ): { ok: true; value: number | null } | { ok: false } => {
    const trimmed = raw.trim();
    if (!trimmed) return { ok: true, value: null };
    const parsed = Number.parseInt(trimmed, 10);
    if (Number.isNaN(parsed) || parsed < min || parsed > max) {
      return { ok: false };
    }
    return { ok: true, value: parsed };
  };

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    const draftDemo = parseNullableInt(draftDemoInput, 0, 100);
    const trial = parseNullableInt(trialInput, 0, 100);
    const paid = parseNullableInt(paidInput, 1, 1000);

    if (!draftDemo.ok || !trial.ok || !paid.ok) {
      toast.error(t("settingsSaveError"));
      return;
    }

    startTransition(async () => {
      const result = await updateTenantRuntimeAction({
        tenantId,
        maxDraftDemoBusinesses: draftDemo.value,
        maxTrialBusinesses: trial.value,
        maxPaidBusinesses: paid.value,
        sharedCustomersEnabled: sharedCustomers,
      });

      if (!result.ok) {
        toast.error(t("settingsSaveError"));
        return;
      }

      toast.success(t("tenantUpdated"));
      router.refresh();
    });
  };

  const handleResetToDefaults = () => {
    setDraftDemoInput("");
    setTrialInput("");
    setPaidInput("");
    startTransition(async () => {
      const result = await updateTenantRuntimeAction({
        tenantId,
        maxDraftDemoBusinesses: null,
        maxTrialBusinesses: null,
        maxPaidBusinesses: null,
        sharedCustomersEnabled: sharedCustomers,
      });

      if (!result.ok) {
        toast.error(t("settingsSaveError"));
        return;
      }

      toast.success(t("tenantUpdated"));
      router.refresh();
    });
  };

  const hasAnyOverride =
    draftDemoInput.trim() !== "" ||
    trialInput.trim() !== "" ||
    paidInput.trim() !== "";

  return (
    <Card size="sm">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-sm">
              {t("existingTenantSettingsTitle")}
            </CardTitle>
            <CardDescription className="text-xs">
              {t("existingTenantSettingsDescription")}
            </CardDescription>
          </div>

          {hasAnyOverride && (
            <Button
              type="button"
              variant="outline"
              size="xs"
              disabled={isPending}
              onClick={handleResetToDefaults}
              className="gap-1.5"
            >
              <RotateCcwIcon className="size-3" />
              <span>{t("resetToGlobalDefaults")}</span>
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSave} className="flex flex-col gap-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="flex flex-col gap-1.5 rounded-lg border border-border p-3">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="tenant-draft-demo-limit" className="text-xs">
                  {t("globalDraftDemoLabel")}
                </Label>
                <Badge
                  variant={draftDemoInput.trim() ? "default" : "secondary"}
                  className="text-[10px]"
                >
                  {draftDemoInput.trim()
                    ? t("customOverrideBadge")
                    : t("globalDefaultBadge", {
                        value: globalDefaults.draftDemo,
                      })}
                </Badge>
              </div>
              <Input
                id="tenant-draft-demo-limit"
                type="number"
                min={0}
                max={100}
                placeholder={String(globalDefaults.draftDemo)}
                value={draftDemoInput}
                onChange={(e) => setDraftDemoInput(e.target.value)}
              />
            </div>

            <div className="flex flex-col gap-1.5 rounded-lg border border-border p-3">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="tenant-trial-limit" className="text-xs">
                  {t("globalTrialLabel")}
                </Label>
                <Badge
                  variant={trialInput.trim() ? "default" : "secondary"}
                  className="text-[10px]"
                >
                  {trialInput.trim()
                    ? t("customOverrideBadge")
                    : t("globalDefaultBadge", { value: globalDefaults.trial })}
                </Badge>
              </div>
              <Input
                id="tenant-trial-limit"
                type="number"
                min={0}
                max={100}
                placeholder={String(globalDefaults.trial)}
                value={trialInput}
                onChange={(e) => setTrialInput(e.target.value)}
              />
            </div>

            <div className="flex flex-col gap-1.5 rounded-lg border border-border p-3">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="tenant-paid-limit" className="text-xs">
                  {t("globalPaidLabel")}
                </Label>
                <Badge
                  variant={paidInput.trim() ? "default" : "secondary"}
                  className="text-[10px]"
                >
                  {paidInput.trim()
                    ? t("customOverrideBadge")
                    : t("globalDefaultBadge", { value: globalDefaults.paid })}
                </Badge>
              </div>
              <Input
                id="tenant-paid-limit"
                type="number"
                min={1}
                max={1000}
                placeholder={String(globalDefaults.paid)}
                value={paidInput}
                onChange={(e) => setPaidInput(e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Label className="text-xs">{t("sharedCustomersLabel")}</Label>
              <Button
                type="button"
                size="xs"
                variant={sharedCustomers ? "default" : "outline"}
                onClick={() => setSharedCustomers((prev) => !prev)}
              >
                {sharedCustomers ? t("enabled") : t("disabled")}
              </Button>
            </div>

            <Button
              type="submit"
              size="sm"
              disabled={isPending}
              className="gap-1.5"
            >
              <SaveIcon className="size-3.5" />
              <span>{isPending ? t("saving") : t("saveSettings")}</span>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
