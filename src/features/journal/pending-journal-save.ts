import { completeJournalSchema } from "@/features/journal/validation";
import type { CompleteJournalInput } from "@/features/journal/validation";

const PENDING_JOURNAL_SAVE_KEY = "serenity:pending-journal-save";

type PendingJournalSave = {
  journalId: string;
  input: CompleteJournalInput;
};

export function storePendingJournalSave(pendingSave: PendingJournalSave) {
  window.sessionStorage.setItem(
    PENDING_JOURNAL_SAVE_KEY,
    JSON.stringify(pendingSave),
  );
}

export function readPendingJournalSave(
  expectedJournalId: string,
): PendingJournalSave | null {
  const serialized = window.sessionStorage.getItem(PENDING_JOURNAL_SAVE_KEY);
  if (!serialized) return null;

  try {
    const parsed: unknown = JSON.parse(serialized);
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      !("journalId" in parsed) ||
      parsed.journalId !== expectedJournalId ||
      !("input" in parsed)
    ) {
      return null;
    }

    const input = completeJournalSchema.safeParse(parsed.input);
    return input.success
      ? { journalId: expectedJournalId, input: input.data }
      : null;
  } catch {
    return null;
  }
}

export function clearPendingJournalSave() {
  window.sessionStorage.removeItem(PENDING_JOURNAL_SAVE_KEY);
}
