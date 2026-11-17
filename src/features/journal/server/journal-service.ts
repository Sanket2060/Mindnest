import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { journalAnswers, journals, users } from "@/db/schema";
import type { JournalStartResult } from "@/features/journal/types";
import {
  getCurrentUtcDate,
  selectDailyJournalQuestions,
} from "./daily-question-service";

export class JournalUserNotFoundError extends Error {
  constructor() {
    super("User not found.");
    this.name = "JournalUserNotFoundError";
  }
}

export async function startOrResumeJournal(
  userId: string,
  now = new Date(),
): Promise<JournalStartResult> {
  const journalDate = getCurrentUtcDate(now);
  const [user] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user) {
    throw new JournalUserNotFoundError();
  }

  const dailySelection = await selectDailyJournalQuestions(journalDate);
  const inserted = await db
    .insert(journals)
    .values({ userId, journalDate })
    .onConflictDoNothing({ target: [journals.userId, journals.journalDate] }) //target means the unique constraint to check for conflict, if it exists do nothing
    .returning();

  const journal =
    inserted[0] ??
    (
      await db
        .select()
        .from(journals)
        .where(
          and(
            eq(journals.userId, userId),
            eq(journals.journalDate, journalDate),
          ),
        )
        .limit(1)
    )[0];

  if (!journal) {
    throw new Error("Journal could not be created or resumed.");
  }

  const savedAnswers = await db
    .select()
    .from(journalAnswers)
    .where(eq(journalAnswers.journalId, journal.id))
    .orderBy(asc(journalAnswers.questionNumber));
  const answerByQuestionNumber = new Map(
    savedAnswers.map((answer) => [answer.questionNumber, answer]),
  );
  const questions = dailySelection.questions.map((question) => ({
    ...question,
    answer: answerByQuestionNumber.get(question.order) ?? null,
  }));

  return {
    resumed: inserted.length === 0, //naya kholeba inserted ko length 1 hunthyo
    journal,
    questions,
    progress: {
      answeredCount: questions.filter(({ answer }) =>
        Boolean(answer?.answerText?.trim()),
      ).length,
      totalQuestions: questions.length,
    },
  };
}
