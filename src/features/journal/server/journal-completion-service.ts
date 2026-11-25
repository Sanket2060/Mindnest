import {
  isJournalMoodRating,
  JOURNAL_QUESTION_COUNT,
} from "@/features/journal/constants";
import type { JournalWorkflowSnapshot } from "@/features/journal/types";
import type { CompleteJournalInput } from "@/features/journal/validation";
import {
  getJournalWorkflowSnapshot,
  JournalNotFoundError,
} from "./journal-service";
import { JournalRepository } from "./journal-repository";

export class JournalCompletionConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "JournalCompletionConflictError";
  }
}

function matchesCompletedReview(
  journal: { summary: string | null; moodRating: number | null },
  input: CompleteJournalInput,
) {
  return (
    journal.summary === input.summary && journal.moodRating === input.moodRating
  );
}

export async function completeJournal(
  userId: string,
  journalId: string,
  input: CompleteJournalInput,
  completedAt = new Date(),
): Promise<JournalWorkflowSnapshot> {
  const journal = await JournalRepository.findByIdForUser(journalId, userId);

  if (!journal) {
    throw new JournalNotFoundError();
  }

  //if already completed and no fields changed for the final review, return the snapshot of the completed journal.
  if (journal.status === "completed") {
    if (matchesCompletedReview(journal, input)) {
      return getJournalWorkflowSnapshot(userId, journalId);
    }

    throw new JournalCompletionConflictError(
      "A completed journal cannot be changed.",
    );
  }

  if (
    !journal.summary?.trim() ||
    journal.moodRating === null ||
    !isJournalMoodRating(journal.moodRating)
  ) {
    throw new JournalCompletionConflictError(
      "The generated journal review is not ready yet.",
    );
  }

  const answers = await JournalRepository.getAnswers(journalId);
  const answeredQuestionNumbers = new Set(
    answers
      .filter((answer) => answer.answerText?.trim())
      .map((answer) => answer.questionNumber),
  );

  if (
    answeredQuestionNumbers.size !== JOURNAL_QUESTION_COUNT ||
    ![1, 2, 3, 4, 5].every((number) => answeredQuestionNumbers.has(number))
  ) {
    throw new JournalCompletionConflictError(
      "All five questions must be answered before completing the journal.",
    );
  }

  const completedJournal = await JournalRepository.completeJournal(
    journalId,
    userId,
    input.summary,
    input.moodRating,
    completedAt,
  );

  if (!completedJournal) {
    const concurrentJournal = await JournalRepository.findByIdForUser(
      journalId,
      userId,
    );

    if (
      concurrentJournal?.status !== "completed" ||
      !matchesCompletedReview(concurrentJournal, input)
    ) {
      throw new JournalCompletionConflictError(
        "The journal could not be completed because it changed in another request.",
      );
    }
  }

  return getJournalWorkflowSnapshot(userId, journalId);
}
