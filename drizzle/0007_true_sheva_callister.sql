ALTER TABLE "tenant" ADD COLUMN "max_draft_demo_businesses" integer;
--> statement-breakpoint
ALTER TABLE "tenant" ADD COLUMN "max_trial_businesses" integer;
--> statement-breakpoint
ALTER TABLE "tenant" ADD COLUMN "max_paid_businesses" integer;
--> statement-breakpoint
UPDATE "tenant"
SET
  "max_draft_demo_businesses" = "max_businesses",
  "max_trial_businesses" = "max_businesses",
  "max_paid_businesses" = "max_businesses"
WHERE "max_businesses" > 1;
--> statement-breakpoint
ALTER TABLE "tenant" DROP COLUMN "max_businesses";
