import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { journalAnswers, journals, users } from "@/db/schema";
import type { SelectedDailyQuestion } from "@/features/journal/types";

export const JournalRepository = {
  async userExists(userId: string) {
    const [user] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    return Boolean(user);
  },

  async createIfMissing(userId: string, journalDate: string) {
    const [journal] = await db
      .insert(journals)
      .values({ userId, journalDate })
      .onConflictDoNothing({ target: [journals.userId, journals.journalDate] })
      .returning();

    return journal ?? null;
  },

  async findByUserAndDate(userId: string, journalDate: string) {
    const [journal] = await db
      .select()
      .from(journals)
      .where(
        and(eq(journals.userId, userId), eq(journals.journalDate, journalDate)),
      )
      .limit(1);

    return journal ?? null;
  },

  async addQuestionsIfMissing(
    journalId: string,
    questions: SelectedDailyQuestion[],
  ) {
    if (questions.length === 0) return;

    await db
      .insert(journalAnswers)
      .values(
        questions.map((question) => ({
          journalId,
          questionNumber: question.order,
          questionText: question.question,
        })),
      )
      .onConflictDoNothing({
        target: [journalAnswers.journalId, journalAnswers.questionNumber],
      });
  },

  async getAnswers(journalId: string) {
    return db
      .select()
      .from(journalAnswers)
      .where(eq(journalAnswers.journalId, journalId))
      .orderBy(asc(journalAnswers.questionNumber));
  },
};
