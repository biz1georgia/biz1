import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { user } from "./auth";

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
 * Systemic tenant container (never exposed in public URLs).
 * Created dynamically when a user becomes a businessOwner (or for platformAdmin demos).
 */
export const tenant = pgTable(
  "tenant",
  {
    id: text("id").primaryKey(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    maxBusinesses: integer("max_businesses").default(1).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [uniqueIndex("tenant_owner_id_uidx").on(table.ownerId)]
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
 * Downstream entities (business_user, sessions, bookings, settings) reference business.id
 * with ON DELETE CASCADE so deleting one business never affects sibling businesses.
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
    index("business_tenant_id_idx").on(table.tenantId),
    index("business_type_template_idx").on(
      table.businessTypeId,
      table.isTemplate
    ),
  ]
);
