"use client";

import { useState, useTransition } from "react";
import { CheckIcon, ChevronDownIcon, SaveIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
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
import {
  PLUGIN_KEYS,
  type PluginEntitlementStatus,
  type PluginKey,
} from "@/modules/plugins/registry";
import { updateTenantDefaultsSettingsAction } from "../actions";
import {
  ENTITLEMENT_OPTIONS,
  type TenantDefaultsSettings,
} from "../schemas";

interface TenantDefaultsFormProps {
  initialSettings: TenantDefaultsSettings;
}

export function TenantDefaultsForm({
  initialSettings,
}: TenantDefaultsFormProps) {
  const t = useTranslations("AdminTenants");
  const tPlugins = useTranslations("Plugins");
  const [maxBusinesses, setMaxBusinesses] = useState(
    String(initialSettings.defaultMaxBusinessesPerTenant)
  );
  const [sharedCustomers, setSharedCustomers] = useState(
    initialSettings.defaultSharedCustomersEnabled
  );
  const [entitlements, setEntitlements] = useState(
    initialSettings.defaultPluginEntitlements
  );
  const [isPending, startTransition] = useTransition();

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    const parsedMax = Number.parseInt(maxBusinesses, 10);
    if (Number.isNaN(parsedMax) || parsedMax < 1 || parsedMax > 100) {
      toast.error(t("settingsSaveError"));
      return;
    }

    startTransition(async () => {
      const result = await updateTenantDefaultsSettingsAction({
        defaultMaxBusinessesPerTenant: parsedMax,
        defaultSharedCustomersEnabled: sharedCustomers,
        defaultPluginEntitlements: entitlements,
      });

      if (!result.ok) {
        toast.error(t("settingsSaveError"));
        return;
      }

      toast.success(t("settingsSaved"));
    });
  };

  const setPluginEntitlement = (
    key: PluginKey,
    status: PluginEntitlementStatus
  ) => {
    setEntitlements((prev) => ({ ...prev, [key]: status }));
  };

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t("settingsCardTitle")}</CardTitle>
          <CardDescription>{t("settingsCardDescription")}</CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="default-max-businesses">
                {t("defaultMaxBusinessesLabel")}
              </Label>
              <Input
                id="default-max-businesses"
                type="number"
                min={1}
                max={100}
                value={maxBusinesses}
                onChange={(e) => setMaxBusinesses(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                {t("defaultMaxBusinessesHint")}
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label>{t("sharedCustomersLabel")}</Label>
              <div>
                <Button
                  type="button"
                  size="sm"
                  variant={sharedCustomers ? "default" : "outline"}
                  onClick={() => setSharedCustomers((prev) => !prev)}
                >
                  {sharedCustomers ? t("enabled") : t("disabled")}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                {t("sharedCustomersHint")}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <div>
              <h3 className="text-sm font-medium text-foreground">
                {t("defaultPluginEntitlementsTitle")}
              </h3>
              <p className="text-xs text-muted-foreground">
                {t("defaultPluginEntitlementsHint")}
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {PLUGIN_KEYS.map((key) => {
                const current = entitlements[key];
                return (
                  <div
                    key={key}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border p-3"
                  >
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
                        <span>{tPlugins(`entitlement.${current}`)}</span>
                        <ChevronDownIcon className="size-3.5 text-muted-foreground" />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-44">
                        {ENTITLEMENT_OPTIONS.map((opt) => (
                          <DropdownMenuItem
                            key={opt}
                            onClick={() => setPluginEntitlement(key, opt)}
                            className="flex items-center justify-between gap-2"
                          >
                            <span>{tPlugins(`entitlement.${opt}`)}</span>
                            {current === opt && (
                              <CheckIcon className="size-3.5" />
                            )}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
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
