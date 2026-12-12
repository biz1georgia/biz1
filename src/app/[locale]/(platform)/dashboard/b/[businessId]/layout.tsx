import { Suspense, type ReactNode } from "react";
import { notFound } from "next/navigation";
import {
  getBusinessManageAccess,
  getTenantAccess,
} from "@/modules/access/access";
import { requireAuth } from "@/modules/auth";

export const instant = false;

async function BusinessScopeGuard({
  locale,
  businessId,
  children,
}: {
  locale: string;
  businessId: string;
  children: ReactNode;
}) {
  await requireAuth(locale);
  const [canManage, canManageStaff] = await Promise.all([
    getBusinessManageAccess("business:read", businessId),
    getTenantAccess("staff:manage", { businessId }),
  ]);

  if (!canManage && !canManageStaff) {
    notFound();
  }

  return <>{children}</>;
}

export default async function BusinessScopeLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string; businessId: string }>;
}) {
  const { locale, businessId } = await params;

  return (
    <Suspense fallback={null}>
      <BusinessScopeGuard locale={locale} businessId={businessId}>
        {children}
      </BusinessScopeGuard>
    </Suspense>
  );
}
