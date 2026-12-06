CREATE TABLE "rating_medals" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"week" text NOT NULL,
	"scope" text NOT NULL,
	"place" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tilla_log" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"amount" integer NOT NULL,
	"reason" text NOT NULL,
	"ref" text NOT NULL,
	"day" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "district" text;--> statement-breakpoint
ALTER TABLE "rating_medals" ADD CONSTRAINT "rating_medals_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tilla_log" ADD CONSTRAINT "tilla_log_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "rating_medals_user_week_scope" ON "rating_medals" USING btree ("user_id","week","scope");--> statement-breakpoint
CREATE UNIQUE INDEX "tilla_log_user_reason_ref" ON "tilla_log" USING btree ("user_id","reason","ref");--> statement-breakpoint
CREATE INDEX "tilla_log_day" ON "tilla_log" USING btree ("day");