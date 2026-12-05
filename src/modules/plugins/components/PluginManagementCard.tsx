"use client";

import { useState, useTransition } from "react";
import { SparklesIcon } from "lucide-react";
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
import { toggleBusinessPluginAction } from "../actions";
import type { BusinessPluginRecord } from "../queries";
import { canPublishPlugin } from "../registry";
import { RequestTrialDialog } from "./RequestTrialDialog";

interface PluginManagementCardProps {
  businessId: string;
  plugin: BusinessPluginRecord;
  title: string;
  description: string;
}

export function PluginManagementCard({
  businessId,
  plugin,
  title,
  description,
}: PluginManagementCardProps) {
  const t = useTranslations("Plugins");
  const [enabledInDraft, setEnabledInDraft] = useState(plugin.enabledInDraft);
  const [enabledInLive, setEnabledInLive] = useState(plugin.enabledInLive);
  const [trialDialogOpen, setTrialDialogOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const canPublish = canPublishPlugin(plugin.entitlementStatus);

  const handleToggle = (nextDraft: boolean, nextLive: boolean) => {
    if (nextLive && !canPublish) {
      setTrialDialogOpen(true);
      return;
    }

    startTransition(async () => {
      const result = await toggleBusinessPluginAction({
        businessId,
        pluginKey: plugin.pluginKey,
        enabledInDraft: nextDraft,
        enabledInLive: nextLive,
      });

      if (!result.ok) {
        if (result.error === "entitlement_required") {
          setTrialDialogOpen(true);
          return;
        }
        toast.error(t("updateError"));
        return;
      }

      setEnabledInDraft(result.data.enabledInDraft);
      setEnabledInLive(result.data.enabledInLive);
      toast.success(t("updated"));
    });
  };

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-lg">{title}</CardTitle>
            <div className="flex items-center gap-1.5">
              <Badge variant="outline">{t("draftFreeBadge")}</Badge>
              <Badge variant={canPublish ? "secondary" : "destructive"}>
                {t(`entitlement.${plugin.entitlementStatus}`)}
              </Badge>
            </div>
          </div>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            size="sm"
            variant={enabledInDraft ? "default" : "outline"}
            disabled={isPending}
            onClick={() => handleToggle(!enabledInDraft, enabledInLive)}
          >
            {enabledInDraft ? t("draftEnabled") : t("draftDisabled")}
          </Button>

          <Button
            type="button"
            size="sm"
            variant={enabledInLive ? "default" : "outline"}
            disabled={isPending}
            onClick={() => handleToggle(enabledInDraft, !enabledInLive)}
          >
            {enabledInLive ? t("liveEnabled") : t("liveDisabled")}
          </Button>

          {!canPublish && (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => setTrialDialogOpen(true)}
              className="gap-1.5"
            >
              <SparklesIcon className="size-3.5" />
              <span>{t("requestTrialButton")}</span>
            </Button>
          )}

          {!canPublish && (
            <p className="w-full text-xs text-muted-foreground">
              {t("draftAlwaysFreeHint")}
            </p>
          )}
        </CardContent>
      </Card>

      <RequestTrialDialog
        open={trialDialogOpen}
        onOpenChange={setTrialDialogOpen}
        businessId={businessId}
        pluginKey={plugin.pluginKey}
        pluginLabel={title}
      />
    </>
  );
}
