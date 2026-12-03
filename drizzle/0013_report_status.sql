ALTER TABLE "reports" ADD COLUMN "resolved_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "reports" ADD COLUMN "seen_at" timestamp with time zone;--> statement-breakpoint
UPDATE "reports" SET "resolved_at" = "created_at", "seen_at" = now() WHERE "resolved" = true;
