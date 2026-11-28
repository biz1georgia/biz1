import { Suspense } from "react";
import { setRequestLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { requireAuth } from "@/modules/auth";
import { listMyMemberships } from "@/modules/access/access";
import { OnboardingForm } from "@/modules/auth/components/OnboardingForm";

export const instant = false;

async function OnboardingGate({ locale }: { locale: string }) {
  const current = await requireAuth(locale);
  if (current.context.type !== "platform") {
    redirect({ href: "/dashboard", locale });
  }

  const memberships = await listMyMemberships();
  if (memberships?.platform || memberships?.tenants.length) {
    redirect({ href: "/dashboard", locale });
  }

  return <OnboardingForm />;
}

export default async function OnboardingPage({
  params,
}: PageProps<"/[locale]/onboarding">) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <section className="flex flex-1 items-center justify-center bg-background px-4 py-12">
      <Suspense fallback={null}>
        <OnboardingGate locale={locale} />
      </Suspense>
    </section>
  );
}
