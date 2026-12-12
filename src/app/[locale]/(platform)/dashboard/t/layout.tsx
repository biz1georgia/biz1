import { Suspense, type ReactNode } from "react";
import { notFound } from "next/navigation";
import { listMyMemberships } from "@/modules/access/access";
import { requireAuth } from "@/modules/auth";

export const instant = false;

async function TenantScopeGuard({
  locale,
  children,
}: {
  locale: string;
  children: ReactNode;
}) {
  await requireAuth(locale);
  const memberships = await listMyMemberships();
  if (!memberships || memberships.tenants.length === 0) {
    notFound();
  }

  return <>{children}</>;
}

export default async function TenantScopeLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  return (
    <Suspense fallback={null}>
      <TenantScopeGuard locale={locale}>{children}</TenantScopeGuard>
    </Suspense>
  );
}
