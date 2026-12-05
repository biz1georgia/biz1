import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getTenantAccess } from "@/modules/access/access";
import { requireAuth } from "@/modules/auth";
import { TenantBookingsManager } from "@/modules/booking/components/TenantBookingsManager";
import { listBusinessBookings } from "@/modules/booking/queries";
import { listBusinessPlugins } from "@/modules/plugins";
import { PluginManagementCard } from "@/modules/plugins/components/PluginManagementCard";

export const instant = false;

async function BusinessBookingContent({
  locale,
  businessId,
}: {
  locale: string;
  businessId: string;
}) {
  await requireAuth(locale);
  const access = await getTenantAccess("business:update", { businessId });
  if (!access) {
    notFound();
  }

  const [plugins, bookings, t] = await Promise.all([
    listBusinessPlugins(businessId),
    listBusinessBookings(businessId),
    getTranslations({ locale, namespace: "Plugins" }),
  ]);
  const bookingPlugin = plugins.find((p) => p.pluginKey === "booking")!;

  return (
    <div className="flex flex-col gap-6">
      <PluginManagementCard
        businessId={businessId}
        plugin={bookingPlugin}
        title={t("bookingTitle")}
        description={t("bookingDescription")}
      />
      <TenantBookingsManager
        businessId={businessId}
        initialBookings={bookings}
      />
    </div>
  );
}

export default async function BusinessBookingPage({
  params,
}: {
  params: Promise<{ locale: string; businessId: string }>;
}) {
  const { locale, businessId } = await params;
  setRequestLocale(locale);

  return (
    <Suspense fallback={null}>
      <BusinessBookingContent locale={locale} businessId={businessId} />
    </Suspense>
  );
}
