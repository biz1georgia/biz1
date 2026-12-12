import { Suspense } from "react";
import {
  Building2Icon,
  SlidersHorizontalIcon,
  SparklesIcon,
} from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import { requirePlatformPermission } from "@/modules/auth";
import {
  countPendingTrialRequests,
  getTenantDefaultsSettings,
  listExistingTenantsForAdmin,
} from "@/modules/platform-admin/queries";

export const instant = false;

async function AdminTenantsHubContent({ locale }: { locale: string }) {
  await requirePlatformPermission(locale, "tenant:read");

  const [defaults, tenants, pendingTrials, t] = await Promise.all([
    getTenantDefaultsSettings(),
    listExistingTenantsForAdmin(),
    countPendingTrialRequests(),
    getTranslations({ locale, namespace: "AdminTenants" }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          {t("title")}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("hubDescription")}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Link
          href="/dashboard/p/tenants/settings"
          className="group block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Card className="h-full transition-colors group-hover:border-primary/50 group-hover:bg-accent/40">
            <CardHeader>
              <div className="mb-1 flex items-center justify-between gap-2">
                <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <SlidersHorizontalIcon className="size-5" />
                </span>
                <Badge variant="outline" className="font-mono text-xs">
                  {defaults.defaultMaxDraftDemoBusinesses} /{" "}
                  {defaults.defaultMaxTrialBusinesses} /{" "}
                  {defaults.defaultMaxPaidBusinesses}
                </Badge>
              </div>
              <CardTitle className="text-base">
                {t("tenantsSettingsCardTitle")}
              </CardTitle>
              <CardDescription>
                {t("tenantsSettingsCardDescription")}
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>

        <Link
          href="/dashboard/p/tenants/list"
          className="group block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Card className="h-full transition-colors group-hover:border-primary/50 group-hover:bg-accent/40">
            <CardHeader>
              <div className="mb-1 flex items-center justify-between gap-2">
                <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Building2Icon className="size-5" />
                </span>
                <Badge variant="secondary" className="font-mono text-xs">
                  {tenants.length}
                </Badge>
              </div>
              <CardTitle className="text-base">
                {t("existingTenantsCardTitle")}
              </CardTitle>
              <CardDescription>
                {t("existingTenantsCardDescription")}
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>

        <Link
          href="/dashboard/p/tenants/trial-requests"
          className="group block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Card className="h-full transition-colors group-hover:border-primary/50 group-hover:bg-accent/40">
            <CardHeader>
              <div className="mb-1 flex items-center justify-between gap-2">
                <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <SparklesIcon className="size-5" />
                </span>
                <Badge
                  variant={pendingTrials > 0 ? "default" : "secondary"}
                  className="font-mono text-xs"
                >
                  {pendingTrials}
                </Badge>
              </div>
              <CardTitle className="text-base">
                {t("trialRequestsCardTitle")}
              </CardTitle>
              <CardDescription>
                {t("trialRequestsCardDescription")}
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>
      </div>
    </div>
  );
}

export default async function DashboardTenantsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <Suspense fallback={null}>
      <AdminTenantsHubContent locale={locale} />
    </Suspense>
  );
}
