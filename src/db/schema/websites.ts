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

/**
 * Tenant container for businesses and their scoped memberships.
 */
export const tenant = pgTable(
  "tenant",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    maxBusinesses: integer("max_businesses").default(1).notNull(),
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
