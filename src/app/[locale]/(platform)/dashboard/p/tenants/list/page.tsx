import { Suspense } from "react";
import { Building2Icon, ChevronRightIcon } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import { requirePlatformPermission } from "@/modules/auth";
import { listExistingTenantsForAdmin } from "@/modules/platform-admin/queries";

export const instant = false;

async function AdminTenantsListContent({ locale }: { locale: string }) {
  await requirePlatformPermission(locale, "tenant:read");

  const [tenants, t] = await Promise.all([
    listExistingTenantsForAdmin(),
    getTranslations({ locale, namespace: "AdminTenants" }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <nav className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Link href="/dashboard/p/tenants" className="hover:text-foreground">
            {t("title")}
          </Link>
          <ChevronRightIcon className="size-3.5" />
          <span className="font-medium text-foreground">
            {t("existingTenantsCardTitle")}
          </span>
        </nav>
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            {t("existingTenantsCardTitle")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("existingTenantsCardDescription")}
          </p>
        </div>
      </div>

      {tenants.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            {t("emptyTenants")}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tenants.map((item) => (
            <Link
              key={item.id}
              href={`/dashboard/p/tenants/${item.id}`}
              className="group block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Card
                size="sm"
                className="h-full transition-colors group-hover:border-primary/50 group-hover:bg-accent/40"
              >
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Building2Icon className="size-4 text-muted-foreground" />
                      <span className="truncate">{item.name}</span>
                    </CardTitle>
                    {item.isSystemDemo && (
                      <Badge variant="outline" className="text-[10px]">
                        {t("systemDemoBadge")}
                      </Badge>
                    )}
                  </div>
                  {item.ownerEmail && (
                    <CardDescription className="truncate text-xs">
                      {item.ownerEmail}
                    </CardDescription>
                  )}
                </CardHeader>

                <CardContent className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
                    <Badge variant="outline" className="text-[10px]">
                      {t("quotaShortDraft", {
                        used: item.usage.draftDemo,
                        limit: item.effectiveQuotas.draftDemo,
                      })}
                    </Badge>
                    <Badge variant="outline" className="text-[10px]">
                      {t("quotaShortTrial", {
                        used: item.usage.trial,
                        limit: item.effectiveQuotas.trial,
                      })}
                    </Badge>
                    <Badge variant="secondary" className="text-[10px]">
                      {t("quotaShortPaid", {
                        used: item.usage.paid,
                        limit: item.effectiveQuotas.paid,
                      })}
                    </Badge>
                  </div>
                  {item.hasCustomOverride && (
                    <Badge variant="default" className="text-[10px]">
                      {t("customOverrideBadge")}
                    </Badge>
                  )}
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default async function DashboardTenantsListPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <Suspense fallback={null}>
      <AdminTenantsListContent locale={locale} />
    </Suspense>
  );
}
