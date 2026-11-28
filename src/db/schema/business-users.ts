import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { user } from "./auth";
import { business } from "./websites";

/**
 * Subdomain-only identity (`<slug>.biz1.ge`).
 * Serves the public business site's own customers and internal staff.
 * Deliberately has NO `userType` and NO FK to the platform `user` table —
 * it is a separate identity domain from the platform dashboard.
 */
export const businessUserTypeEnum = pgEnum("business_user_type", [
  "customer",
  "staff",
]);

export const businessUser = pgTable(
  "business_user",
  {
    id: text("id").primaryKey(),
    businessId: text("business_id")
      .notNull()
      .references(() => business.id, { onDelete: "cascade" }),
    type: businessUserTypeEnum("type").default("customer").notNull(),
    role: text("role").default("customer").notNull(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    passwordHash: text("password_hash"),
    emailVerified: boolean("email_verified").default(false).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    uniqueIndex("business_user_business_email_uidx").on(
      table.businessId,
      table.email
    ),
    index("business_user_business_id_idx").on(table.businessId),
    check(
      "business_user_type_role_chk",
      sql`(${table.type} = 'staff' OR ${table.role} IN ('customer', 'vip'))`
    ),
  ]
);

/**
 * Subdomain session, kept entirely separate from the platform Better Auth
 * `session` so a customer/staff login never collides with a platform user.
 */
export const businessUserSession = pgTable(
  "business_user_session",
  {
    id: text("id").primaryKey(),
    token: text("token").notNull().unique(),
    businessUserId: text("business_user_id")
      .notNull()
      .references(() => businessUser.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("business_user_session_user_idx").on(table.businessUserId),
  ]
);

/**
 * Platform-side dashboard/analytics access: links a platform `user` to a
 * `business`. A single platform account can be a member of many businesses.
 * `reviewer` is read-only stats; `admin` may also manage site/billing.
 */
export const tenantUserRoleEnum = pgEnum("tenant_user_role", [
  "admin",
  "reviewer",
]);

export const businessMember = pgTable(
  "business_member",
  {
    id: text("id").primaryKey(),
    businessId: text("business_id")
      .notNull()
      .references(() => business.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    tenantUserRole: tenantUserRoleEnum("tenant_user_role")
      .default("reviewer")
      .notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("business_member_business_user_uidx").on(
      table.businessId,
      table.userId
    ),
    index("business_member_user_id_idx").on(table.userId),
  ]
);