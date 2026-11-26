CREATE TYPE "public"."business_status" AS ENUM('draft', 'published');--> statement-breakpoint
CREATE TABLE "business" (
	"id" text PRIMARY KEY NOT NULL,
	"tenant_id" text NOT NULL,
	"business_type_id" text NOT NULL,
	"slug" text NOT NULL,
	"is_template" boolean DEFAULT false NOT NULL,
	"status" "business_status" DEFAULT 'draft' NOT NULL,
	"theme_preset" text DEFAULT 'restaurant-warm' NOT NULL,
	"content" jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tenant" (
	"id" text PRIMARY KEY NOT NULL,
	"owner_id" text NOT NULL,
	"max_businesses" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
DROP TABLE "website" CASCADE;--> statement-breakpoint
ALTER TABLE "business" ADD CONSTRAINT "business_tenant_id_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenant"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business" ADD CONSTRAINT "business_business_type_id_business_type_id_fk" FOREIGN KEY ("business_type_id") REFERENCES "public"."business_type"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tenant" ADD CONSTRAINT "tenant_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "business_slug_uidx" ON "business" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "business_tenant_id_idx" ON "business" USING btree ("tenant_id");--> statement-breakpoint
CREATE INDEX "business_type_template_idx" ON "business" USING btree ("business_type_id","is_template");--> statement-breakpoint
CREATE UNIQUE INDEX "tenant_owner_id_uidx" ON "tenant" USING btree ("owner_id");--> statement-breakpoint
DROP TYPE "public"."website_status";