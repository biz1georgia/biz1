CREATE TYPE "public"."business_scope" AS ENUM('all', 'selected');--> statement-breakpoint
CREATE TYPE "public"."customer_status" AS ENUM('active', 'blocked');--> statement-breakpoint
CREATE TYPE "public"."role_scope" AS ENUM('platform', 'tenant', 'business');--> statement-breakpoint
CREATE TYPE "public"."business_status" AS ENUM('draft', 'published');--> statement-breakpoint
CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp,
	"refresh_token_expires_at" timestamp,
	"scope" text,
	"password" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "account_provider_account_uq" UNIQUE("provider_id","account_id")
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	"business_id" text,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "auth_handoff" (
	"id" text PRIMARY KEY NOT NULL,
	"code_hash" text NOT NULL,
	"user_id" text NOT NULL,
	"business_id" text NOT NULL,
	"nonce_hash" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"consumed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "auth_handoff_code_hash_unique" UNIQUE("code_hash")
);
--> statement-breakpoint
CREATE TABLE "business_customer" (
	"id" text PRIMARY KEY NOT NULL,
	"tenant_id" text NOT NULL,
	"business_id" text NOT NULL,
	"user_id" text NOT NULL,
	"status" "customer_status" DEFAULT 'active' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "business_customer_business_customer_uq" UNIQUE("business_id","user_id"),
	CONSTRAINT "business_customer_business_id_uq" UNIQUE("business_id","id")
);
--> statement-breakpoint
CREATE TABLE "business_staff" (
	"business_id" text NOT NULL,
	"user_id" text NOT NULL,
	"role_id" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "business_staff_pk" PRIMARY KEY("business_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "platform_member" (
	"user_id" text PRIMARY KEY NOT NULL,
	"is_super_admin" boolean DEFAULT false NOT NULL,
	"role_id" text,
	"role_scope" "role_scope" DEFAULT 'platform' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "platform_member_super_admin_role_chk" CHECK ("platform_member"."is_super_admin" = ("platform_member"."role_id" IS NULL)),
	CONSTRAINT "platform_member_role_scope_chk" CHECK ("platform_member"."role_scope" = 'platform')
);
--> statement-breakpoint
CREATE TABLE "role" (
	"id" text PRIMARY KEY NOT NULL,
	"scope" "role_scope" NOT NULL,
	"tenant_id" text,
	"business_id" text,
	"key" text NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "role_id_scope_uq" UNIQUE("id","scope"),
	CONSTRAINT "role_tenant_id_id_uq" UNIQUE("tenant_id","id"),
	CONSTRAINT "role_business_id_id_uq" UNIQUE("business_id","id"),
	CONSTRAINT "role_tenant_id_key_uq" UNIQUE("tenant_id","key"),
	CONSTRAINT "role_business_id_key_uq" UNIQUE("business_id","key"),
	CONSTRAINT "role_scope_ids_chk" CHECK ((
        ("role"."scope" = 'platform' AND "role"."tenant_id" IS NULL AND "role"."business_id" IS NULL) OR
        ("role"."scope" = 'tenant' AND "role"."tenant_id" IS NOT NULL AND "role"."business_id" IS NULL) OR
        ("role"."scope" = 'business' AND "role"."tenant_id" IS NULL AND "role"."business_id" IS NOT NULL)
      ))
);
--> statement-breakpoint
CREATE TABLE "role_permission" (
	"role_id" text NOT NULL,
	"permission" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "role_permission_pk" PRIMARY KEY("role_id","permission")
);
--> statement-breakpoint
CREATE TABLE "staff_invitation" (
	"id" text PRIMARY KEY NOT NULL,
	"tenant_id" text,
	"business_id" text,
	"email" text NOT NULL,
	"role_id" text NOT NULL,
	"token_hash" text NOT NULL,
	"invited_by" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"accepted_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "staff_invitation_token_hash_unique" UNIQUE("token_hash"),
	CONSTRAINT "staff_invitation_business_requires_tenant_chk" CHECK ("staff_invitation"."business_id" IS NULL OR "staff_invitation"."tenant_id" IS NOT NULL)
);
--> statement-breakpoint
CREATE TABLE "tenant_customer" (
	"tenant_id" text NOT NULL,
	"user_id" text NOT NULL,
	"status" "customer_status" DEFAULT 'active' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "tenant_customer_pk" PRIMARY KEY("tenant_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "tenant_member" (
	"tenant_id" text NOT NULL,
	"user_id" text NOT NULL,
	"is_super_admin" boolean DEFAULT false NOT NULL,
	"role_id" text,
	"business_scope" "business_scope" DEFAULT 'selected' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "tenant_member_pk" PRIMARY KEY("tenant_id","user_id"),
	CONSTRAINT "tenant_member_super_admin_role_chk" CHECK ("tenant_member"."is_super_admin" = ("tenant_member"."role_id" IS NULL)),
	CONSTRAINT "tenant_member_super_admin_scope_chk" CHECK (NOT "tenant_member"."is_super_admin" OR "tenant_member"."business_scope" = 'all')
);
--> statement-breakpoint
CREATE TABLE "tenant_member_business" (
	"tenant_id" text NOT NULL,
	"user_id" text NOT NULL,
	"business_id" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "tenant_member_business_pk" PRIMARY KEY("tenant_id","user_id","business_id")
);
--> statement-breakpoint
CREATE TABLE "business" (
	"id" text PRIMARY KEY NOT NULL,
	"tenant_id" text NOT NULL,
	"business_type_id" text NOT NULL,
	"slug" text NOT NULL,
	"is_template" boolean DEFAULT false NOT NULL,
	"status" "business_status" DEFAULT 'draft' NOT NULL,
	"theme_preset" text DEFAULT 'restaurant-warm' NOT NULL,
	"content" jsonb NOT NULL,
	"published_content" jsonb,
	"published_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "business_tenant_id_id_uq" UNIQUE("tenant_id","id")
);
--> statement-breakpoint
CREATE TABLE "business_type" (
	"id" text PRIMARY KEY NOT NULL,
	"name" jsonb NOT NULL,
	"description" jsonb NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tenant" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"max_businesses" integer DEFAULT 1 NOT NULL,
	"shared_customers_enabled" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_business_id_business_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."business"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth_handoff" ADD CONSTRAINT "auth_handoff_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth_handoff" ADD CONSTRAINT "auth_handoff_business_id_business_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."business"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_customer" ADD CONSTRAINT "business_customer_business_fk" FOREIGN KEY ("tenant_id","business_id") REFERENCES "public"."business"("tenant_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_customer" ADD CONSTRAINT "business_customer_tenant_customer_fk" FOREIGN KEY ("tenant_id","user_id") REFERENCES "public"."tenant_customer"("tenant_id","user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_staff" ADD CONSTRAINT "business_staff_business_id_business_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."business"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_staff" ADD CONSTRAINT "business_staff_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_staff" ADD CONSTRAINT "business_staff_role_fk" FOREIGN KEY ("business_id","role_id") REFERENCES "public"."role"("business_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "platform_member" ADD CONSTRAINT "platform_member_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "platform_member" ADD CONSTRAINT "platform_member_role_scope_fk" FOREIGN KEY ("role_id","role_scope") REFERENCES "public"."role"("id","scope") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "role" ADD CONSTRAINT "role_tenant_id_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenant"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "role" ADD CONSTRAINT "role_business_id_business_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."business"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "role_permission" ADD CONSTRAINT "role_permission_role_id_role_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."role"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staff_invitation" ADD CONSTRAINT "staff_invitation_tenant_id_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenant"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staff_invitation" ADD CONSTRAINT "staff_invitation_business_id_business_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."business"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staff_invitation" ADD CONSTRAINT "staff_invitation_role_id_role_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."role"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staff_invitation" ADD CONSTRAINT "staff_invitation_invited_by_user_id_fk" FOREIGN KEY ("invited_by") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staff_invitation" ADD CONSTRAINT "staff_invitation_tenant_business_fk" FOREIGN KEY ("tenant_id","business_id") REFERENCES "public"."business"("tenant_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tenant_customer" ADD CONSTRAINT "tenant_customer_tenant_id_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenant"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tenant_customer" ADD CONSTRAINT "tenant_customer_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tenant_member" ADD CONSTRAINT "tenant_member_tenant_id_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenant"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tenant_member" ADD CONSTRAINT "tenant_member_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tenant_member" ADD CONSTRAINT "tenant_member_role_fk" FOREIGN KEY ("tenant_id","role_id") REFERENCES "public"."role"("tenant_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tenant_member_business" ADD CONSTRAINT "tenant_member_business_tenant_member_fk" FOREIGN KEY ("tenant_id","user_id") REFERENCES "public"."tenant_member"("tenant_id","user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tenant_member_business" ADD CONSTRAINT "tenant_member_business_business_fk" FOREIGN KEY ("tenant_id","business_id") REFERENCES "public"."business"("tenant_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business" ADD CONSTRAINT "business_tenant_id_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenant"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business" ADD CONSTRAINT "business_business_type_id_business_type_id_fk" FOREIGN KEY ("business_type_id") REFERENCES "public"."business_type"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "account_user_id_idx" ON "account" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "session_user_id_idx" ON "session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "session_business_id_idx" ON "session" USING btree ("business_id");--> statement-breakpoint
CREATE INDEX "verification_identifier_idx" ON "verification" USING btree ("identifier");--> statement-breakpoint
CREATE INDEX "business_customer_user_id_idx" ON "business_customer" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "business_customer_tenant_user_idx" ON "business_customer" USING btree ("tenant_id","user_id");--> statement-breakpoint
CREATE INDEX "business_staff_user_id_idx" ON "business_staff" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "business_staff_business_role_idx" ON "business_staff" USING btree ("business_id","role_id");--> statement-breakpoint
CREATE UNIQUE INDEX "role_platform_key_uidx" ON "role" USING btree ("key") WHERE "role"."scope" = 'platform';--> statement-breakpoint
CREATE INDEX "staff_invitation_email_idx" ON "staff_invitation" USING btree ("email");--> statement-breakpoint
CREATE INDEX "staff_invitation_tenant_business_idx" ON "staff_invitation" USING btree ("tenant_id","business_id");--> statement-breakpoint
CREATE INDEX "tenant_customer_user_id_idx" ON "tenant_customer" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "tenant_member_user_id_idx" ON "tenant_member" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "tenant_member_tenant_role_idx" ON "tenant_member" USING btree ("tenant_id","role_id");--> statement-breakpoint
CREATE UNIQUE INDEX "tenant_member_super_admin_user_uidx" ON "tenant_member" USING btree ("user_id") WHERE "tenant_member"."is_super_admin" = true;--> statement-breakpoint
CREATE UNIQUE INDEX "tenant_member_super_admin_uidx" ON "tenant_member" USING btree ("tenant_id") WHERE "tenant_member"."is_super_admin" = true;--> statement-breakpoint
CREATE INDEX "tenant_member_business_tenant_business_idx" ON "tenant_member_business" USING btree ("tenant_id","business_id");--> statement-breakpoint
CREATE UNIQUE INDEX "business_slug_uidx" ON "business" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "business_type_template_idx" ON "business" USING btree ("business_type_id","is_template");