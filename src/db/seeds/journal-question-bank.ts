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

export async function seedJournalQuestionBank() {
  const questionTexts = journalQuestionSeed.map(({ question }) => question);
  const existingQuestions = await db
    .select({ question: journalQuestionBank.question })
    .from(journalQuestionBank)
    .where(inArray(journalQuestionBank.question, questionTexts)); //match current db with the seed data to avoid duplicates

  const existingQuestionTexts = new Set(
    existingQuestions.map(({ question }) => question),
  );
  const missingQuestions = journalQuestionSeed.filter(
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
