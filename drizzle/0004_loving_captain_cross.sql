ALTER TABLE "user" DROP CONSTRAINT "user_type_role_scope_chk";--> statement-breakpoint
ALTER TABLE "user" ALTER COLUMN "user_type" SET DATA TYPE text;--> statement-breakpoint
UPDATE "user" SET "user_type" = 'tenant' WHERE "user_type" = 'businessOwner';--> statement-breakpoint
ALTER TABLE "user" ALTER COLUMN "user_type" SET DEFAULT 'appUser'::text;--> statement-breakpoint
DROP TYPE "public"."user_type";--> statement-breakpoint
CREATE TYPE "public"."user_type" AS ENUM('platformAdmin', 'tenant', 'appUser');--> statement-breakpoint
ALTER TABLE "user" ALTER COLUMN "user_type" SET DEFAULT 'appUser'::"public"."user_type";--> statement-breakpoint
ALTER TABLE "user" ALTER COLUMN "user_type" SET DATA TYPE "public"."user_type" USING "user_type"::"public"."user_type";--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_type_role_scope_chk" CHECK ((
        ("user"."user_type" = 'platformAdmin' AND "user"."role" IN ('super_admin')) OR
        ("user"."user_type" = 'tenant' AND "user"."role" IN ('owner')) OR
        ("user"."user_type" = 'appUser' AND "user"."role" IN ('customer'))
      ));