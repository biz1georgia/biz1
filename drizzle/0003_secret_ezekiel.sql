DROP INDEX "business_type_template_type_kind_uidx";--> statement-breakpoint
ALTER TABLE "business" ADD COLUMN "template_key" text DEFAULT 'classic-warm' NOT NULL;--> statement-breakpoint
ALTER TABLE "business_type_template" ADD COLUMN "template_key" text DEFAULT 'default' NOT NULL;--> statement-breakpoint
ALTER TABLE "business_type_template" ADD COLUMN "name" jsonb;--> statement-breakpoint
CREATE UNIQUE INDEX "business_type_template_type_kind_key_uidx" ON "business_type_template" USING btree ("business_type_id","template_kind","template_key");