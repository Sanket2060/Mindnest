CREATE TABLE "daily_journal_questions" (
	"date" date NOT NULL,
	"question_order" smallint NOT NULL,
	"question_id" integer NOT NULL,
	CONSTRAINT "daily_journal_questions_pkey" PRIMARY KEY("date","question_order"),
	CONSTRAINT "daily_journal_question_order_check" CHECK ("daily_journal_questions"."question_order" between 1 and 2)
);
--> statement-breakpoint
CREATE TABLE "journal_question_bank" (
	"id" serial PRIMARY KEY NOT NULL,
	"question" text NOT NULL,
	"category" text NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
ALTER TABLE "daily_journal_questions" ADD CONSTRAINT "daily_journal_questions_question_id_journal_question_bank_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."journal_question_bank"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "daily_journal_questions_date_question_idx" ON "daily_journal_questions" USING btree ("date","question_id");