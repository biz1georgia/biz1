import { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireUserType } from "@/modules/auth";

export const instant = false;

async function DashboardOverviewContent({ locale }: { locale: string }) {
  const current = await requireUserType(locale, [
    "businessOwner",
    "platformAdmin",
  ]);
  const t = await getTranslations("Dashboard");
  const tTypes = await getTranslations("UserTypes");
  const tRoles = await getTranslations("UserRoles");

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          {t("overviewTitle")}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("overviewDescription")}
        </p>
      </div>

      <Card className="max-w-lg">
        <CardHeader>
          <CardTitle>{t("accountCardTitle")}</CardTitle>
          <CardDescription>{current.user.name}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 text-sm">
          <div className="flex items-center justify-between gap-4">
            <span className="text-muted-foreground">{t("emailLabel")}</span>
            <span className="font-medium text-foreground">
              {current.user.email}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-muted-foreground">{t("userTypeLabel")}</span>
            <Badge variant="secondary">{tTypes(current.user.userType)}</Badge>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-muted-foreground">{t("roleLabel")}</span>
            <Badge variant="outline">{tRoles(current.user.role)}</Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default async function DashboardPage({
  params,
}: PageProps<"/[locale]/dashboard">) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <Suspense fallback={null}>
      <DashboardOverviewContent locale={locale} />
    </Suspense>
  );
}
