"use client";

import { useState, useTransition } from "react";
import {
  BotIcon,
  CalendarCheck2Icon,
  CheckIcon,
  ChevronDownIcon,
  ExternalLinkIcon,
  GlobeIcon,
  UsersIcon,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { AppLocale } from "@/i18n/routing";
import type { BusinessPluginRecord } from "@/modules/plugins/queries";
import {
  canPublishPlugin,
  type PluginEntitlementStatus,
  type PluginKey,
} from "@/modules/plugins/registry";
import { buildSubdomainUrl } from "@/modules/websites/urls";
import { updateBusinessPluginAdminAction } from "../actions";
import type { AdminBusinessDetail } from "../queries";
import { ENTITLEMENT_OPTIONS } from "../schemas";

interface BusinessPluginAdminGridProps {
  detail: AdminBusinessDetail;
}

const PLUGIN_ICONS: Record<PluginKey, typeof GlobeIcon> = {
  website: GlobeIcon,
  users: UsersIcon,
  ai_assistant: BotIcon,
  booking: CalendarCheck2Icon,
};

export function BusinessPluginAdminGrid({
  detail,
}: BusinessPluginAdminGridProps) {
  const locale = useLocale() as AppLocale;
  const t = useTranslations("AdminTenants");
  const tPlugins = useTranslations("Plugins");
  const tDash = useTranslations("Dashboard");

  const [plugins, setPlugins] = useState<BusinessPluginRecord[]>(
    detail.plugins
  );
  const [isPending, startTransition] = useTransition();

  const updatePlugin = (
    pluginKey: PluginKey,
    next: {
      enabledInDraft: boolean;
      enabledInLive: boolean;
      entitlementStatus: PluginEntitlementStatus;
    }
  ) => {
    startTransition(async () => {
      const result = await updateBusinessPluginAdminAction({
        businessId: detail.id,
        pluginKey,
        ...next,
      });

      if (!result.ok) {
        toast.error(t("settingsSaveError"));
        return;
      }

      setPlugins((prev) =>
        prev.map((item) =>
          item.pluginKey === pluginKey ? { ...item, ...result.data } : item
        )
      );
      toast.success(tPlugins("updated"));
    });
  };

  const siteUrl = buildSubdomainUrl(detail.slug, locale);

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {plugins.map((plugin) => {
        const Icon = PLUGIN_ICONS[plugin.pluginKey];
        const canPublish = canPublishPlugin(plugin.entitlementStatus);

        return (
          <Card key={plugin.pluginKey}>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Icon className="size-4 text-muted-foreground" />
                  <span>{t(`moduleNames.${plugin.pluginKey}`)}</span>
                </CardTitle>
                <Badge variant={canPublish ? "secondary" : "destructive"}>
                  {tPlugins(`entitlement.${plugin.entitlementStatus}`)}
                </Badge>
              </div>
              <CardDescription>
                {t(`moduleDescriptions.${plugin.pluginKey}`)}
              </CardDescription>
            </CardHeader>

            <CardContent className="flex flex-col gap-4">
              {/* Module-specific live metadata */}
              <div className="grid gap-2 rounded-lg border border-border bg-muted/30 p-3 text-xs">
                {plugin.pluginKey === "website" && (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-muted-foreground">
                        {t("metaBusinessType")}
                      </span>
                      <span className="font-medium text-foreground">
                        {detail.businessTypeName[locale] ??
                          detail.businessTypeId}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-muted-foreground">
                        {t("metaTemplateKey")}
                      </span>
                      <span className="font-mono text-foreground">
                        {detail.templateKey}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-muted-foreground">
                        {t("metaPublishStatus")}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <Badge
                          variant={
                            detail.status === "published"
                              ? "default"
                              : "outline"
                          }
                          className="text-[10px]"
                        >
                          {detail.status === "published"
                            ? tDash("statusPublishedShort")
                            : tDash("statusDraftShort")}
                        </Badge>
                        {detail.status === "published" && (
                          <a
                            href={siteUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={buttonVariants({
                              variant: "ghost",
                              size: "icon-xs",
                            })}
                            aria-label={detail.slug}
                          >
                            <ExternalLinkIcon className="size-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  </>
                )}

                {plugin.pluginKey === "users" && (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-muted-foreground">
                        {t("metaCustomersCount")}
                      </span>
                      <span className="font-mono font-medium text-foreground">
                        {detail.customersCount}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-muted-foreground">
                        {t("metaStaffCount")}
                      </span>
                      <span className="font-mono font-medium text-foreground">
                        {detail.staffCount}
                      </span>
                    </div>
                  </>
                )}

                {plugin.pluginKey === "ai_assistant" && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">
                      {t("metaAiMode")}
                    </span>
                    <span className="font-mono text-foreground">
                      demo_context
                    </span>
                  </div>
                )}

                {plugin.pluginKey === "booking" && (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-muted-foreground">
                        {t("metaBookingsTotal")}
                      </span>
                      <span className="font-mono font-medium text-foreground">
                        {detail.bookingsCount}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-muted-foreground">
                        {t("metaBookingsPending")}
                      </span>
                      <span className="font-mono font-medium text-foreground">
                        {detail.pendingBookingsCount}
                      </span>
                    </div>
                  </>
                )}
              </div>

              {/* Runtime Controls */}
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="xs"
                  variant={plugin.enabledInDraft ? "default" : "outline"}
                  disabled={isPending}
                  onClick={() =>
                    updatePlugin(plugin.pluginKey, {
                      enabledInDraft: !plugin.enabledInDraft,
                      enabledInLive: plugin.enabledInLive,
                      entitlementStatus: plugin.entitlementStatus,
                    })
                  }
                >
                  {plugin.enabledInDraft
                    ? tPlugins("draftEnabled")
                    : tPlugins("draftDisabled")}
                </Button>

                <Button
                  type="button"
                  size="xs"
                  variant={plugin.enabledInLive ? "default" : "outline"}
                  disabled={isPending || (!plugin.enabledInLive && !canPublish)}
                  onClick={() =>
                    updatePlugin(plugin.pluginKey, {
                      enabledInDraft: plugin.enabledInDraft,
                      enabledInLive: !plugin.enabledInLive,
                      entitlementStatus: plugin.entitlementStatus,
                    })
                  }
                >
                  {plugin.enabledInLive
                    ? tPlugins("liveEnabled")
                    : tPlugins("liveDisabled")}
                </Button>

                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        disabled={isPending}
                        className="ml-auto gap-1.5"
                      />
                    }
                  >
                    <span>
                      {tPlugins(`entitlement.${plugin.entitlementStatus}`)}
                    </span>
                    <ChevronDownIcon className="size-3.5 text-muted-foreground" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-44">
                    {ENTITLEMENT_OPTIONS.map((opt) => (
                      <DropdownMenuItem
                        key={opt}
                        onClick={() =>
                          updatePlugin(plugin.pluginKey, {
                            enabledInDraft: plugin.enabledInDraft,
                            enabledInLive:
                              opt === "locked" ? false : plugin.enabledInLive,
                            entitlementStatus: opt,
                          })
                        }
                        className="flex items-center justify-between gap-2"
                      >
                        <span>{tPlugins(`entitlement.${opt}`)}</span>
                        {plugin.entitlementStatus === opt && (
                          <CheckIcon className="size-3.5" />
                        )}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
