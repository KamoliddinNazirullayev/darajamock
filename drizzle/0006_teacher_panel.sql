CREATE TABLE "assignments" (
	"id" serial PRIMARY KEY NOT NULL,
	"invite_code" text NOT NULL,
	"teacher_telegram_id" bigint NOT NULL,
	"kind" text NOT NULL,
	"variant_id" text,
	"topic" text,
	"target" integer DEFAULT 1 NOT NULL,
	"note" text,
	"due_day" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"reminded_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "practice_log" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"variant_id" text NOT NULL,
	"label" text NOT NULL,
	"topic" text,
	"correct" boolean NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "assignments" ADD CONSTRAINT "assignments_invite_code_invites_code_fk" FOREIGN KEY ("invite_code") REFERENCES "public"."invites"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "practice_log" ADD CONSTRAINT "practice_log_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;