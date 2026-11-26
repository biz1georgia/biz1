import {
  boolean,
  index,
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

export const websiteStatusEnum = pgEnum("website_status", [
  "draft",
  "published",
]);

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

export const website = pgTable(
  "website",
  {
    id: text("id").primaryKey(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    businessTypeId: text("business_type_id")
      .notNull()
      .references(() => businessType.id, { onDelete: "restrict" }),
    slug: text("slug").notNull(),
    isTemplate: boolean("is_template").default(false).notNull(),
    status: websiteStatusEnum("status").default("draft").notNull(),
    themePreset: text("theme_preset").default("restaurant-warm").notNull(),
    content: jsonb("content").$type<Record<string, unknown>>().notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    uniqueIndex("website_slug_uidx").on(table.slug),
    index("website_owner_id_idx").on(table.ownerId),
    index("website_type_template_idx").on(
      table.businessTypeId,
      table.isTemplate
    ),
  ]
);
