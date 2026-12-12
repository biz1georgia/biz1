import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { JoinBusinessButton } from "@/modules/access/components/JoinBusinessButton";
import { getMyBusinessMembership } from "@/modules/access/access";
import { requireAuth } from "@/modules/auth";

export const instant = false;

export default async function BusinessDashboardPage({
  params,
}: {
  params: Promise<{ locale: string; businessSlug: string }>;
}) {
  const { locale } = await params;
  const [current, membership, t] = await Promise.all([
    requireAuth(locale),
    getMyBusinessMembership(),
    getTranslations({ locale, namespace: "BusinessDashboard" }),
  ]);
  if (current.context.type !== "business" || !membership) notFound();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          {t("welcome", { name: current.user.name })}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("description")}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t("accountTitle")}</CardTitle>
          <CardDescription>{membership.slug}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <span className="text-sm text-muted-foreground">{t("emailLabel")}</span>
            <span className="truncate text-sm font-medium text-foreground">
              {current.user.email}
            </span>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        {membership.staff && (
          <Card>
            <CardHeader>
              <CardTitle>{t("staff")}</CardTitle>
              <CardDescription>{t("roleLabel")}</CardDescription>
            </CardHeader>
            <CardContent>
              <Badge variant="secondary">{membership.staff.roleName}</Badge>
            </CardContent>
          </Card>
        )}

        {membership.customerStatus && (
          <Card>
            <CardHeader>
              <CardTitle>{t("customer")}</CardTitle>
              <CardDescription>
                {membership.customerStatus === "blocked"
                  ? t("statusBlocked")
                  : t("statusActive")}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Badge
                variant={
                  membership.customerStatus === "blocked"
                    ? "destructive"
                    : "secondary"
                }
              >
                {membership.customerStatus === "blocked"
                  ? t("statusBlocked")
                  : t("statusActive")}
              </Badge>
            </CardContent>
          </Card>
        )}

        {membership.customerStatus === null && (
          <Card>
            <CardHeader>
              <CardTitle>{t("joinTitle")}</CardTitle>
              <CardDescription>{t("joinDescription")}</CardDescription>
            </CardHeader>
            <CardContent>
              <JoinBusinessButton />
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
