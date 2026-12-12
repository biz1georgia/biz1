import { Suspense } from "react";
import { ChevronRightIcon } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { requirePlatformPermission } from "@/modules/auth";
import { TrialRequestsManager } from "@/modules/platform-admin/components/TrialRequestsManager";
import { listTrialRequestsForAdmin } from "@/modules/platform-admin/queries";

export const instant = false;

async function AdminTrialRequestsContent({ locale }: { locale: string }) {
  await requirePlatformPermission(locale, "tenant:manage");

  const [requests, t] = await Promise.all([
    listTrialRequestsForAdmin(),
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
            {t("trialRequestsCardTitle")}
          </span>
        </nav>
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            {t("trialRequestsCardTitle")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("trialRequestsCardDescription")}
          </p>
        </div>
      </div>

      <TrialRequestsManager initialRequests={requests} />
    </div>
  );
}

export default async function DashboardTrialRequestsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <Suspense fallback={null}>
      <AdminTrialRequestsContent locale={locale} />
    </Suspense>
  );
}
