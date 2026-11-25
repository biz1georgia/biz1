import { Suspense, type ReactNode } from "react";
import { redirect } from "@/i18n/navigation";
import { getCurrentSession, getPostAuthRedirectPath } from "@/modules/auth";

export const instant = false;

async function AuthLayoutGuard({
  locale,
  children,
}: {
  locale: string;
  children: ReactNode;
}) {
  const current = await getCurrentSession();
  if (current) {
    redirect({
      href: getPostAuthRedirectPath(current.user),
      locale,
    });
  }

  return <>{children}</>;
}

export default async function AuthLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  return (
    <section className="flex flex-1 items-center justify-center bg-background px-4 py-12">
      <Suspense fallback={null}>
        <AuthLayoutGuard locale={locale}>{children}</AuthLayoutGuard>
      </Suspense>
    </section>
  );
}
