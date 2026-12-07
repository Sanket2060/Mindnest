import { isJournalMoodRating } from "@/features/journal/constants";
import type {
  JournalHistoryItem,
  JournalWorkflowSnapshot,
} from "@/features/journal/types";
import { JournalRepository } from "./journal-repository";
import {
  getJournalWorkflowSnapshot,
  JournalNotFoundError,
} from "./journal-service";

const JOURNAL_HISTORY_LIMIT = 50;

export async function listJournalHistory(
  userId: string,
): Promise<JournalHistoryItem[]> {
  const journals = await JournalRepository.listCompletedByUser(
    userId,
    JOURNAL_HISTORY_LIMIT,
  );

  return journals.flatMap((journal) => {
    if (
      !journal.summary?.trim() ||
      journal.moodRating === null ||
      !isJournalMoodRating(journal.moodRating) ||
      !journal.completedAt
    ) {
      return [];
    }

    return [
      {
        id: journal.id,
        journalDate: journal.journalDate,
        summary: journal.summary,
        moodRating: journal.moodRating,
        completedAt: journal.completedAt.toISOString(),
      },
    ];
  });
}

export async function getCompletedJournal(
  userId: string,
  journalId: string,
): Promise<JournalWorkflowSnapshot> {
  const snapshot = await getJournalWorkflowSnapshot(userId, journalId);

  if (snapshot.stage !== "completed") {
    throw new JournalNotFoundError();
  }

  return snapshot;
}
