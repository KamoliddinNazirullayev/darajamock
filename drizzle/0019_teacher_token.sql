ALTER TABLE "invites" ADD COLUMN "teacher_token" text;--> statement-breakpoint
ALTER TABLE "invites" ADD CONSTRAINT "invites_teacher_token_unique" UNIQUE("teacher_token");