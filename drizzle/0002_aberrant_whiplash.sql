CREATE TYPE "public"."website_status" AS ENUM('draft', 'published');--> statement-breakpoint
CREATE TABLE "business_type" (
	"id" text PRIMARY KEY NOT NULL,
	"name" jsonb NOT NULL,
	"description" jsonb NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "website" (
	"id" text PRIMARY KEY NOT NULL,
	"owner_id" text NOT NULL,
	"business_type_id" text NOT NULL,
	"slug" text NOT NULL,
	"is_template" boolean DEFAULT false NOT NULL,
	"status" "website_status" DEFAULT 'draft' NOT NULL,
	"theme_preset" text DEFAULT 'restaurant-warm' NOT NULL,
	"content" jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "website" ADD CONSTRAINT "website_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "website" ADD CONSTRAINT "website_business_type_id_business_type_id_fk" FOREIGN KEY ("business_type_id") REFERENCES "public"."business_type"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "website_slug_uidx" ON "website" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "website_owner_id_idx" ON "website" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "website_type_template_idx" ON "website" USING btree ("business_type_id","is_template");