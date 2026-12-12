import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  foreignKey,
  index,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { user } from "./auth";
import { business, tenant, type LocalizedText } from "./websites";

export const businessScopeEnum = pgEnum("business_scope", [
  "all",
  "selected",
]);

export const customerStatusEnum = pgEnum("customer_status", [
  "active",
  "blocked",
]);

export const userScope = pgTable("user_scope", {
  key: text("key").primaryKey(),
  name: jsonb("name").$type<LocalizedText>().notNull(),
  description: jsonb("description").$type<LocalizedText>().notNull(),
  isSystem: boolean("is_system").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});

export const permission = pgTable(
  "permission",
  {
    scopeKey: text("scope_key")
      .notNull()
      .references(() => userScope.key, { onDelete: "cascade" }),
    key: text("key").notNull(),
    category: text("category").default("general").notNull(),
    name: jsonb("name").$type<LocalizedText>().notNull(),
    isSystem: boolean("is_system").default(false).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    primaryKey({
      name: "permission_pk",
      columns: [table.scopeKey, table.key],
    }),
  ]
);

export const role = pgTable(
  "role",
  {
    id: text("id").primaryKey(),
    scope: text("scope")
      .notNull()
      .references(() => userScope.key, { onDelete: "restrict" }),
    tenantId: text("tenant_id").references(() => tenant.id, {
      onDelete: "cascade",
    }),
    businessId: text("business_id").references(() => business.id, {
      onDelete: "cascade",
    }),
    key: text("key").notNull(),
    name: text("name").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    unique("role_id_scope_uq").on(table.id, table.scope),
    unique("role_tenant_id_id_uq").on(table.tenantId, table.id),
    unique("role_business_id_id_uq").on(table.businessId, table.id),
    unique("role_tenant_id_key_uq").on(table.tenantId, table.key),
    unique("role_business_id_key_uq").on(table.businessId, table.key),
    uniqueIndex("role_global_scope_key_uidx")
      .on(table.scope, table.key)
      .where(sql`${table.tenantId} IS NULL AND ${table.businessId} IS NULL`),
    check(
      "role_scope_ids_chk",
      sql`(
        (${table.scope} = 'tenant' AND ${table.tenantId} IS NOT NULL AND ${table.businessId} IS NULL) OR
        (${table.scope} = 'business' AND ${table.tenantId} IS NULL AND ${table.businessId} IS NOT NULL) OR
        (${table.scope} NOT IN ('tenant', 'business') AND ${table.tenantId} IS NULL AND ${table.businessId} IS NULL)
      )`
    ),
  ]
);

export const rolePermission = pgTable(
  "role_permission",
  {
    roleId: text("role_id").notNull(),
    scopeKey: text("scope_key").notNull(),
    permission: text("permission").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    primaryKey({
      name: "role_permission_pk",
      columns: [table.roleId, table.permission],
    }),
    foreignKey({
      name: "role_permission_role_scope_fk",
      columns: [table.roleId, table.scopeKey],
      foreignColumns: [role.id, role.scope],
    }).onDelete("cascade"),
    foreignKey({
      name: "role_permission_permission_fk",
      columns: [table.scopeKey, table.permission],
      foreignColumns: [permission.scopeKey, permission.key],
    }).onDelete("cascade"),
    index("role_permission_scope_perm_idx").on(table.scopeKey, table.permission),
  ]
);

export const platformStaff = pgTable(
  "platform_staff",
  {
    userId: text("user_id")
      .primaryKey()
      .references(() => user.id, { onDelete: "cascade" }),
    isSuperAdmin: boolean("is_super_admin").default(false).notNull(),
    roleId: text("role_id"),
    roleScope: text("role_scope").default("platform").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    foreignKey({
      name: "platform_staff_role_scope_fk",
      columns: [table.roleId, table.roleScope],
      foreignColumns: [role.id, role.scope],
    }).onDelete("no action"),
    check(
      "platform_staff_super_admin_role_chk",
      sql`${table.isSuperAdmin} = (${table.roleId} IS NULL)`
    ),
    check(
      "platform_staff_role_scope_chk",
      sql`${table.roleScope} = 'platform'`
    ),
  ]
);

export const tenantStaff = pgTable(
  "tenant_staff",
  {
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenant.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "no action" }),
    isSuperAdmin: boolean("is_super_admin").default(false).notNull(),
    roleId: text("role_id"),
    businessScope: businessScopeEnum("business_scope")
      .default("selected")
      .notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    foreignKey({
      name: "tenant_staff_role_fk",
      columns: [table.tenantId, table.roleId],
      foreignColumns: [role.tenantId, role.id],
    }).onDelete("no action"),
    primaryKey({
      name: "tenant_staff_pk",
      columns: [table.tenantId, table.userId],
    }),
    index("tenant_staff_user_id_idx").on(table.userId),
    index("tenant_staff_tenant_role_idx").on(table.tenantId, table.roleId),
    uniqueIndex("tenant_staff_super_admin_user_uidx")
      .on(table.userId)
      .where(sql`${table.isSuperAdmin} = true`),
    uniqueIndex("tenant_staff_super_admin_uidx")
      .on(table.tenantId)
      .where(sql`${table.isSuperAdmin} = true`),
    check(
      "tenant_staff_super_admin_role_chk",
      sql`${table.isSuperAdmin} = (${table.roleId} IS NULL)`
    ),
    check(
      "tenant_staff_super_admin_scope_chk",
      sql`NOT ${table.isSuperAdmin} OR ${table.businessScope} = 'all'`
    ),
  ]
);

export const tenantStaffBusiness = pgTable(
  "tenant_staff_business",
  {
    tenantId: text("tenant_id").notNull(),
    userId: text("user_id").notNull(),
    businessId: text("business_id").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    foreignKey({
      name: "tenant_staff_business_tenant_staff_fk",
      columns: [table.tenantId, table.userId],
      foreignColumns: [tenantStaff.tenantId, tenantStaff.userId],
    }).onDelete("cascade"),
    foreignKey({
      name: "tenant_staff_business_business_fk",
      columns: [table.tenantId, table.businessId],
      foreignColumns: [business.tenantId, business.id],
    }).onDelete("cascade"),
    primaryKey({
      name: "tenant_staff_business_pk",
      columns: [table.tenantId, table.userId, table.businessId],
    }),
    index("tenant_staff_business_tenant_business_idx").on(
      table.tenantId,
      table.businessId
    ),
  ]
);

export const businessStaff = pgTable(
  "business_staff",
  {
    businessId: text("business_id")
      .notNull()
      .references(() => business.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    roleId: text("role_id").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    foreignKey({
      name: "business_staff_role_fk",
      columns: [table.businessId, table.roleId],
      foreignColumns: [role.businessId, role.id],
    }).onDelete("no action"),
    primaryKey({
      name: "business_staff_pk",
      columns: [table.businessId, table.userId],
    }),
    index("business_staff_user_id_idx").on(table.userId),
    index("business_staff_business_role_idx").on(
      table.businessId,
      table.roleId
    ),
  ]
);

export const tenantCustomer = pgTable(
  "tenant_customer",
  {
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenant.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    status: customerStatusEnum("status").default("active").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    primaryKey({
      name: "tenant_customer_pk",
      columns: [table.tenantId, table.userId],
    }),
    index("tenant_customer_user_id_idx").on(table.userId),
  ]
);

export const businessCustomer = pgTable(
  "business_customer",
  {
    id: text("id").primaryKey(),
    tenantId: text("tenant_id").notNull(),
    businessId: text("business_id").notNull(),
    userId: text("user_id").notNull(),
    roleId: text("role_id"),
    status: customerStatusEnum("status").default("active").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    foreignKey({
      name: "business_customer_business_fk",
      columns: [table.tenantId, table.businessId],
      foreignColumns: [business.tenantId, business.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "business_customer_tenant_customer_fk",
      columns: [table.tenantId, table.userId],
      foreignColumns: [tenantCustomer.tenantId, tenantCustomer.userId],
    }).onDelete("cascade"),
    foreignKey({
      name: "business_customer_role_fk",
      columns: [table.businessId, table.roleId],
      foreignColumns: [role.businessId, role.id],
    }).onDelete("set null"),
    unique("business_customer_business_customer_uq").on(
      table.businessId,
      table.userId
    ),
    unique("business_customer_business_id_uq").on(table.businessId, table.id),
    index("business_customer_user_id_idx").on(table.userId),
    index("business_customer_tenant_user_idx").on(
      table.tenantId,
      table.userId
    ),
  ]
);

export const staffInvitation = pgTable(
  "staff_invitation",
  {
    id: text("id").primaryKey(),
    tenantId: text("tenant_id").references(() => tenant.id, {
      onDelete: "cascade",
    }),
    businessId: text("business_id").references(() => business.id, {
      onDelete: "cascade",
    }),
    email: text("email").notNull(),
    roleId: text("role_id")
      .notNull()
      .references(() => role.id, { onDelete: "cascade" }),
    businessScope: businessScopeEnum("business_scope").default("all").notNull(),
    selectedBusinessIds: jsonb("selected_business_ids")
      .$type<string[]>()
      .default([])
      .notNull(),
    tokenHash: text("token_hash").notNull().unique(),
    invitedBy: text("invited_by")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at").notNull(),
    acceptedAt: timestamp("accepted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    foreignKey({
      name: "staff_invitation_tenant_business_fk",
      columns: [table.tenantId, table.businessId],
      foreignColumns: [business.tenantId, business.id],
    }).onDelete("cascade"),
    check(
      "staff_invitation_business_requires_tenant_chk",
      sql`${table.businessId} IS NULL OR ${table.tenantId} IS NOT NULL`
    ),
    index("staff_invitation_email_idx").on(table.email),
    index("staff_invitation_tenant_business_idx").on(
      table.tenantId,
      table.businessId
    ),
  ]
);

export const authHandoff = pgTable(
  "auth_handoff",
  {
    id: text("id").primaryKey(),
    codeHash: text("code_hash").notNull().unique(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    businessId: text("business_id")
      .notNull()
      .references(() => business.id, { onDelete: "cascade" }),
    nonceHash: text("nonce_hash").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    consumedAt: timestamp("consumed_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  }
);
