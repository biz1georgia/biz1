"use client";

import { useState, useTransition } from "react";
import { CheckIcon, ChevronDownIcon, SaveIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { PLUGIN_KEYS, type PluginKey } from "@/modules/plugins/registry";
import { updateTenantDefaultsSettingsAction } from "../actions";
import {
  PLUGIN_PRICING_MODELS,
  policyToDefaultEntitlement,
  type PluginLivePolicy,
  type PluginPricingModel,
  type TenantDefaultsSettings,
} from "../schemas";

interface TenantDefaultsFormProps {
  initialSettings: TenantDefaultsSettings;
}

export function TenantDefaultsForm({
  initialSettings,
}: TenantDefaultsFormProps) {
  const t = useTranslations("AdminTenants");
  const [draftDemoLimit, setDraftDemoLimit] = useState(
    String(initialSettings.defaultMaxDraftDemoBusinesses)
  );
  const [trialLimit, setTrialLimit] = useState(
    String(initialSettings.defaultMaxTrialBusinesses)
  );
  const [paidLimit, setPaidLimit] = useState(
    String(initialSettings.defaultMaxPaidBusinesses)
  );
  const [sharedCustomers, setSharedCustomers] = useState(
    initialSettings.defaultSharedCustomersEnabled
  );
  const [policies, setPolicies] = useState<Record<PluginKey, PluginLivePolicy>>(
    initialSettings.pluginLivePolicies
  );
  const [isPending, startTransition] = useTransition();

  const updatePolicy = (
    key: PluginKey,
    patch: Partial<PluginLivePolicy>
  ) => {
    setPolicies((prev) => ({
      ...prev,
      [key]: { ...prev[key], ...patch },
    }));
  };

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    const parsedDraftDemo = Number.parseInt(draftDemoLimit, 10);
    const parsedTrial = Number.parseInt(trialLimit, 10);
    const parsedPaid = Number.parseInt(paidLimit, 10);

    if (
      Number.isNaN(parsedDraftDemo) ||
      parsedDraftDemo < 0 ||
      parsedDraftDemo > 100 ||
      Number.isNaN(parsedTrial) ||
      parsedTrial < 0 ||
      parsedTrial > 100 ||
      Number.isNaN(parsedPaid) ||
      parsedPaid < 1 ||
      parsedPaid > 1000
    ) {
      toast.error(t("settingsSaveError"));
      return;
    }

    startTransition(async () => {
      const result = await updateTenantDefaultsSettingsAction({
        defaultMaxDraftDemoBusinesses: parsedDraftDemo,
        defaultMaxTrialBusinesses: parsedTrial,
        defaultMaxPaidBusinesses: parsedPaid,
        defaultSharedCustomersEnabled: sharedCustomers,
        pluginLivePolicies: policies,
        defaultPluginEntitlements: {
          website: policyToDefaultEntitlement(policies.website),
          users: policyToDefaultEntitlement(policies.users),
          ai_assistant: policyToDefaultEntitlement(policies.ai_assistant),
          booking: policyToDefaultEntitlement(policies.booking),
        },
      });

      if (!result.ok) {
        toast.error(t("settingsSaveError"));
        return;
      }

      toast.success(t("settingsSaved"));
    });
  };

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t("settingsCardTitle")}</CardTitle>
          <CardDescription>{t("settingsCardDescription")}</CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-6">
          {/* 3-Bucket Global Quotas */}
          <div className="flex flex-col gap-3">
            <div>
              <h3 className="text-sm font-medium text-foreground">
                {t("globalQuotasSectionTitle")}
              </h3>
              <p className="text-xs text-muted-foreground">
                {t("globalQuotasSectionDescription")}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="flex flex-col gap-1.5 rounded-lg border border-border p-3.5">
                <Label htmlFor="default-draft-demo-limit">
                  {t("globalDraftDemoLabel")}
                </Label>
                <Input
                  id="default-draft-demo-limit"
                  type="number"
                  min={0}
                  max={100}
                  value={draftDemoLimit}
                  onChange={(e) => setDraftDemoLimit(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  {t("globalDraftDemoHint")}
                </p>
              </div>

              <div className="flex flex-col gap-1.5 rounded-lg border border-border p-3.5">
                <Label htmlFor="default-trial-limit">
                  {t("globalTrialLabel")}
                </Label>
                <Input
                  id="default-trial-limit"
                  type="number"
                  min={0}
                  max={100}
                  value={trialLimit}
                  onChange={(e) => setTrialLimit(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  {t("globalTrialHint")}
                </p>
              </div>

              <div className="flex flex-col gap-1.5 rounded-lg border border-border p-3.5">
                <Label htmlFor="default-paid-limit">
                  {t("globalPaidLabel")}
                </Label>
                <Input
                  id="default-paid-limit"
                  type="number"
                  min={1}
                  max={1000}
                  value={paidLimit}
                  onChange={(e) => setPaidLimit(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  {t("globalPaidHint")}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3.5">
            <div className="flex flex-col gap-0.5">
              <Label>{t("sharedCustomersLabel")}</Label>
              <p className="text-xs text-muted-foreground">
                {t("sharedCustomersHint")}
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant={sharedCustomers ? "default" : "outline"}
              onClick={() => setSharedCustomers((prev) => !prev)}
            >
              {sharedCustomers ? t("enabled") : t("disabled")}
            </Button>
          </div>

          <Separator />

          {/* Section 1: Draft (Demo) Policy */}
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-medium text-foreground">
                  {t("draftSectionTitle")}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {t("draftSectionDescription")}
                </p>
              </div>
              <Badge variant="secondary">{t("draftAlwaysFreeBadge")}</Badge>
            </div>

            <div className="grid gap-2 sm:grid-cols-4">
              {PLUGIN_KEYS.map((key) => (
                <div
                  key={key}
                  className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3 py-2 text-xs"
                >
                  <span className="font-medium text-foreground">
                    {t(`moduleNames.${key}`)}
                  </span>
                  <Badge variant="outline" className="text-[10px]">
                    {t("pricingModels.free")}
                  </Badge>
                </div>
              ))}
            </div>
          </div>

          <Separator />

          {/* Section 2: Live (Publish) Pricing & Entitlement Policy */}
          <div className="flex flex-col gap-3">
            <div>
              <h3 className="text-sm font-medium text-foreground">
                {t("liveSectionTitle")}
              </h3>
              <p className="text-xs text-muted-foreground">
                {t("liveSectionDescription")}
              </p>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {PLUGIN_KEYS.map((key) => {
                const policy = policies[key];
                const hasTrial =
                  policy.model === "trial_monthly" ||
                  policy.model === "trial_yearly";
                const isPaid = policy.model !== "free";

                return (
                  <div
                    key={key}
                    className="flex flex-col gap-3 rounded-lg border border-border p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-foreground">
                        {t(`moduleNames.${key}`)}
                      </span>
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={
                            <Button
                              type="button"
                              variant="outline"
                              size="xs"
                              className="gap-1.5"
                            />
                          }
                        >
                          <span>{t(`pricingModels.${policy.model}`)}</span>
                          <ChevronDownIcon className="size-3.5 text-muted-foreground" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-52">
                          {PLUGIN_PRICING_MODELS.map(
                            (model: PluginPricingModel) => (
                              <DropdownMenuItem
                                key={model}
                                onClick={() => updatePolicy(key, { model })}
                                className="flex items-center justify-between gap-2"
                              >
                                <span>{t(`pricingModels.${model}`)}</span>
                                {policy.model === model && (
                                  <CheckIcon className="size-3.5" />
                                )}
                              </DropdownMenuItem>
                            )
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>

                    {isPaid && (
                      <div className="grid grid-cols-2 gap-2.5">
                        {hasTrial && (
                          <div className="flex flex-col gap-1">
                            <Label
                              htmlFor={`trial-days-${key}`}
                              className="text-xs text-muted-foreground"
                            >
                              {t("trialDaysLabel")}
                            </Label>
                            <Input
                              id={`trial-days-${key}`}
                              type="number"
                              min={1}
                              max={90}
                              value={policy.trialDays}
                              onChange={(e) =>
                                updatePolicy(key, {
                                  trialDays: Math.max(
                                    0,
                                    Number.parseInt(e.target.value || "0", 10)
                                  ),
                                })
                              }
                            />
                          </div>
                        )}
                        <div className="flex flex-col gap-1">
                          <Label
                            htmlFor={`price-${key}`}
                            className="text-xs text-muted-foreground"
                          >
                            {t("priceAmountLabel")} ({policy.currency})
                          </Label>
                          <Input
                            id={`price-${key}`}
                            type="number"
                            min={0}
                            step="0.01"
                            value={policy.priceAmount}
                            onChange={(e) =>
                              updatePolicy(key, {
                                priceAmount: Math.max(
                                  0,
                                  Number.parseFloat(e.target.value || "0")
                                ),
                              })
                            }
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </CardContent>

        <CardFooter className="border-t py-3">
          <Button type="submit" size="sm" disabled={isPending} className="gap-1.5">
            <SaveIcon className="size-3.5" />
            <span>{isPending ? t("saving") : t("saveSettings")}</span>
          </Button>
        </CardFooter>
      </Card>
    </form>
  );
}
