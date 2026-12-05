CREATE TYPE "public"."plugin_entitlement_status" AS ENUM('free', 'trial', 'paid', 'locked');--> statement-breakpoint
CREATE TABLE "business_plugin" (
	"id" text PRIMARY KEY NOT NULL,
	"business_id" text NOT NULL,
	"plugin_key" text NOT NULL,
	"enabled_in_draft" boolean DEFAULT true NOT NULL,
	"enabled_in_live" boolean DEFAULT true NOT NULL,
	"entitlement_status" "plugin_entitlement_status" DEFAULT 'free' NOT NULL,
	"config" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "business_type_template" (
	"id" text PRIMARY KEY NOT NULL,
	"business_type_id" text NOT NULL,
	"template_kind" text NOT NULL,
	"default_config" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "business_plugin" ADD CONSTRAINT "business_plugin_business_id_business_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."business"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_type_template" ADD CONSTRAINT "business_type_template_business_type_id_business_type_id_fk" FOREIGN KEY ("business_type_id") REFERENCES "public"."business_type"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "business_plugin_business_key_uidx" ON "business_plugin" USING btree ("business_id","plugin_key");--> statement-breakpoint
CREATE INDEX "business_plugin_business_id_idx" ON "business_plugin" USING btree ("business_id");--> statement-breakpoint
CREATE UNIQUE INDEX "business_type_template_type_kind_uidx" ON "business_type_template" USING btree ("business_type_id","template_kind");