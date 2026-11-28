"use client";

import {
  Building2Icon,
  ExternalLinkIcon,
  GlobeIcon,
  StoreIcon,
  UsersIcon,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { AppLocale } from "@/i18n/routing";
import type { AdminTenantSummary } from "../queries";

interface AdminTenantsExplorerProps {
  tenants: AdminTenantSummary[];
}

function getBusinessUrl(slug: string, locale: AppLocale): string {
  const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN?.trim();
  const localePath = locale === "ka" ? "" : `/${locale}`;
  if (rootDomain) {
    return `https://${slug}.${rootDomain}${localePath}`;
  }
  return `http://${slug}.localhost:3000${localePath}`;
}

export function AdminTenantsExplorer({ tenants }: AdminTenantsExplorerProps) {
  const locale = useLocale() as AppLocale;
  const t = useTranslations("AdminTenants");
  const tTypes = useTranslations("UserTypes");

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          {t("title")}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("description")}</p>
      </div>

      {tenants.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            {t("emptyTenants")}
          </CardContent>
        </Card>
      ) : (
        <Card size="sm">
          <CardContent>
            <Accordion>
              {tenants.map((tenant) => (
                <AccordionItem key={tenant.id} value={tenant.id}>
                  <AccordionTrigger className="items-center hover:no-underline">
                    <div className="flex flex-1 flex-wrap items-center justify-between gap-2 pr-3">
                      <div className="flex items-center gap-2.5">
                        <Building2Icon className="size-4 shrink-0 text-muted-foreground" />
                        <div className="flex flex-col text-left">
                          <span className="text-sm font-medium text-foreground">
                            {tenant.ownerName}
                          </span>
                          <span className="text-xs font-normal text-muted-foreground">
                            {tenant.ownerEmail}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Badge variant="secondary" className="text-[11px]">
                          {tTypes(tenant.ownerUserType)}
                        </Badge>
                        <Badge variant="outline" className="font-mono text-[11px]">
                          {tenant.businesses.length}/{tenant.maxBusinesses}{" "}
                          {t("businessesQuota")}
                        </Badge>
                      </div>
                    </div>
                  </AccordionTrigger>

                  <AccordionContent className="pl-6">
                    {tenant.businesses.length === 0 ? (
                      <p className="py-2 text-xs text-muted-foreground">
                        {t("noBusinesses")}
                      </p>
                    ) : (
                      <Accordion className="rounded-lg border border-border bg-background/60 px-3">
                        {tenant.businesses.map((biz) => {
                          const siteUrl = getBusinessUrl(biz.slug, locale);
                          return (
                            <AccordionItem key={biz.id} value={biz.id}>
                              <AccordionTrigger className="items-center hover:no-underline">
                                <div className="flex flex-1 flex-wrap items-center justify-between gap-2 pr-3">
                                  <div className="flex items-center gap-2">
                                    <StoreIcon className="size-4 shrink-0 text-muted-foreground" />
                                    <span className="font-mono text-sm font-medium text-foreground">
                                      {biz.slug}
                                    </span>
                                    <span className="text-xs text-muted-foreground">
                                      ({biz.businessTypeName[locale] ?? biz.businessTypeId})
                                    </span>
                                  </div>

                                  <div className="flex items-center gap-1.5">
                                    {biz.isTemplate && (
                                      <Badge variant="secondary" className="text-[11px]">
                                        {t("templateBadge")}
                                      </Badge>
                                    )}
                                    <Badge
                                      variant={
                                        biz.status === "published"
                                          ? "default"
                                          : "outline"
                                      }
                                      className="text-[11px]"
                                    >
                                      {biz.status === "published"
                                        ? t("statusPublished")
                                        : t("statusDraft")}
                                    </Badge>
                                  </div>
                                </div>
                              </AccordionTrigger>

                              <AccordionContent className="pt-1 pb-3">
                                <Tabs defaultValue="website" className="w-full">
                                  <TabsList>
                                    <TabsTrigger value="website" className="gap-1.5">
                                      <GlobeIcon className="size-3.5" />
                                      <span>{t("tabs.website")}</span>
                                    </TabsTrigger>
                                    <TabsTrigger value="users" className="gap-1.5">
                                      <UsersIcon className="size-3.5" />
                                      <span>
                                        {t("tabs.users")} ({biz.usersCount})
                                      </span>
                                    </TabsTrigger>
                                  </TabsList>

                                  <TabsContent value="website" className="pt-2">
                                    <div className="grid gap-3 rounded-lg border border-border bg-card p-3 text-sm sm:grid-cols-2">
                                      <div className="flex flex-col gap-0.5">
                                        <span className="text-xs text-muted-foreground">
                                          {t("website.subdomain")}
                                        </span>
                                        <span className="font-mono text-xs text-foreground">
                                          {biz.slug}.localhost:3000
                                        </span>
                                      </div>

                                      <div className="flex flex-col gap-0.5">
                                        <span className="text-xs text-muted-foreground">
                                          {t("website.businessType")}
                                        </span>
                                        <span className="text-xs font-medium text-foreground">
                                          {biz.businessTypeName[locale] ?? biz.businessTypeId}
                                        </span>
                                      </div>

                                      <div className="flex flex-col gap-0.5">
                                        <span className="text-xs text-muted-foreground">
                                          {t("website.theme")}
                                        </span>
                                        <span className="font-mono text-xs text-foreground">
                                          {biz.themePreset}
                                        </span>
                                      </div>

                                      {biz.status === "published" && !biz.hasUnpublishedChanges && (
                                        <div className="flex items-end">
                                          <a
                                            href={siteUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className={buttonVariants({
                                              variant: "outline",
                                              size: "xs",
                                              className: "gap-1.5 no-underline!",
                                            })}
                                          >
                                            <span>{t("website.openSite")}</span>
                                            <ExternalLinkIcon className="size-3" />
                                          </a>
                                        </div>
                                      )}
                                    </div>
                                  </TabsContent>

                                  <TabsContent value="users" className="pt-2">
                                    <div className="rounded-lg border border-border bg-card p-4 text-center text-xs text-muted-foreground">
                                      {t("users.empty")}
                                    </div>
                                  </TabsContent>
                                </Tabs>
                              </AccordionContent>
                            </AccordionItem>
                          );
                        })}
                      </Accordion>
                    )}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
