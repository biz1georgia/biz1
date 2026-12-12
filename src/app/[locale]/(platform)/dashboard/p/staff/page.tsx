import { Suspense } from "react";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { getPlatformAccess } from "@/modules/access/access";
import { PlatformStaffManager } from "@/modules/access/components/PlatformStaffManager";
import { listPlatformStaffData } from "@/modules/access/staff-queries";
import { requireAuth } from "@/modules/auth";

export const instant = false;

async function PlatformStaffContent({ locale }: { locale: string }) {
  await requireAuth(locale);
  const access = await getPlatformAccess("staff:manage");
  if (!access) notFound();

  const data = await listPlatformStaffData();

  return (
    <PlatformStaffManager
      staff={data.staff}
      roles={data.roles}
      invitations={data.invitations}
    />
  );
}

export default async function PlatformStaffPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <Suspense fallback={null}>
      <PlatformStaffContent locale={locale} />
    </Suspense>
  );
}
