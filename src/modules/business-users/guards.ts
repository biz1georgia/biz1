import { eq } from "drizzle-orm";
import { redirect } from "@/i18n/navigation";
import { db } from "@/db";
import { business } from "@/db/schema";
import { getCurrentSession } from "@/modules/auth";
import {
  getBusinessUserSession,
  type BusinessUserSessionViewer,
} from "./session";
import { isBusinessMember } from "./queries";
import type { TenantUserRole } from "./roles";

async function getBusinessIdBySlug(slug: string): Promise<string | null> {
  const rows = await db
    .select({ id: business.id })
    .from(business)
    .where(eq(business.slug, slug.trim().toLowerCase()))
    .limit(1);
  return rows[0]?.id ?? null;
}

export async function requireBusinessUser(
  locale: string,
  slug: string
): Promise<BusinessUserSessionViewer> {
  const viewer = await getBusinessUserSession();
  const businessId = await getBusinessIdBySlug(slug);

  if (!viewer || !businessId || viewer.businessId !== businessId) {
    redirect({ href: `/s/${slug}/signin`, locale });
  }

  return viewer!;
}

export async function requireBusinessMember(
  locale: string,
  businessId: string,
  allowedRoles: readonly TenantUserRole[]
) {
  const current = await getCurrentSession();
  if (!current) {
    redirect({ href: "/signin", locale });
  }

  const allowed = await isBusinessMember(
    current!.user.id,
    businessId,
    allowedRoles
  );
  if (!allowed) {
    redirect({ href: "/dashboard", locale });
  }

  return current;
}