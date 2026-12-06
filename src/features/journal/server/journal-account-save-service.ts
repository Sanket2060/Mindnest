import type { CompleteJournalInput } from "@/features/journal/validation";
import {
  getJournalWorkflowSnapshot,
  JournalNotFoundError,
} from "./journal-service";
import { JournalRepository } from "./journal-repository";

export class JournalAccountSaveConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "JournalAccountSaveConflictError";
  }
}

export async function prepareJournalForAccountSave(
  userId: string,
  journalId: string,
  input: CompleteJournalInput,
  requestedAt = new Date(),
) {
  const snapshot = await getJournalWorkflowSnapshot(userId, journalId);

  if (snapshot.stage !== "review") {
    throw new JournalAccountSaveConflictError(
      "The journal must be ready for review before it can be saved to an account.",
    );
  }

  const preparedJournal = await JournalRepository.prepareAccountSave(
    journalId,
    userId,
    input.summary,
    input.moodRating,
    requestedAt,
  );

  if (!preparedJournal) {
    const currentJournal = await JournalRepository.findByIdForUser(
      journalId,
      userId,
    );

    if (!currentJournal) {
      throw new JournalNotFoundError();
    }

    throw new JournalAccountSaveConflictError(
      "The journal changed while it was being prepared for account saving.",
    );
  }

  return { journalId: preparedJournal.id, prepared: true as const };
}
