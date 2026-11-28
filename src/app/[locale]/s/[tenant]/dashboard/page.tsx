import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireBusinessUser } from "@/modules/business-users";
import { getTranslations } from "next-intl/server";

export const instant = false;

export default async function BusinessDashboardPage({
  params,
}: {
  params: Promise<{ locale: string; tenant: string }>;
}) {
  const { locale, tenant } = await params;
  const [viewer, t] = await Promise.all([
    requireBusinessUser(locale, tenant),
    getTranslations({ locale, namespace: "BusinessDashboard" }),
  ]);
  const roleLabels: Record<string, string> = {
    customer: t("roles.customer"),
    vip: t("roles.vip"),
    manager: t("roles.manager"),
    admin: t("roles.admin"),
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          {t("welcome", { name: viewer.name })}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("description")}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t("accountTitle")}</CardTitle>
          <CardDescription>{tenant}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div className="flex flex-col gap-1">
            <span className="text-sm text-muted-foreground">
              {t("accountTypeLabel")}
            </span>
            <Badge variant="secondary" className="w-fit">
              {viewer.type === "staff" ? t("staff") : t("customer")}
            </Badge>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-sm text-muted-foreground">
              {t("roleLabel")}
            </span>
            <span className="text-sm font-medium text-foreground">
              {roleLabels[viewer.role] ?? viewer.role}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-sm text-muted-foreground">
              {t("emailLabel")}
            </span>
            <span className="truncate text-sm font-medium text-foreground">
              {viewer.email}
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
