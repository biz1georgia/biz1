import { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Card, CardContent } from "@/components/ui/card";
import { AcceptInvitationCard } from "@/modules/access/components/AcceptInvitationCard";
import { getHostSession } from "@/modules/access/session";
import { getInvitationByToken } from "@/modules/access/staff-queries";

export const instant = false;

async function BusinessInviteGate({
  locale,
  token,
}: {
  locale: string;
  token: string;
}) {
  const [invitation, current, t] = await Promise.all([
    getInvitationByToken(token),
    getHostSession(),
    getTranslations({ locale, namespace: "Staff" }),
  ]);

  if (!invitation) {
    return (
      <Card className="w-full max-w-md">
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          {t("errors.invite_invalid_or_expired")}
        </CardContent>
      </Card>
    );
  }

  return (
    <AcceptInvitationCard
      token={token}
      invitation={invitation}
      signedInEmail={current?.user.email ?? null}
    />
  );
}

export default async function BusinessInvitePage({
  params,
}: {
  params: Promise<{ locale: string; businessSlug: string; token: string }>;
}) {
  const { locale, token } = await params;
  setRequestLocale(locale);

  return (
    <section className="flex flex-1 items-center justify-center bg-background px-4 py-12">
      <Suspense fallback={null}>
        <BusinessInviteGate locale={locale} token={token} />
      </Suspense>
    </section>
  );
}
