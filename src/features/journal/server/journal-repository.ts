import {
  and,
  asc,
  desc,
  eq,
  inArray,
  isNotNull,
  isNull,
  or,
} from "drizzle-orm";
import { db } from "@/db";
import { journalAnswers, journals, users } from "@/db/schema";
import type { Journal, JournalAnswer } from "@/db/schema";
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

  async createIfMissing(
    userId: string,
    journalDate: string,
  ): Promise<Journal | null> {
    const [journal] = await db
      .insert(journals)
      .values({ userId, journalDate })
      .onConflictDoNothing({ target: [journals.userId, journals.journalDate] })
      .returning();

    return journal ?? null;
  },

  async findByUserAndDate(
    userId: string,
    journalDate: string,
  ): Promise<Journal | null> {
    const [journal] = await db
      .select()
      .from(journals)
      .where(
        and(eq(journals.userId, userId), eq(journals.journalDate, journalDate)),
      )
      .limit(1);

    return journal ?? null;
  },

  async findByIdForUser(
    journalId: string,
    userId: string,
  ): Promise<Journal | null> {
    const [journal] = await db
      .select()
      .from(journals)
      .where(and(eq(journals.id, journalId), eq(journals.userId, userId)))
      .limit(1);

    return journal ?? null;
  },

  async listCompletedByUser(userId: string, limit = 50): Promise<Journal[]> {
    return db
      .select()
      .from(journals)
      .where(and(eq(journals.userId, userId), eq(journals.status, "completed")))
      .orderBy(desc(journals.journalDate), desc(journals.completedAt))
      .limit(limit);
  },

  async findPendingAccountSaveJournals(userId: string): Promise<Journal[]> {
    return db
      .select()
      .from(journals)
      .where(
        and(
          eq(journals.userId, userId),
          isNotNull(journals.accountSaveRequestedAt),
        ),
      );
  },

  async transferPendingAccountSaveJournals(
    anonymousUserId: string,
    registeredUserId: string,
  ): Promise<Journal[]> {
    return db
      .update(journals)
      .set({ userId: registeredUserId, updatedAt: new Date() })
      .where(
        and(
          eq(journals.userId, anonymousUserId),
          isNotNull(journals.accountSaveRequestedAt),
        ),
      )
      .returning();
  },

  async prepareAccountSave(
    journalId: string,
    userId: string,
    summary: string,
    moodRating: number,
    requestedAt: Date,
  ): Promise<Journal | null> {
    const [journal] = await db
      .update(journals)
      .set({
        summary,
        moodRating,
        accountSaveRequestedAt: requestedAt,
        updatedAt: requestedAt,
      })
      .where(
        and(
          eq(journals.id, journalId),
          eq(journals.userId, userId),
          eq(journals.status, "in_progress"),
        ),
      )
      .returning();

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

  async addQuestionIfMissing(
    journalId: string,
    questionNumber: number,
    questionText: string,
  ): Promise<JournalAnswer> {
    const [insertedQuestion] = await db
      .insert(journalAnswers)
      .values({ journalId, questionNumber, questionText })
      .onConflictDoNothing({
        target: [journalAnswers.journalId, journalAnswers.questionNumber],
      })
      .returning();

    if (insertedQuestion) {
      return insertedQuestion;
    }

    const existingQuestion = await this.getAnswer(journalId, questionNumber);

    if (!existingQuestion) {
      throw new Error("Journal question could not be saved.");
    }

    return existingQuestion;
  },

  async getAnswers(journalId: string) {
    return db
      .select()
      .from(journalAnswers)
      .where(eq(journalAnswers.journalId, journalId))
      .orderBy(asc(journalAnswers.questionNumber));
  },

  async getAnswer(
    journalId: string,
    questionNumber: number,
  ): Promise<JournalAnswer | null> {
    const [answer] = await db
      .select()
      .from(journalAnswers)
      .where(
        and(
          eq(journalAnswers.journalId, journalId),
          eq(journalAnswers.questionNumber, questionNumber),
        ),
      )
      .limit(1);

    return answer ?? null;
  },

  async saveAnswerIfUnanswered(
    journalId: string,
    questionNumber: number,
    answerText: string,
  ): Promise<JournalAnswer | null> {
    const [answer] = await db
      .update(journalAnswers)
      .set({ answerText, updatedAt: new Date() })
      .where(
        and(
          eq(journalAnswers.journalId, journalId),
          eq(journalAnswers.questionNumber, questionNumber),
          isNull(journalAnswers.answerText),
        ),
      )
      .returning();

    return answer ?? null;
  },

  async reviseAnswer(
    journalId: string,
    questionNumber: number,
    answerText: string,
  ): Promise<JournalAnswer | null> {
    const [answer] = await db
      .update(journalAnswers)
      .set({ answerText, updatedAt: new Date() })
      .where(
        and(
          eq(journalAnswers.journalId, journalId),
          eq(journalAnswers.questionNumber, questionNumber),
          isNotNull(journalAnswers.answerText),
          inArray(
            journalAnswers.journalId,
            db
              .select({ id: journals.id })
              .from(journals)
              .where(
                and(
                  eq(journals.id, journalId),
                  eq(journals.status, "in_progress"),
                ),
              ),
          ),
        ),
      )
      .returning();

    return answer ?? null;
  },

  async replaceReview(
    journalId: string,
    userId: string,
    summary: string,
    moodRating: number,
  ): Promise<Journal | null> {
    const [journal] = await db
      .update(journals)
      .set({ summary, moodRating, updatedAt: new Date() })
      .where(
        and(
          eq(journals.id, journalId),
          eq(journals.userId, userId),
          eq(journals.status, "in_progress"),
          isNotNull(journals.summary),
        ),
      )
      .returning();

    return journal ?? null;
  },

  async saveReviewIfMissing(
    journalId: string,
    summary: string,
    moodRating: number,
  ): Promise<Journal | null> {
    const [journal] = await db
      .update(journals)
      .set({ summary, moodRating, updatedAt: new Date() })
      .where(
        and(
          eq(journals.id, journalId),
          eq(journals.status, "in_progress"),
          or(isNull(journals.summary), isNull(journals.moodRating)),
        ),
      )
      .returning();

    return journal ?? null;
  },

  async completeJournal(
    journalId: string,
    userId: string,
    summary: string,
    moodRating: number,
    completedAt: Date,
  ): Promise<Journal | null> {
    const [journal] = await db
      .update(journals)
      .set({
        summary,
        moodRating,
        status: "completed",
        completedAt,
        updatedAt: completedAt,
      })
      .where(
        and(
          eq(journals.id, journalId),
          eq(journals.userId, userId),
          eq(journals.status, "in_progress"),
          isNotNull(journals.summary),
          isNotNull(journals.moodRating),
        ),
      )
      .returning();

    return journal ?? null;
  },
};
