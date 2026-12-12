import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { db } from "@/db";
import { business } from "@/db/schema";
import {
  getBusinessStaffAccess,
  getMyBusinessMembership,
} from "@/modules/access/access";
import { JoinBusinessButton } from "@/modules/access/components/JoinBusinessButton";
import { requireAuth } from "@/modules/auth";
import { TenantBookingsManager } from "@/modules/booking/components/TenantBookingsManager";
import { listBusinessBookings } from "@/modules/booking/queries";
import { CustomerBookingsList } from "@/modules/tours/components/CustomerBookingsList";
import { TourBookingsManager } from "@/modules/tours/components/TourBookingsManager";
import {
  listBusinessBookingsRich,
  listMyCustomerBookings,
} from "@/modules/tours/queries";
import { isTourSiteContent } from "@/modules/tours/schemas";
import { parseAnyWebsiteContent } from "@/modules/websites/content-union";

export const instant = false;

export default async function BusinessDashboardPage({
  params,
}: {
  params: Promise<{ locale: string; businessSlug: string }>;
}) {
  const { locale } = await params;
  const [current, membership, t] = await Promise.all([
    requireAuth(locale),
    getMyBusinessMembership(),
    getTranslations({ locale, namespace: "BusinessDashboard" }),
  ]);
  if (current.context.type !== "business" || !membership) notFound();

  const [staffReadAccess, staffManageAccess, businessRows, myBookings] =
    await Promise.all([
      membership.staff
        ? getBusinessStaffAccess("booking:read")
        : Promise.resolve(null),
      membership.staff
        ? getBusinessStaffAccess("booking:manage")
        : Promise.resolve(null),
      db
        .select({
          businessTypeId: business.businessTypeId,
          content: business.content,
          publishedContent: business.publishedContent,
        })
        .from(business)
        .where(eq(business.id, membership.businessId))
        .limit(1),
      listMyCustomerBookings(membership.businessId, current.user.id),
    ]);

  const bizRow = businessRows[0];
  const parsedContent = bizRow
    ? parseAnyWebsiteContent(bizRow.publishedContent ?? bizRow.content)
    : null;
  const tourVehicles =
    parsedContent?.success && isTourSiteContent(parsedContent.data)
      ? parsedContent.data.vehicles
      : [];
  const isPrivateTours = bizRow?.businessTypeId === "private-tours";

  const canViewStaffBookings = Boolean(staffReadAccess || staffManageAccess);
  const canManageStaffBookings = Boolean(staffManageAccess);

  const [staffRichBookings, staffStandardBookings] = canViewStaffBookings
    ? isPrivateTours
      ? [await listBusinessBookingsRich(membership.businessId), []]
      : [[], await listBusinessBookings(membership.businessId)]
    : [[], []];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          {t("welcome", { name: current.user.name })}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("description")}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t("accountTitle")}</CardTitle>
          <CardDescription>{membership.slug}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <span className="text-sm text-muted-foreground">{t("emailLabel")}</span>
            <span className="truncate text-sm font-medium text-foreground">
              {current.user.email}
            </span>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        {membership.staff && (
          <Card>
            <CardHeader>
              <CardTitle>{t("staff")}</CardTitle>
              <CardDescription>{t("roleLabel")}</CardDescription>
            </CardHeader>
            <CardContent>
              <Badge variant="secondary">{membership.staff.roleName}</Badge>
            </CardContent>
          </Card>
        )}

        {membership.customerStatus && (
          <Card>
            <CardHeader>
              <CardTitle>{t("customer")}</CardTitle>
              <CardDescription>
                {membership.customerStatus === "blocked"
                  ? t("statusBlocked")
                  : t("statusActive")}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Badge
                variant={
                  membership.customerStatus === "blocked"
                    ? "destructive"
                    : "secondary"
                }
              >
                {membership.customerStatus === "blocked"
                  ? t("statusBlocked")
                  : t("statusActive")}
              </Badge>
            </CardContent>
          </Card>
        )}

        {membership.customerStatus === null && !membership.staff && (
          <Card>
            <CardHeader>
              <CardTitle>{t("joinTitle")}</CardTitle>
              <CardDescription>{t("joinDescription")}</CardDescription>
            </CardHeader>
            <CardContent>
              <JoinBusinessButton />
            </CardContent>
          </Card>
        )}
      </div>

      {/* Business Staff Incoming Bookings & Fleet Schedule */}
      {canViewStaffBookings && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            {t("staffBookingsHeading")}
          </h2>
          {isPrivateTours ? (
            <TourBookingsManager
              businessId={membership.businessId}
              vehicles={tourVehicles}
              initialBookings={staffRichBookings}
              canManage={canManageStaffBookings}
            />
          ) : (
            <TenantBookingsManager
              businessId={membership.businessId}
              initialBookings={staffStandardBookings}
              canManage={canManageStaffBookings}
            />
          )}
        </section>
      )}

      {/* Customer's Own Bookings (shown to customers or anyone who has booked) */}
      {(membership.customerStatus === "active" ||
        !canViewStaffBookings ||
        myBookings.length > 0) && <CustomerBookingsList bookings={myBookings} />}
    </div>
  );
}
