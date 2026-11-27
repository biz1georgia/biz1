ALTER TABLE "business" ADD COLUMN "published_content" jsonb;--> statement-breakpoint
ALTER TABLE "business" ADD COLUMN "published_at" timestamp;--> statement-breakpoint
UPDATE "business" SET "published_content" = "content", "published_at" = NOW() WHERE "status" = 'published' AND "published_content" IS NULL;