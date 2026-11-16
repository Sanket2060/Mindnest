import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { dailyJournalQuestions, journalQuestionBank } from "@/db/schema";
import type { JournalQuestionCategory } from "@/db/schema";

const QUESTIONS_PER_DAY = 2;

type QuestionCandidate = {
  id: number;
  question: string;
  category: JournalQuestionCategory;
};

export type SelectedDailyQuestion = {
  order: number;
  id: number;
  question: string;
  category: JournalQuestionCategory;
};

export type DailyQuestionSelectionResult = {
  date: string;
  created: boolean;
  questions: SelectedDailyQuestion[];
};

export class InsufficientJournalQuestionsError extends Error {
  constructor() {
    super("At least two active journal question categories are required.");
    this.name = "InsufficientJournalQuestionsError";
  }
}

export function getCurrentUtcDate(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

function chooseRandom<T>(items: T[], random: () => number): T {
  return items[Math.floor(random() * items.length)];
}

//adds one or two questions based on unselected questions for the day
export function chooseDailyQuestions(
  candidates: QuestionCandidate[],
  alreadySelected: QuestionCandidate[] = [],
  random: () => number = Math.random,
) {
  const selected = [...alreadySelected];
  const selectedIds = new Set(selected.map(({ id }) => id));
  const selectedCategories = new Set(selected.map(({ category }) => category));

  while (selected.length < QUESTIONS_PER_DAY) {
    //removing the already selected questions and category for today as it was already used yesterday.!NOTE:might change this logic later
    const eligible = candidates.filter(
      ({ id, category }) =>
        !selectedIds.has(id) && !selectedCategories.has(category),
    );

    if (eligible.length === 0) {
      throw new InsufficientJournalQuestionsError();
    }

    const next = chooseRandom(eligible, random);

    selected.push(next);
    selectedIds.add(next.id);
    selectedCategories.add(next.category);
  }

  return selected;
}

async function getQuestionsForDate(
  targetDate: string,
): Promise<SelectedDailyQuestion[]> {
  const rows = await db
    .select({
      order: dailyJournalQuestions.questionOrder,
      id: journalQuestionBank.id,
      question: journalQuestionBank.question,
      category: journalQuestionBank.category,
    })
    .from(dailyJournalQuestions)
    .innerJoin(
      journalQuestionBank,
      eq(dailyJournalQuestions.questionId, journalQuestionBank.id),
    )
    .where(eq(dailyJournalQuestions.date, targetDate))
    .orderBy(asc(dailyJournalQuestions.questionOrder));

  return rows;
}

export async function selectDailyJournalQuestions(
  targetDate: string,
  random: () => number = Math.random, //but the caller isn't sending this params
): Promise<DailyQuestionSelectionResult> {
  const existing = await getQuestionsForDate(targetDate);

  if (existing.length === QUESTIONS_PER_DAY) {
    return {
      date: targetDate,
      created: false,
      questions: existing,
    };
  }

  const candidates = await db
    .select({
      id: journalQuestionBank.id,
      question: journalQuestionBank.question,
      category: journalQuestionBank.category,
    })
    .from(journalQuestionBank)
    .where(eq(journalQuestionBank.isActive, true));
  const existingCandidates: QuestionCandidate[] = existing.map((question) => ({
    id: question.id,
    question: question.question,
    category: question.category,
  }));

  const selected = chooseDailyQuestions(candidates, existingCandidates, random);
  const occupiedOrders = new Set(existing.map(({ order }) => order));
  const existingIds = new Set(existing.map(({ id }) => id));
  const missingOrders = Array.from(
    { length: QUESTIONS_PER_DAY },
    (_, index) => index + 1,
  ).filter((order) => !occupiedOrders.has(order));
  const newQuestions = selected.filter(({ id }) => !existingIds.has(id));

  const inserted = await db
    .insert(dailyJournalQuestions)
    .values(
      missingOrders.map((order, index) => ({
        date: targetDate,
        questionOrder: order,
        questionId: newQuestions[index].id,
      })),
    )
    .onConflictDoNothing()
    .returning({ order: dailyJournalQuestions.questionOrder });

  const persisted = await getQuestionsForDate(targetDate);

  if (persisted.length !== QUESTIONS_PER_DAY) {
    throw new Error("Daily journal question selection was incomplete.");
  }

  return {
    date: targetDate,
    created: inserted.length > 0,
    questions: persisted,
  };
}

export async function selectTodayJournalQuestions(
  now = new Date(),
): Promise<DailyQuestionSelectionResult> {
  return selectDailyJournalQuestions(getCurrentUtcDate(now));
}
