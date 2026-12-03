import {
  isJournalMoodRating,
  isJournalQuestionNumber,
  JOURNAL_QUESTION_COUNT,
} from "@/features/journal/constants";
import type { JournalWorkflowStartResult } from "@/features/journal/types";
import type { Journal, JournalAnswer } from "@/db/schema";
import type { JournalWorkflowSnapshot } from "@/features/journal/types";
import {
  getCurrentUtcDate,
  selectDailyJournalQuestions,
} from "./daily-question-service";
import { JournalRepository } from "./journal-repository";

export class JournalUserNotFoundError extends Error {
  constructor() {
    super("User not found.");
    this.name = "JournalUserNotFoundError";
  }
}

export class JournalNotFoundError extends Error {
  constructor() {
    super("Journal not found.");
    this.name = "JournalNotFoundError";
  }
}

//returns a snapshot of the journal workflow for the given user and journal ID
function buildJournalWorkflowSnapshot(
  journal: Journal,
  savedAnswers: JournalAnswer[],
): JournalWorkflowSnapshot {
  const questions = savedAnswers.flatMap((answer) =>
    isJournalQuestionNumber(answer.questionNumber)
      ? [
          {
            number: answer.questionNumber,
            questionText: answer.questionText,
            answerText: answer.answerText,
          },
        ]
      : [],
  );
  const stage =
    journal.status === "completed"
      ? "completed"
      : journal.summary
        ? "review"
        : "answering";
  const currentQuestion =
    stage === "answering"
      ? (questions.find(({ answerText }) => !answerText?.trim()) ?? null)
      : null;

  return {
    stage,
    journal: {
      id: journal.id,
      journalDate: journal.journalDate,
      status: journal.status,
      summary: journal.summary,
      moodRating:
        journal.moodRating !== null && isJournalMoodRating(journal.moodRating)
          ? journal.moodRating
          : null,
    },
    questions,
    currentQuestion,
    progress: {
      answeredCount: questions.filter(({ answerText }) => answerText?.trim())
        .length,
      totalQuestions: JOURNAL_QUESTION_COUNT,
    },
  };
}

//provide the specific tables values like journal details and it's saved answer to another function to build a snapshot.
export async function getJournalWorkflowSnapshot(
  userId: string,
  journalId: string,
): Promise<JournalWorkflowSnapshot> {
  const journal = await JournalRepository.findByIdForUser(journalId, userId);

  if (!journal) {
    throw new JournalNotFoundError();
  }

  const savedAnswers = await JournalRepository.getAnswers(journal.id);
  return buildJournalWorkflowSnapshot(journal, savedAnswers);
}

export async function startOrResumeJournal(
  userId: string,
  now = new Date(),
): Promise<JournalWorkflowStartResult> {
  const journalDate = getCurrentUtcDate(now);

  if (!(await JournalRepository.userExists(userId))) {
    throw new JournalUserNotFoundError();
  }

  const dailySelection = await selectDailyJournalQuestions(journalDate);
  const insertedJournal = await JournalRepository.createIfMissing(
    userId,
    journalDate,
  );
  const journal =
    insertedJournal ??
    (await JournalRepository.findByUserAndDate(userId, journalDate));

  if (!journal) {
    throw new Error("Journal could not be created or resumed.");
  }

  await JournalRepository.addQuestionsIfMissing(
    journal.id,
    dailySelection.questions,
  );

  const savedAnswers = await JournalRepository.getAnswers(journal.id);
  const snapshot = buildJournalWorkflowSnapshot(journal, savedAnswers);

  return {
    resumed: insertedJournal === null,
    ...snapshot,
  };
}
