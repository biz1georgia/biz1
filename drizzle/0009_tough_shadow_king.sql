ALTER TABLE "business_booking" ADD COLUMN "user_id" text;--> statement-breakpoint
ALTER TABLE "business_booking" ADD COLUMN "booking_type" text DEFAULT 'standard' NOT NULL;--> statement-breakpoint
ALTER TABLE "business_booking" ADD COLUMN "end_date" text;--> statement-breakpoint
ALTER TABLE "business_booking" ADD COLUMN "vehicle_id" text;--> statement-breakpoint
ALTER TABLE "business_booking" ADD COLUMN "vehicle_name" text;--> statement-breakpoint
ALTER TABLE "business_booking" ADD COLUMN "tour_id" text;--> statement-breakpoint
ALTER TABLE "business_booking" ADD COLUMN "tour_name" text;--> statement-breakpoint
ALTER TABLE "business_booking" ADD COLUMN "pickup_location" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "business_booking" ADD COLUMN "route_details" text DEFAULT '' NOT NULL;--> statement-breakpoint
CREATE INDEX "business_booking_user_id_idx" ON "business_booking" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "business_booking_vehicle_dates_idx" ON "business_booking" USING btree ("business_id","vehicle_id","booking_date","end_date");