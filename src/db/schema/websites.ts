import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export interface LocalizedText {
  ka: string;
  en: string;
  ru: string;
}

export const businessStatusEnum = pgEnum("business_status", [
  "draft",
  "published",
]);

export const pluginEntitlementStatusEnum = pgEnum(
  "plugin_entitlement_status",
  ["free", "trial", "paid", "locked"]
);

export const bookingStatusEnum = pgEnum("booking_status", [
  "pending",
  "confirmed",
  "cancelled",
]);

export const trialRequestStatusEnum = pgEnum("trial_request_status", [
  "pending",
  "approved",
  "rejected",
]);

/**
 * Tenant container for businesses and their scoped memberships.
 */
export const tenant = pgTable(
  "tenant",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    maxDraftDemoBusinesses: integer("max_draft_demo_businesses"),
    maxTrialBusinesses: integer("max_trial_businesses"),
    maxPaidBusinesses: integer("max_paid_businesses"),
    sharedCustomersEnabled: boolean("shared_customers_enabled")
      .default(false)
      .notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  }
);

export const businessType = pgTable("business_type", {
  id: text("id").primaryKey(),
  name: jsonb("name").$type<LocalizedText>().notNull(),
  description: jsonb("description").$type<LocalizedText>().notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});

/**
 * Public white-label business unit (<slug>.biz1.ge).
 */
export const business = pgTable(
  "business",
  {
    id: text("id").primaryKey(),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenant.id, { onDelete: "cascade" }),
    businessTypeId: text("business_type_id")
      .notNull()
      .references(() => businessType.id, { onDelete: "restrict" }),
    templateKey: text("template_key").default("classic-warm").notNull(),
    slug: text("slug").notNull(),
    isTemplate: boolean("is_template").default(false).notNull(),
    status: businessStatusEnum("status").default("draft").notNull(),
    themePreset: text("theme_preset").default("restaurant-warm").notNull(),
    content: jsonb("content").$type<Record<string, unknown>>().notNull(),
    publishedContent: jsonb("published_content").$type<
      Record<string, unknown>
    >(),
    publishedAt: timestamp("published_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    uniqueIndex("business_slug_uidx").on(table.slug),
    unique("business_tenant_id_id_uq").on(table.tenantId, table.id),
    index("business_type_template_idx").on(
      table.businessTypeId,
      table.isTemplate
    ),
  ]
);

/**
 * Modular template registry keyed by (business_type_id, template_kind),
 * e.g. ("restaurant", "website" | "ai_assistant" | "booking").
 */
export const businessTypeTemplate = pgTable(
  "business_type_template",
  {
    id: text("id").primaryKey(),
    businessTypeId: text("business_type_id")
      .notNull()
      .references(() => businessType.id, { onDelete: "cascade" }),
    templateKind: text("template_kind").notNull(),
    templateKey: text("template_key").default("default").notNull(),
    name: jsonb("name").$type<LocalizedText>(),
    defaultConfig: jsonb("default_config")
      .$type<Record<string, unknown>>()
      .default({})
      .notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    uniqueIndex("business_type_template_type_kind_key_uidx").on(
      table.businessTypeId,
      table.templateKind,
      table.templateKey
    ),
  ]
);

/**
 * Per-business plugin/service attachments with Draft/Live toggles and
 * future billing/entitlement gating on Publish.
 */
export const businessPlugin = pgTable(
  "business_plugin",
  {
    id: text("id").primaryKey(),
    businessId: text("business_id")
      .notNull()
      .references(() => business.id, { onDelete: "cascade" }),
    pluginKey: text("plugin_key").notNull(),
    enabledInDraft: boolean("enabled_in_draft").default(true).notNull(),
    enabledInLive: boolean("enabled_in_live").default(true).notNull(),
    entitlementStatus: pluginEntitlementStatusEnum("entitlement_status")
      .default("free")
      .notNull(),
    config: jsonb("config")
      .$type<Record<string, unknown>>()
      .default({})
      .notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    uniqueIndex("business_plugin_business_key_uidx").on(
      table.businessId,
      table.pluginKey
    ),
    index("business_plugin_business_id_idx").on(table.businessId),
  ]
);

/**
 * Business-scoped reservations created via the Booking plugin.
 */
export const businessBooking = pgTable(
  "business_booking",
  {
    id: text("id").primaryKey(),
    businessId: text("business_id")
      .notNull()
      .references(() => business.id, { onDelete: "cascade" }),
    userId: text("user_id"),
    bookingType: text("booking_type").default("standard").notNull(),
    guestName: text("guest_name").notNull(),
    guestPhone: text("guest_phone").notNull(),
    bookingDate: text("booking_date").notNull(),
    endDate: text("end_date"),
    bookingTime: text("booking_time").notNull(),
    endTime: text("end_time").default("18:00").notNull(),
    guestsCount: text("guests_count").notNull(),
    zone: text("zone").notNull(),
    vehicleId: text("vehicle_id"),
    vehicleName: text("vehicle_name"),
    tourId: text("tour_id"),
    tourName: text("tour_name"),
    pickupLocation: text("pickup_location").default("").notNull(),
    routeDetails: text("route_details").default("").notNull(),
    notes: text("notes").default("").notNull(),
    status: bookingStatusEnum("status").default("pending").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("business_booking_business_id_idx").on(table.businessId),
    index("business_booking_user_id_idx").on(table.userId),
    index("business_booking_vehicle_dates_idx").on(
      table.businessId,
      table.vehicleId,
      table.bookingDate,
      table.endDate
    ),
  ]
);

/**
 * Runtime platform-level configuration key/value store managed by platformAdmin.
 */
export const platformSetting = pgTable("platform_setting", {
  key: text("key").primaryKey(),
  value: jsonb("value").$type<Record<string, unknown>>().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});

/**
 * Tenant requests for trial access to publish locked plugins live.
 */
export const pluginTrialRequest = pgTable(
  "plugin_trial_request",
  {
    id: text("id").primaryKey(),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenant.id, { onDelete: "cascade" }),
    businessId: text("business_id")
      .notNull()
      .references(() => business.id, { onDelete: "cascade" }),
    pluginKey: text("plugin_key").notNull(),
    requestedByUserId: text("requested_by_user_id").notNull(),
    reason: text("reason").notNull(),
    status: trialRequestStatusEnum("status").default("pending").notNull(),
    reviewedByUserId: text("reviewed_by_user_id"),
    reviewedAt: timestamp("reviewed_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("plugin_trial_request_business_id_idx").on(table.businessId),
    index("plugin_trial_request_status_idx").on(table.status),
  ]
);
