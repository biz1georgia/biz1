CREATE TABLE "tenant_staff" (
	"tenant_id" text NOT NULL,
	"user_id" text NOT NULL,
	"is_super_admin" boolean DEFAULT false NOT NULL,
	"role_id" text,
	"business_scope" "business_scope" DEFAULT 'selected' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "tenant_staff_pk" PRIMARY KEY("tenant_id","user_id"),
	CONSTRAINT "tenant_staff_super_admin_role_chk" CHECK ("tenant_staff"."is_super_admin" = ("tenant_staff"."role_id" IS NULL)),
	CONSTRAINT "tenant_staff_super_admin_scope_chk" CHECK (NOT "tenant_staff"."is_super_admin" OR "tenant_staff"."business_scope" = 'all')
);
--> statement-breakpoint
CREATE TABLE "tenant_staff_business" (
	"tenant_id" text NOT NULL,
	"user_id" text NOT NULL,
	"business_id" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "tenant_staff_business_pk" PRIMARY KEY("tenant_id","user_id","business_id")
);
--> statement-breakpoint
INSERT INTO "tenant_staff" ("tenant_id", "user_id", "is_super_admin", "role_id", "business_scope", "created_at", "updated_at")
SELECT "tenant_id", "user_id", "is_super_admin", "role_id", "business_scope", "created_at", "updated_at"
FROM "tenant_member";
--> statement-breakpoint
INSERT INTO "tenant_staff_business" ("tenant_id", "user_id", "business_id", "created_at")
SELECT "tenant_id", "user_id", "business_id", "created_at"
FROM "tenant_member_business";
--> statement-breakpoint
DROP TABLE "tenant_member_business" CASCADE;
--> statement-breakpoint
DROP TABLE "tenant_member" CASCADE;
--> statement-breakpoint
ALTER TABLE "platform_member" RENAME TO "platform_staff";
--> statement-breakpoint
ALTER TABLE "platform_staff" DROP CONSTRAINT "platform_member_super_admin_role_chk";
--> statement-breakpoint
ALTER TABLE "platform_staff" DROP CONSTRAINT "platform_member_role_scope_chk";
--> statement-breakpoint
ALTER TABLE "platform_staff" DROP CONSTRAINT "platform_member_user_id_user_id_fk";
--> statement-breakpoint
ALTER TABLE "platform_staff" DROP CONSTRAINT "platform_member_role_scope_fk";
--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "must_change_password" boolean DEFAULT false NOT NULL;
--> statement-breakpoint
ALTER TABLE "staff_invitation" ADD COLUMN "business_scope" "business_scope" DEFAULT 'all' NOT NULL;
--> statement-breakpoint
ALTER TABLE "staff_invitation" ADD COLUMN "selected_business_ids" jsonb DEFAULT '[]'::jsonb NOT NULL;
--> statement-breakpoint
ALTER TABLE "tenant_staff" ADD CONSTRAINT "tenant_staff_tenant_id_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenant"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "tenant_staff" ADD CONSTRAINT "tenant_staff_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "tenant_staff" ADD CONSTRAINT "tenant_staff_role_fk" FOREIGN KEY ("tenant_id","role_id") REFERENCES "public"."role"("tenant_id","id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "tenant_staff_business" ADD CONSTRAINT "tenant_staff_business_tenant_staff_fk" FOREIGN KEY ("tenant_id","user_id") REFERENCES "public"."tenant_staff"("tenant_id","user_id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "tenant_staff_business" ADD CONSTRAINT "tenant_staff_business_business_fk" FOREIGN KEY ("tenant_id","business_id") REFERENCES "public"."business"("tenant_id","id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "tenant_staff_user_id_idx" ON "tenant_staff" USING btree ("user_id");
--> statement-breakpoint
CREATE INDEX "tenant_staff_tenant_role_idx" ON "tenant_staff" USING btree ("tenant_id","role_id");
--> statement-breakpoint
CREATE UNIQUE INDEX "tenant_staff_super_admin_user_uidx" ON "tenant_staff" USING btree ("user_id") WHERE "tenant_staff"."is_super_admin" = true;
--> statement-breakpoint
CREATE UNIQUE INDEX "tenant_staff_super_admin_uidx" ON "tenant_staff" USING btree ("tenant_id") WHERE "tenant_staff"."is_super_admin" = true;
--> statement-breakpoint
CREATE INDEX "tenant_staff_business_tenant_business_idx" ON "tenant_staff_business" USING btree ("tenant_id","business_id");
--> statement-breakpoint
ALTER TABLE "platform_staff" ADD CONSTRAINT "platform_staff_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "platform_staff" ADD CONSTRAINT "platform_staff_role_scope_fk" FOREIGN KEY ("role_id","role_scope") REFERENCES "public"."role"("id","scope") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "platform_staff" ADD CONSTRAINT "platform_staff_super_admin_role_chk" CHECK ("platform_staff"."is_super_admin" = ("platform_staff"."role_id" IS NULL));
--> statement-breakpoint
ALTER TABLE "platform_staff" ADD CONSTRAINT "platform_staff_role_scope_chk" CHECK ("platform_staff"."role_scope" = 'platform');
