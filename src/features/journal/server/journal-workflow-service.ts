import type { SubmitJournalAnswerInput } from "@/features/journal/validation";
import type { JournalWorkflowSnapshot } from "@/features/journal/types";
import {
  getJournalWorkflowSnapshot,
  JournalNotFoundError,
} from "./journal-service";
import { JournalRepository } from "./journal-repository";

export class JournalWorkflowConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "JournalWorkflowConflictError";
  }
}

export async function submitJournalAnswer(
  userId: string,
  journalId: string,
  input: SubmitJournalAnswerInput,
): Promise<JournalWorkflowSnapshot> {
  const journal = await JournalRepository.findByIdForUser(journalId, userId);

  if (!journal) {
    throw new JournalNotFoundError();
  }

  if (journal.status === "completed") {
    throw new JournalWorkflowConflictError(
      "A completed journal cannot accept new answers.",
    );
  }
  //if answer is not for Q1, throw error but isn't this function for all the questions?if not why input has questionNumber?
  if (input.questionNumber !== 1) {
    throw new JournalWorkflowConflictError(
      "Q1 must be answered before later questions.",
    );
  }

  const q1 = await JournalRepository.getAnswer(journalId, 1);

  //q1 is created at start of journal
  if (!q1) {
    throw new JournalWorkflowConflictError(
      "Q1 is not available for this journal.",
    );
  }

  if (q1.answerText !== null) {
    if (q1.answerText === input.answerText) {
      return getJournalWorkflowSnapshot(userId, journalId);
    }

    throw new JournalWorkflowConflictError(
      "Q1 is already answered and cannot be changed after advancing.",
    );
  }

  const saved = await JournalRepository.saveAnswerIfUnanswered(
    journalId,
    1,
    input.answerText,
  );

  if (!saved) {
    const concurrentAnswer = await JournalRepository.getAnswer(journalId, 1);

    if (concurrentAnswer?.answerText !== input.answerText) {
      throw new JournalWorkflowConflictError(
        "Q1 was answered by another request.",
      );
    }
  }

  return getJournalWorkflowSnapshot(userId, journalId);
}
