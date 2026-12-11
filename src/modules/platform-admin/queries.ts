import "server-only";

import { and, asc, count, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  business,
  businessBooking,
  businessCustomer,
  businessPlugin,
  businessStaff,
  businessType,
  platformSetting,
  pluginTrialRequest,
  tenant,
  tenantMember,
  user,
  type LocalizedText,
} from "@/db/schema";
import {
  listBusinessPlugins,
  type BusinessPluginRecord,
} from "@/modules/plugins";
import {
  DEFAULT_PLUGIN_LIVE_POLICY,
  DEFAULT_TENANT_SETTINGS,
  resolveTenantQuotas,
  tenantDefaultsSettingsSchema,
  type TenantDefaultsSettings,
  type TenantQuotaLimits,
  type TenantQuotaOverrides,
  type TenantQuotaUsage,
} from "./schemas";

const TENANT_DEFAULTS_KEY = "tenant_defaults";

export async function getTenantDefaultsSettings(): Promise<TenantDefaultsSettings> {
  const [row] = await db
    .select()
    .from(platformSetting)
    .where(eq(platformSetting.key, TENANT_DEFAULTS_KEY))
    .limit(1);

  if (!row) return DEFAULT_TENANT_SETTINGS;

  const parsed = tenantDefaultsSettingsSchema.safeParse(row.value);
  if (!parsed.success) return DEFAULT_TENANT_SETTINGS;

  const fallbackPolicies = {
    website: {
      ...DEFAULT_PLUGIN_LIVE_POLICY,
      model:
        parsed.data.defaultPluginEntitlements.website === "free"
          ? ("free" as const)
          : ("trial_monthly" as const),
    },
    users: {
      ...DEFAULT_PLUGIN_LIVE_POLICY,
      model:
        parsed.data.defaultPluginEntitlements.users === "free"
          ? ("free" as const)
          : ("trial_monthly" as const),
    },
    ai_assistant: {
      ...DEFAULT_PLUGIN_LIVE_POLICY,
      model:
        parsed.data.defaultPluginEntitlements.ai_assistant === "free"
          ? ("free" as const)
          : ("trial_monthly" as const),
    },
    booking: {
      ...DEFAULT_PLUGIN_LIVE_POLICY,
      model:
        parsed.data.defaultPluginEntitlements.booking === "free"
          ? ("free" as const)
          : ("trial_monthly" as const),
    },
  };

  return {
    defaultMaxDraftDemoBusinesses:
      parsed.data.defaultMaxDraftDemoBusinesses ??
      parsed.data.defaultMaxBusinessesPerTenant ??
      DEFAULT_TENANT_SETTINGS.defaultMaxDraftDemoBusinesses,
    defaultMaxTrialBusinesses:
      parsed.data.defaultMaxTrialBusinesses ??
      DEFAULT_TENANT_SETTINGS.defaultMaxTrialBusinesses,
    defaultMaxPaidBusinesses:
      parsed.data.defaultMaxPaidBusinesses ??
      DEFAULT_TENANT_SETTINGS.defaultMaxPaidBusinesses,
    defaultSharedCustomersEnabled: parsed.data.defaultSharedCustomersEnabled,
    defaultPluginEntitlements: parsed.data.defaultPluginEntitlements,
    pluginLivePolicies: parsed.data.pluginLivePolicies ?? fallbackPolicies,
  };
}

export interface AdminTrialRequestItem {
  id: string;
  tenantId: string;
  tenantName: string;
  businessId: string;
  businessSlug: string;
  pluginKey: string;
  requesterEmail: string | null;
  requesterName: string | null;
  reason: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
  reviewedAt: string | null;
}

export async function listTrialRequestsForAdmin(): Promise<
  AdminTrialRequestItem[]
> {
  const rows = await db
    .select({
      request: pluginTrialRequest,
      tenantName: tenant.name,
      businessSlug: business.slug,
      requesterEmail: user.email,
      requesterName: user.name,
    })
    .from(pluginTrialRequest)
    .innerJoin(tenant, eq(pluginTrialRequest.tenantId, tenant.id))
    .innerJoin(business, eq(pluginTrialRequest.businessId, business.id))
    .leftJoin(user, eq(pluginTrialRequest.requestedByUserId, user.id))
    .orderBy(desc(pluginTrialRequest.createdAt))
    .limit(100);

  return rows.map((row) => ({
    id: row.request.id,
    tenantId: row.request.tenantId,
    tenantName: row.tenantName,
    businessId: row.request.businessId,
    businessSlug: row.businessSlug,
    pluginKey: row.request.pluginKey,
    requesterEmail: row.requesterEmail ?? null,
    requesterName: row.requesterName ?? null,
    reason: row.request.reason,
    status: row.request.status,
    createdAt: row.request.createdAt.toISOString(),
    reviewedAt: row.request.reviewedAt?.toISOString() ?? null,
  }));
}

export async function countPendingTrialRequests(): Promise<number> {
  const [row] = await db
    .select({ value: count() })
    .from(pluginTrialRequest)
    .where(eq(pluginTrialRequest.status, "pending"));
  return row?.value ?? 0;
}

export interface AdminTenantCardItem {
  id: string;
  name: string;
  effectiveQuotas: TenantQuotaLimits;
  hasCustomOverride: boolean;
  sharedCustomersEnabled: boolean;
  ownerName: string | null;
  ownerEmail: string | null;
  businessesCount: number;
  usage: TenantQuotaUsage;
  isSystemDemo: boolean;
  createdAt: string;
}

export async function listExistingTenantsForAdmin(): Promise<
  AdminTenantCardItem[]
> {
  const [defaults, tenants, owners, businesses, websitePlugins] =
    await Promise.all([
      getTenantDefaultsSettings(),
      db.select().from(tenant).orderBy(asc(tenant.createdAt)),
      db
        .select({
          tenantId: tenantMember.tenantId,
          name: user.name,
          email: user.email,
        })
        .from(tenantMember)
        .innerJoin(user, eq(tenantMember.userId, user.id))
        .where(eq(tenantMember.isSuperAdmin, true)),
      db
        .select({
          id: business.id,
          tenantId: business.tenantId,
          isTemplate: business.isTemplate,
          status: business.status,
        })
        .from(business),
      db
        .select({
          businessId: businessPlugin.businessId,
          entitlementStatus: businessPlugin.entitlementStatus,
        })
        .from(businessPlugin)
        .where(eq(businessPlugin.pluginKey, "website")),
    ]);

  const ownerByTenant = new Map(owners.map((o) => [o.tenantId, o]));
  const websiteEntitlementByBusiness = new Map(
    websitePlugins.map((p) => [p.businessId, p.entitlementStatus])
  );

  const bizByTenant = new Map<
    string,
    {
      total: number;
      templates: number;
      draftDemo: number;
      trial: number;
      paid: number;
    }
  >();

  for (const b of businesses) {
    const entry = bizByTenant.get(b.tenantId) ?? {
      total: 0,
      templates: 0,
      draftDemo: 0,
      trial: 0,
      paid: 0,
    };
    entry.total += 1;
    if (b.isTemplate) {
      entry.templates += 1;
    } else if (b.status === "draft") {
      entry.draftDemo += 1;
    } else {
      const ent = websiteEntitlementByBusiness.get(b.id);
      if (ent === "trial") {
        entry.trial += 1;
      } else {
        entry.paid += 1;
      }
    }
    bizByTenant.set(b.tenantId, entry);
  }

  return tenants.map((t) => {
    const owner = ownerByTenant.get(t.id);
    const stats = bizByTenant.get(t.id) ?? {
      total: 0,
      templates: 0,
      draftDemo: 0,
      trial: 0,
      paid: 0,
    };
    const isSystemDemo =
      t.name === "Platform Demo" ||
      (stats.total > 0 && stats.templates === stats.total);

    const overrides: TenantQuotaOverrides = {
      maxDraftDemoBusinesses: t.maxDraftDemoBusinesses,
      maxTrialBusinesses: t.maxTrialBusinesses,
      maxPaidBusinesses: t.maxPaidBusinesses,
    };

    return {
      id: t.id,
      name: t.name,
      effectiveQuotas: resolveTenantQuotas(overrides, defaults),
      hasCustomOverride:
        t.maxDraftDemoBusinesses !== null ||
        t.maxTrialBusinesses !== null ||
        t.maxPaidBusinesses !== null,
      sharedCustomersEnabled: t.sharedCustomersEnabled,
      ownerName: owner?.name ?? null,
      ownerEmail: owner?.email ?? null,
      businessesCount: stats.total,
      usage: {
        draftDemo: stats.draftDemo,
        trial: stats.trial,
        paid: stats.paid,
      },
      isSystemDemo,
      createdAt: t.createdAt.toISOString(),
    };
  });
}

export interface AdminTenantBusinessCard {
  id: string;
  slug: string;
  businessTypeId: string;
  businessTypeName: LocalizedText;
  templateKey: string;
  isTemplate: boolean;
  status: "draft" | "published";
  hasUnpublishedChanges: boolean;
}

export interface AdminTenantDetail {
  id: string;
  name: string;
  overrides: TenantQuotaOverrides;
  globalDefaults: TenantQuotaLimits;
  effectiveQuotas: TenantQuotaLimits;
  usage: TenantQuotaUsage;
  sharedCustomersEnabled: boolean;
  ownerName: string | null;
  ownerEmail: string | null;
  businesses: AdminTenantBusinessCard[];
}

export async function getTenantAdminDetail(
  tenantId: string
): Promise<AdminTenantDetail | null> {
  const [tenantRow] = await db
    .select()
    .from(tenant)
    .where(eq(tenant.id, tenantId))
    .limit(1);
  if (!tenantRow) return null;

  const [defaults, owners, bizRows, typeRows, websitePlugins] =
    await Promise.all([
      getTenantDefaultsSettings(),
      db
        .select({ name: user.name, email: user.email })
        .from(tenantMember)
        .innerJoin(user, eq(tenantMember.userId, user.id))
        .where(
          and(
            eq(tenantMember.tenantId, tenantId),
            eq(tenantMember.isSuperAdmin, true)
          )
        )
        .limit(1),
      db
        .select()
        .from(business)
        .where(eq(business.tenantId, tenantId))
        .orderBy(asc(business.createdAt)),
      db.select().from(businessType),
      db
        .select({
          businessId: businessPlugin.businessId,
          entitlementStatus: businessPlugin.entitlementStatus,
        })
        .from(businessPlugin)
        .where(eq(businessPlugin.pluginKey, "website")),
    ]);

  const typeMap = new Map<string, LocalizedText>(
    typeRows.map((t) => [t.id, t.name])
  );
  const websiteEntitlementByBusiness = new Map(
    websitePlugins.map((p) => [p.businessId, p.entitlementStatus])
  );

  const usage: TenantQuotaUsage = { draftDemo: 0, trial: 0, paid: 0 };
  for (const row of bizRows) {
    if (row.isTemplate) continue;
    if (row.status === "draft") {
      usage.draftDemo += 1;
    } else if (websiteEntitlementByBusiness.get(row.id) === "trial") {
      usage.trial += 1;
    } else {
      usage.paid += 1;
    }
  }

  const overrides: TenantQuotaOverrides = {
    maxDraftDemoBusinesses: tenantRow.maxDraftDemoBusinesses,
    maxTrialBusinesses: tenantRow.maxTrialBusinesses,
    maxPaidBusinesses: tenantRow.maxPaidBusinesses,
  };

  return {
    id: tenantRow.id,
    name: tenantRow.name,
    overrides,
    globalDefaults: {
      draftDemo: defaults.defaultMaxDraftDemoBusinesses,
      trial: defaults.defaultMaxTrialBusinesses,
      paid: defaults.defaultMaxPaidBusinesses,
    },
    effectiveQuotas: resolveTenantQuotas(overrides, defaults),
    usage,
    sharedCustomersEnabled: tenantRow.sharedCustomersEnabled,
    ownerName: owners[0]?.name ?? null,
    ownerEmail: owners[0]?.email ?? null,
    businesses: bizRows.map((row) => ({
      id: row.id,
      slug: row.slug,
      businessTypeId: row.businessTypeId,
      businessTypeName: typeMap.get(row.businessTypeId) ?? {
        ka: row.businessTypeId,
        en: row.businessTypeId,
        ru: row.businessTypeId,
      },
      templateKey: row.templateKey,
      isTemplate: row.isTemplate,
      status: row.status,
      hasUnpublishedChanges:
        row.status === "published" &&
        JSON.stringify(row.content) !==
          JSON.stringify(row.publishedContent ?? null),
    })),
  };
}

export interface AdminBusinessDetail {
  id: string;
  tenantId: string;
  tenantName: string;
  slug: string;
  businessTypeId: string;
  businessTypeName: LocalizedText;
  templateKey: string;
  isTemplate: boolean;
  status: "draft" | "published";
  hasUnpublishedChanges: boolean;
  customersCount: number;
  staffCount: number;
  bookingsCount: number;
  pendingBookingsCount: number;
  plugins: BusinessPluginRecord[];
}

export async function getBusinessAdminDetail(
  tenantId: string,
  businessId: string
): Promise<AdminBusinessDetail | null> {
  const [row] = await db
    .select({
      business,
      tenantName: tenant.name,
      businessTypeName: businessType.name,
    })
    .from(business)
    .innerJoin(tenant, eq(business.tenantId, tenant.id))
    .innerJoin(businessType, eq(business.businessTypeId, businessType.id))
    .where(and(eq(business.id, businessId), eq(business.tenantId, tenantId)))
    .limit(1);

  if (!row) return null;

  const [
    [customerCountRow],
    [staffCountRow],
    [bookingCountRow],
    [pendingBookingCountRow],
    plugins,
  ] = await Promise.all([
    db
      .select({ value: count() })
      .from(businessCustomer)
      .where(eq(businessCustomer.businessId, businessId)),
    db
      .select({ value: count() })
      .from(businessStaff)
      .where(eq(businessStaff.businessId, businessId)),
    db
      .select({ value: count() })
      .from(businessBooking)
      .where(eq(businessBooking.businessId, businessId)),
    db
      .select({ value: count() })
      .from(businessBooking)
      .where(
        and(
          eq(businessBooking.businessId, businessId),
          eq(businessBooking.status, "pending")
        )
      ),
    listBusinessPlugins(businessId),
  ]);

  return {
    id: row.business.id,
    tenantId: row.business.tenantId,
    tenantName: row.tenantName,
    slug: row.business.slug,
    businessTypeId: row.business.businessTypeId,
    businessTypeName: row.businessTypeName,
    templateKey: row.business.templateKey,
    isTemplate: row.business.isTemplate,
    status: row.business.status,
    hasUnpublishedChanges:
      row.business.status === "published" &&
      JSON.stringify(row.business.content) !==
        JSON.stringify(row.business.publishedContent ?? null),
    customersCount: customerCountRow?.value ?? 0,
    staffCount: staffCountRow?.value ?? 0,
    bookingsCount: bookingCountRow?.value ?? 0,
    pendingBookingsCount: pendingBookingCountRow?.value ?? 0,
    plugins,
  };
}
