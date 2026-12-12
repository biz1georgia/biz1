import { Suspense } from "react";
import { setRequestLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { ForceChangePasswordCard } from "@/modules/access/components/ForceChangePasswordCard";
import { doesUserRequirePasswordChange } from "@/modules/access/staff-queries";
import { requireAuth } from "@/modules/auth";

export const instant = false;

async function BusinessChangePasswordGate({ locale }: { locale: string }) {
  const current = await requireAuth(locale);
  const mustChange = await doesUserRequirePasswordChange(current.user.id);
  if (!mustChange) {
    redirect({ href: "/dashboard", locale });
  }

  return <ForceChangePasswordCard email={current.user.email} />;
}

export default async function BusinessChangePasswordPage({
  params,
}: {
  params: Promise<{ locale: string; businessSlug: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <section className="flex flex-1 items-center justify-center bg-background px-4 py-12">
      <Suspense fallback={null}>
        <BusinessChangePasswordGate locale={locale} />
      </Suspense>
    </section>
  );
}
