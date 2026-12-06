import { JournalRepository } from "./journal-repository";

export class JournalOwnershipTransferConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "JournalOwnershipTransferConflictError";
  }
}

export async function transferPendingAnonymousJournals(
  anonymousUserId: string,
  registeredUserId: string,
) {
  if (anonymousUserId === registeredUserId) {
    return { transferredCount: 0 };
  }

  const pendingJournals =
    await JournalRepository.findPendingAccountSaveJournals(anonymousUserId);

  if (pendingJournals.length === 0) {
    return { transferredCount: 0 };
  }

  const conflictingJournal = await Promise.all(
    pendingJournals.map((journal) =>
      JournalRepository.findByUserAndDate(
        registeredUserId,
        journal.journalDate,
      ),
    ),
  ).then((journals) => journals.find(Boolean));

  if (conflictingJournal) {
    throw new JournalOwnershipTransferConflictError(
      "The registered account already has a journal for this date.",
    );
  }

  const transferredJournals =
    await JournalRepository.transferPendingAccountSaveJournals(
      anonymousUserId,
      registeredUserId,
    );

  if (transferredJournals.length !== pendingJournals.length) {
    throw new JournalOwnershipTransferConflictError(
      "The guest journal changed while account ownership was being transferred.",
    );
  }

  return { transferredCount: transferredJournals.length };
}
