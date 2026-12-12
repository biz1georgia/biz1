import { Suspense } from "react";
import { setRequestLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { ForceChangePasswordCard } from "@/modules/access/components/ForceChangePasswordCard";
import { doesUserRequirePasswordChange } from "@/modules/access/staff-queries";
import { requireAuth } from "@/modules/auth";

export const instant = false;

async function ChangePasswordGate({ locale }: { locale: string }) {
  const current = await requireAuth(locale);
  const mustChange = await doesUserRequirePasswordChange(current.user.id);
  if (!mustChange) {
    redirect({ href: "/dashboard", locale });
  }

  return <ForceChangePasswordCard email={current.user.email} />;
}

export default async function PlatformChangePasswordPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <Suspense fallback={null}>
      <ChangePasswordGate locale={locale} />
    </Suspense>
  );
}
