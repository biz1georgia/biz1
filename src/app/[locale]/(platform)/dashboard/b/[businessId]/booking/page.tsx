import { Suspense } from "react";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { db } from "@/db";
import { business } from "@/db/schema";
import { getTenantAccess } from "@/modules/access/access";
import { requireAuth } from "@/modules/auth";
import { TenantBookingsManager } from "@/modules/booking/components/TenantBookingsManager";
import { listBusinessBookings } from "@/modules/booking/queries";
import { listBusinessPlugins } from "@/modules/plugins";
import { PluginManagementCard } from "@/modules/plugins/components/PluginManagementCard";
import { TourBookingsManager } from "@/modules/tours/components/TourBookingsManager";
import { listBusinessBookingsRich } from "@/modules/tours/queries";
import {
  isTourSiteContent,
  tourSiteContentSchema,
} from "@/modules/tours/schemas";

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

  const [bizRow] = await db
    .select({
      businessTypeId: business.businessTypeId,
      content: business.content,
    })
    .from(business)
    .where(eq(business.id, businessId))
    .limit(1);
  if (!bizRow) notFound();

  const isToursBusiness =
    bizRow.businessTypeId === "private-tours" ||
    isTourSiteContent(bizRow.content);

  const [plugins, t] = await Promise.all([
    listBusinessPlugins(businessId),
    getTranslations({ locale, namespace: "Plugins" }),
  ]);
  const bookingPlugin = plugins.find((p) => p.pluginKey === "booking")!;

  if (isToursBusiness) {
    const [richBookings] = await Promise.all([
      listBusinessBookingsRich(businessId),
    ]);
    const parsedContent = tourSiteContentSchema.safeParse(bizRow.content);
    const vehicles = parsedContent.success ? parsedContent.data.vehicles : [];

    return (
      <div className="flex flex-col gap-6">
        <PluginManagementCard
          businessId={businessId}
          plugin={bookingPlugin}
          title={t("bookingTitle")}
          description={t("bookingDescription")}
        />
        <TourBookingsManager
          businessId={businessId}
          vehicles={vehicles}
          initialBookings={richBookings}
          canManage
        />
      </div>
    );
  }

  const bookings = await listBusinessBookings(businessId);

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
