"use client";

import { useState, useTransition } from "react";
import { SaveIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateTenantRuntimeAction } from "../actions";

interface TenantRuntimeSettingsCardProps {
  tenantId: string;
  initialMaxBusinesses: number;
  initialSharedCustomers: boolean;
}

export function TenantRuntimeSettingsCard({
  tenantId,
  initialMaxBusinesses,
  initialSharedCustomers,
}: TenantRuntimeSettingsCardProps) {
  const t = useTranslations("AdminTenants");
  const [maxBusinesses, setMaxBusinesses] = useState(
    String(initialMaxBusinesses)
  );
  const [sharedCustomers, setSharedCustomers] = useState(
    initialSharedCustomers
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
      const result = await updateTenantRuntimeAction({
        tenantId,
        maxBusinesses: parsedMax,
        sharedCustomersEnabled: sharedCustomers,
      });

      if (!result.ok) {
        toast.error(t("settingsSaveError"));
        return;
      }

      toast.success(t("tenantUpdated"));
    });
  };

  return (
    <Card size="sm">
      <CardContent>
        <form
          onSubmit={handleSave}
          className="flex flex-wrap items-end gap-4"
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="tenant-max-businesses">
              {t("allowedBusinessesLabel")}
            </Label>
            <Input
              id="tenant-max-businesses"
              type="number"
              min={1}
              max={100}
              value={maxBusinesses}
              onChange={(e) => setMaxBusinesses(e.target.value)}
              className="w-28"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>{t("sharedCustomersLabel")}</Label>
            <Button
              type="button"
              size="sm"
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
            className="ml-auto gap-1.5"
          >
            <SaveIcon className="size-3.5" />
            <span>{isPending ? t("saving") : t("saveSettings")}</span>
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
