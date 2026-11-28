CREATE TYPE "public"."business_user_type" AS ENUM('customer', 'staff');--> statement-breakpoint
CREATE TYPE "public"."tenant_user_role" AS ENUM('admin', 'reviewer');--> statement-breakpoint
CREATE TABLE "business_member" (
	"id" text PRIMARY KEY NOT NULL,
	"business_id" text NOT NULL,
	"user_id" text NOT NULL,
	"tenant_user_role" "tenant_user_role" DEFAULT 'reviewer' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "business_user" (
	"id" text PRIMARY KEY NOT NULL,
	"business_id" text NOT NULL,
	"type" "business_user_type" DEFAULT 'customer' NOT NULL,
	"role" text DEFAULT 'customer' NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"password_hash" text,
	"email_verified" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "business_user_type_role_chk" CHECK (("business_user"."type" = 'staff' OR "business_user"."role" IN ('customer', 'vip')))
);
--> statement-breakpoint
CREATE TABLE "business_user_session" (
	"id" text PRIMARY KEY NOT NULL,
	"token" text NOT NULL,
	"business_user_id" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "business_user_session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
ALTER TABLE "business_member" ADD CONSTRAINT "business_member_business_id_business_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."business"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_member" ADD CONSTRAINT "business_member_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_user" ADD CONSTRAINT "business_user_business_id_business_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."business"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_user_session" ADD CONSTRAINT "business_user_session_business_user_id_business_user_id_fk" FOREIGN KEY ("business_user_id") REFERENCES "public"."business_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "business_member_business_user_uidx" ON "business_member" USING btree ("business_id","user_id");--> statement-breakpoint
CREATE INDEX "business_member_user_id_idx" ON "business_member" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "business_user_business_email_uidx" ON "business_user" USING btree ("business_id","email");--> statement-breakpoint
CREATE INDEX "business_user_business_id_idx" ON "business_user" USING btree ("business_id");--> statement-breakpoint
CREATE INDEX "business_user_session_user_idx" ON "business_user_session" USING btree ("business_user_id");