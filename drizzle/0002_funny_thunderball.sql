CREATE TYPE "public"."booking_status" AS ENUM('pending', 'confirmed', 'cancelled');--> statement-breakpoint
CREATE TABLE "business_booking" (
	"id" text PRIMARY KEY NOT NULL,
	"business_id" text NOT NULL,
	"guest_name" text NOT NULL,
	"guest_phone" text NOT NULL,
	"booking_date" text NOT NULL,
	"booking_time" text NOT NULL,
	"guests_count" text NOT NULL,
	"zone" text NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"status" "booking_status" DEFAULT 'pending' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "business_booking" ADD CONSTRAINT "business_booking_business_id_business_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."business"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "business_booking_business_id_idx" ON "business_booking" USING btree ("business_id");