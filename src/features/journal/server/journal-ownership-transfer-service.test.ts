import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Journal } from "@/db/schema";
import { JournalRepository } from "./journal-repository";
import {
  JournalOwnershipTransferConflictError,
  transferPendingAnonymousJournals,
} from "./journal-ownership-transfer-service";

vi.mock("./journal-repository", () => ({
  JournalRepository: {
    findPendingAccountSaveJournals: vi.fn(),
    findByUserAndDate: vi.fn(),
    transferPendingAccountSaveJournals: vi.fn(),
  },
}));

const pendingJournal = {
  id: "11111111-1111-1111-1111-111111111111",
  userId: "anonymous-user",
  journalDate: "2026-12-06",
  summary: "A good day.",
  moodRating: 4,
  status: "in_progress",
  createdAt: new Date("2026-12-06T00:00:00Z"),
  updatedAt: new Date("2026-12-06T00:00:00Z"),
  completedAt: null,
  accountSaveRequestedAt: new Date("2026-12-06T01:00:00Z"),
} satisfies Journal;

describe("transferPendingAnonymousJournals", () => {
  beforeEach(() => {
    vi.mocked(
      JournalRepository.findPendingAccountSaveJournals,
    ).mockReset();
    vi.mocked(JournalRepository.findByUserAndDate).mockReset();
    vi.mocked(
      JournalRepository.transferPendingAccountSaveJournals,
    ).mockReset();
  });

  it("transfers only journals explicitly prepared for account saving", async () => {
    vi.mocked(
      JournalRepository.findPendingAccountSaveJournals,
    ).mockResolvedValue([pendingJournal]);
    vi.mocked(JournalRepository.findByUserAndDate).mockResolvedValue(null);
    vi.mocked(
      JournalRepository.transferPendingAccountSaveJournals,
    ).mockResolvedValue([
      { ...pendingJournal, userId: "registered-user" },
    ]);

    await expect(
      transferPendingAnonymousJournals(
        "anonymous-user",
        "registered-user",
      ),
    ).resolves.toEqual({ transferredCount: 1 });
    expect(
      JournalRepository.transferPendingAccountSaveJournals,
    ).toHaveBeenCalledWith("anonymous-user", "registered-user");
  });

  it("does nothing when the anonymous user has no pending save", async () => {
    vi.mocked(
      JournalRepository.findPendingAccountSaveJournals,
    ).mockResolvedValue([]);

    await expect(
      transferPendingAnonymousJournals(
        "anonymous-user",
        "registered-user",
      ),
    ).resolves.toEqual({ transferredCount: 0 });
    expect(
      JournalRepository.transferPendingAccountSaveJournals,
    ).not.toHaveBeenCalled();
  });

  it("does not overwrite an existing registered journal for the same date", async () => {
    vi.mocked(
      JournalRepository.findPendingAccountSaveJournals,
    ).mockResolvedValue([pendingJournal]);
    vi.mocked(JournalRepository.findByUserAndDate).mockResolvedValue({
      ...pendingJournal,
      id: "22222222-2222-2222-2222-222222222222",
      userId: "registered-user",
      accountSaveRequestedAt: null,
    });

    await expect(
      transferPendingAnonymousJournals(
        "anonymous-user",
        "registered-user",
      ),
    ).rejects.toBeInstanceOf(JournalOwnershipTransferConflictError);
    expect(
      JournalRepository.transferPendingAccountSaveJournals,
    ).not.toHaveBeenCalled();
  });

  it("detects a concurrent ownership change instead of reporting success", async () => {
    vi.mocked(
      JournalRepository.findPendingAccountSaveJournals,
    ).mockResolvedValue([pendingJournal]);
    vi.mocked(JournalRepository.findByUserAndDate).mockResolvedValue(null);
    vi.mocked(
      JournalRepository.transferPendingAccountSaveJournals,
    ).mockResolvedValue([]);

    await expect(
      transferPendingAnonymousJournals(
        "anonymous-user",
        "registered-user",
      ),
    ).rejects.toBeInstanceOf(JournalOwnershipTransferConflictError);
  });
});
