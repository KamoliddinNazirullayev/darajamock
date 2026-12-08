ALTER TABLE "mock_attempts" ADD COLUMN "correct" integer;--> statement-breakpoint
ALTER TABLE "mock_attempts" ADD COLUMN "raw_score" numeric(6, 2);--> statement-breakpoint
ALTER TABLE "mock_attempts" ADD COLUMN "theta" numeric(8, 4);--> statement-breakpoint
ALTER TABLE "mock_attempts" ADD COLUMN "score" numeric(4, 1);--> statement-breakpoint
ALTER TABLE "mock_attempts" ADD COLUMN "level" text;--> statement-breakpoint
ALTER TABLE "mock_attempts" ADD COLUMN "rank" integer;--> statement-breakpoint
ALTER TABLE "mock_attempts" ADD COLUMN "notified_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "mocks" ADD COLUMN "computed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "mocks" ADD COLUMN "results" jsonb;