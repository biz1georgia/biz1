CREATE TYPE "public"."trial_request_status" AS ENUM('pending', 'approved', 'rejected');--> statement-breakpoint
CREATE TABLE "plugin_trial_request" (
	"id" text PRIMARY KEY NOT NULL,
	"tenant_id" text NOT NULL,
	"business_id" text NOT NULL,
	"plugin_key" text NOT NULL,
	"requested_by_user_id" text NOT NULL,
	"reason" text NOT NULL,
	"status" "trial_request_status" DEFAULT 'pending' NOT NULL,
	"reviewed_by_user_id" text,
	"reviewed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "plugin_trial_request" ADD CONSTRAINT "plugin_trial_request_tenant_id_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenant"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plugin_trial_request" ADD CONSTRAINT "plugin_trial_request_business_id_business_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."business"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "plugin_trial_request_business_id_idx" ON "plugin_trial_request" USING btree ("business_id");--> statement-breakpoint
CREATE INDEX "plugin_trial_request_status_idx" ON "plugin_trial_request" USING btree ("status");