ALTER TABLE "journals" ADD COLUMN "mood_rating" smallint;--> statement-breakpoint
ALTER TABLE "journals" ADD CONSTRAINT "journals_mood_rating_check" CHECK ("journals"."mood_rating" between 1 and 5);