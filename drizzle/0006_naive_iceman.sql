CREATE TYPE "public"."journal_status" AS ENUM('in_progress', 'completed');--> statement-breakpoint
CREATE TABLE "journal_answers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"journal_id" uuid NOT NULL,
	"question_number" smallint NOT NULL,
	"question_text" text NOT NULL,
	"answer_text" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "journal_question_number_check" CHECK ("journal_answers"."question_number" between 1 and 5)
);
--> statement-breakpoint
CREATE TABLE "journals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"journal_date" date NOT NULL,
	"summary" text,
	"status" "journal_status" DEFAULT 'in_progress' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "journal_answers" ADD CONSTRAINT "journal_answers_journal_id_journals_id_fk" FOREIGN KEY ("journal_id") REFERENCES "public"."journals"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "journals" ADD CONSTRAINT "journals_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "journal_answers_number_idx" ON "journal_answers" USING btree ("journal_id","question_number");--> statement-breakpoint
CREATE UNIQUE INDEX "journals_user_date_idx" ON "journals" USING btree ("user_id","journal_date");