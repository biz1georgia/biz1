CREATE TABLE "user_scope" (
	"key" text PRIMARY KEY NOT NULL,
	"name" jsonb NOT NULL,
	"description" jsonb NOT NULL,
	"is_system" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "permission" (
	"scope_key" text NOT NULL,
	"key" text NOT NULL,
	"category" text DEFAULT 'general' NOT NULL,
	"name" jsonb NOT NULL,
	"is_system" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "permission_pk" PRIMARY KEY("scope_key","key")
);
--> statement-breakpoint
ALTER TABLE "permission" ADD CONSTRAINT "permission_scope_key_user_scope_key_fk" FOREIGN KEY ("scope_key") REFERENCES "public"."user_scope"("key") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
INSERT INTO "user_scope" ("key", "name", "description", "is_system")
VALUES
  (
    'platform',
    '{"ka":"პლატფორმა","en":"Platform","ru":"Платформа"}'::jsonb,
    '{"ka":"პლატფორმის ადმინისტრაციული როლები და სისტემური მართვა.","en":"Platform administration roles and global system controls.","ru":"Административные роли платформы и глобальное управление."}'::jsonb,
    true
  ),
  (
    'tenant',
    '{"ka":"ტენანტი","en":"Tenant","ru":"Тенант"}'::jsonb,
    '{"ka":"ტენანტის სამუშაო სივრცის როლები და ბიზნესების მართვა.","en":"Tenant workspace roles managing one or more businesses.","ru":"Роли рабочего пространства тенанта для управления бизнесами."}'::jsonb,
    true
  ),
  (
    'business',
    '{"ka":"ბიზნესი","en":"Business","ru":"Бизнес"}'::jsonb,
    '{"ka":"კონკრეტული ბიზნესის თანამშრომლებისა და მომხმარებლების როლები.","en":"Business-level staff and customer roles for a single storefront.","ru":"Роли сотрудников и клиентов конкретного бизнеса."}'::jsonb,
    true
  )
ON CONFLICT ("key") DO NOTHING;
--> statement-breakpoint
INSERT INTO "permission" ("scope_key", "key", "category", "name", "is_system")
VALUES
  ('platform', 'tenant:read', 'tenants', '{"ka":"ტენანტების ნახვა","en":"View tenants","ru":"Просмотр тенантов"}'::jsonb, true),
  ('platform', 'tenant:manage', 'tenants', '{"ka":"ტენანტების და პარამეტრების მართვა","en":"Manage tenants & policies","ru":"Управление тенантами и политиками"}'::jsonb, true),
  ('platform', 'template:manage', 'templates', '{"ka":"დემო და შაბლონების მართვა","en":"Manage demos & templates","ru":"Управление демо и шаблонами"}'::jsonb, true),
  ('platform', 'role:manage', 'access', '{"ka":"სკოუპების, როლების და უფლებების მართვა","en":"Manage scopes, roles & permissions","ru":"Управление областями, ролями и правами"}'::jsonb, true),
  ('platform', 'staff:manage', 'access', '{"ka":"პლატფორმის პერსონალის მართვა","en":"Manage platform staff","ru":"Управление персоналом платформы"}'::jsonb, true),
  ('tenant', 'business:read', 'businesses', '{"ka":"ბიზნესების ნახვა","en":"View businesses","ru":"Просмотр бизнесов"}'::jsonb, true),
  ('tenant', 'business:create', 'businesses', '{"ka":"ბიზნესის შექმნა","en":"Create businesses","ru":"Создание бизнесов"}'::jsonb, true),
  ('tenant', 'business:update', 'businesses', '{"ka":"ბიზნესის რედაქტირება","en":"Edit businesses","ru":"Редактирование бизнесов"}'::jsonb, true),
  ('tenant', 'business:delete', 'businesses', '{"ka":"ბიზნესის წაშლა","en":"Delete businesses","ru":"Удаление бизнесов"}'::jsonb, true),
  ('tenant', 'role:manage', 'access', '{"ka":"ტენანტის როლების მართვა","en":"Manage tenant roles","ru":"Управление ролями тенанта"}'::jsonb, true),
  ('tenant', 'staff:manage', 'access', '{"ka":"ტენანტის პერსონალის მართვა","en":"Manage tenant staff","ru":"Управление персоналом тенанта"}'::jsonb, true),
  ('business', 'website:read', 'website', '{"ka":"ვებსაიტის ნახვა","en":"View website","ru":"Просмотр сайта"}'::jsonb, true),
  ('business', 'website:update', 'website', '{"ka":"ვებსაიტის რედაქტირება","en":"Edit & publish website","ru":"Редактирование и публикация сайта"}'::jsonb, true),
  ('business', 'user:read', 'users', '{"ka":"მომხმარებლების ნახვა","en":"View customers & users","ru":"Просмотр пользователей"}'::jsonb, true),
  ('business', 'booking:read', 'booking', '{"ka":"ჯავშნების ნახვა","en":"View bookings","ru":"Просмотр бронирований"}'::jsonb, true),
  ('business', 'booking:manage', 'booking', '{"ka":"ჯავშნების მართვა","en":"Confirm & cancel bookings","ru":"Управление бронированиями"}'::jsonb, true),
  ('business', 'ai_assistant:manage', 'ai_assistant', '{"ka":"AI ასისტენტის მართვა","en":"Configure AI assistant","ru":"Настройка AI-ассистента"}'::jsonb, true),
  ('business', 'plugin:manage', 'plugins', '{"ka":"პლაგინების მართვა","en":"Manage business plugins","ru":"Управление плагинами бизнеса"}'::jsonb, true),
  ('business', 'role:manage', 'access', '{"ka":"ბიზნესის როლების მართვა","en":"Manage business roles","ru":"Управление ролями бизнеса"}'::jsonb, true),
  ('business', 'staff:manage', 'access', '{"ka":"თანამშრომლების მართვა","en":"Manage business staff","ru":"Управление сотрудниками"}'::jsonb, true),
  ('business', 'booking:create', 'customer', '{"ka":"ჯავშნის გაკეთება","en":"Create own bookings","ru":"Создание бронирований"}'::jsonb, true),
  ('business', 'account:read', 'customer', '{"ka":"საკუთარი პროფილის ნახვა","en":"View own customer profile","ru":"Просмотр своего профиля"}'::jsonb, true)
ON CONFLICT ("scope_key", "key") DO NOTHING;
--> statement-breakpoint
ALTER TABLE "platform_member" DROP CONSTRAINT "platform_member_role_scope_fk";
--> statement-breakpoint
ALTER TABLE "platform_member" DROP CONSTRAINT "platform_member_role_scope_chk";
--> statement-breakpoint
ALTER TABLE "role" DROP CONSTRAINT "role_scope_ids_chk";
--> statement-breakpoint
ALTER TABLE "role_permission" DROP CONSTRAINT "role_permission_role_id_role_id_fk";
--> statement-breakpoint
DROP INDEX "role_platform_key_uidx";
--> statement-breakpoint
ALTER TABLE "platform_member" ALTER COLUMN "role_scope" DROP DEFAULT;
--> statement-breakpoint
ALTER TABLE "platform_member" ALTER COLUMN "role_scope" SET DATA TYPE text USING "role_scope"::text;
--> statement-breakpoint
ALTER TABLE "platform_member" ALTER COLUMN "role_scope" SET DEFAULT 'platform';
--> statement-breakpoint
ALTER TABLE "role" ALTER COLUMN "scope" SET DATA TYPE text USING "scope"::text;
--> statement-breakpoint
ALTER TABLE "business_customer" ADD COLUMN "role_id" text;
--> statement-breakpoint
ALTER TABLE "role_permission" ADD COLUMN "scope_key" text;
--> statement-breakpoint
UPDATE "role_permission" AS rp
SET "scope_key" = r."scope"
FROM "role" AS r
WHERE r."id" = rp."role_id";
--> statement-breakpoint
ALTER TABLE "role_permission" ALTER COLUMN "scope_key" SET NOT NULL;
--> statement-breakpoint
ALTER TABLE "business_customer" ADD CONSTRAINT "business_customer_role_fk" FOREIGN KEY ("business_id","role_id") REFERENCES "public"."role"("business_id","id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "role" ADD CONSTRAINT "role_scope_user_scope_key_fk" FOREIGN KEY ("scope") REFERENCES "public"."user_scope"("key") ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "platform_member" ADD CONSTRAINT "platform_member_role_scope_fk" FOREIGN KEY ("role_id","role_scope") REFERENCES "public"."role"("id","scope") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "platform_member" ADD CONSTRAINT "platform_member_role_scope_chk" CHECK ("platform_member"."role_scope" = 'platform');
--> statement-breakpoint
ALTER TABLE "role_permission" ADD CONSTRAINT "role_permission_role_scope_fk" FOREIGN KEY ("role_id","scope_key") REFERENCES "public"."role"("id","scope") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "role_permission" ADD CONSTRAINT "role_permission_permission_fk" FOREIGN KEY ("scope_key","permission") REFERENCES "public"."permission"("scope_key","key") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE UNIQUE INDEX "role_global_scope_key_uidx" ON "role" USING btree ("scope","key") WHERE "role"."tenant_id" IS NULL AND "role"."business_id" IS NULL;
--> statement-breakpoint
CREATE INDEX "role_permission_scope_perm_idx" ON "role_permission" USING btree ("scope_key","permission");
--> statement-breakpoint
ALTER TABLE "role" ADD CONSTRAINT "role_scope_ids_chk" CHECK ((
        ("role"."scope" = 'tenant' AND "role"."tenant_id" IS NOT NULL AND "role"."business_id" IS NULL) OR
        ("role"."scope" = 'business' AND "role"."tenant_id" IS NULL AND "role"."business_id" IS NOT NULL) OR
        ("role"."scope" NOT IN ('tenant', 'business') AND "role"."tenant_id" IS NULL AND "role"."business_id" IS NULL)
      ));
--> statement-breakpoint
DROP TYPE "public"."role_scope";
--> statement-breakpoint
INSERT INTO "role" ("id", "scope", "tenant_id", "business_id", "key", "name")
SELECT
  'role_cust_' || md5(b."id"),
  'business',
  NULL,
  b."id",
  'customer',
  'Customer'
FROM "business" AS b
WHERE NOT EXISTS (
  SELECT 1
  FROM "role" AS r
  WHERE r."scope" = 'business'
    AND r."business_id" = b."id"
    AND r."key" = 'customer'
);
--> statement-breakpoint
INSERT INTO "role_permission" ("role_id", "scope_key", "permission")
SELECT r."id", 'business', perm."key"
FROM "role" AS r
CROSS JOIN (VALUES ('booking:create'), ('account:read')) AS perm("key")
WHERE r."scope" = 'business' AND r."key" = 'customer'
ON CONFLICT DO NOTHING;
--> statement-breakpoint
UPDATE "business_customer" AS bc
SET "role_id" = r."id"
FROM "role" AS r
WHERE r."scope" = 'business'
  AND r."business_id" = bc."business_id"
  AND r."key" = 'customer'
  AND bc."role_id" IS NULL;
