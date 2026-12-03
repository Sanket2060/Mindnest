import { inArray } from "drizzle-orm";
import { db } from "@/db";
import { journalQuestionBank } from "@/db/schema";

export const journalQuestionSeed = [
  {
    question: "What made you feel good today?",
    category: "positive",
  },
  {
    question: "Did anything challenge you today?",
    category: "challenge",
  },
  {
    question: "What occupied your mind today?",
    category: "reflection",
  },
  {
    question: "Was there a moment you appreciated?",
    category: "gratitude",
  },
] as const;

//Add new questions from the seed data to database if any,if they repeat ignore
export async function seedJournalQuestionBank() {
  const questionTexts = journalQuestionSeed.map(({ question }) => question);
  const existingQuestions = await db
    .select({ question: journalQuestionBank.question })
    .from(journalQuestionBank)
    .where(inArray(journalQuestionBank.question, questionTexts)); //match current db questions with the seed data questions to retrieve existing questions

  const existingQuestionTexts = new Set( //array of already existing questions in the db
    existingQuestions.map(({ question }) => question),
  );
  const missingQuestions = journalQuestionSeed.filter( //finding just the missing questions
    ({ question }) => !existingQuestionTexts.has(question),
  );

  if (missingQuestions.length === 0) {
    return {
      inserted: 0,
      skipped: journalQuestionSeed.length,
    };
  }

  await db.insert(journalQuestionBank).values(
    missingQuestions.map((question) => ({
      ...question,
      isActive: true,
    })),
  );

  return {
    inserted: missingQuestions.length,
    skipped: journalQuestionSeed.length - missingQuestions.length,
  };
}
