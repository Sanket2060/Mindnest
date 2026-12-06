import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Journal } from "@/db/schema";
import type { JournalWorkflowSnapshot } from "@/features/journal/types";
import { JournalRepository } from "./journal-repository";
import {
  getJournalWorkflowSnapshot,
  JournalNotFoundError,
} from "./journal-service";
import {
  JournalAccountSaveConflictError,
  prepareJournalForAccountSave,
} from "./journal-account-save-service";

vi.mock("./journal-repository", () => ({
  JournalRepository: {
    prepareAccountSave: vi.fn(),
    findByIdForUser: vi.fn(),
  },
}));

vi.mock("./journal-service", () => ({
  JournalNotFoundError: class JournalNotFoundError extends Error {},
  getJournalWorkflowSnapshot: vi.fn(),
}));

const JOURNAL_ID = "11111111-1111-1111-1111-111111111111";
const USER_ID = "22222222-2222-2222-2222-222222222222";
const requestedAt = new Date("2026-12-06T12:00:00Z");
const journal: Journal = {
  id: JOURNAL_ID,
  userId: USER_ID,
  journalDate: "2026-12-06",
  summary: "Edited summary.",
  moodRating: 5,
  status: "in_progress",
  createdAt: new Date("2026-12-06T10:00:00Z"),
  updatedAt: requestedAt,
  completedAt: null,
  accountSaveRequestedAt: requestedAt,
};
const reviewSnapshot: JournalWorkflowSnapshot = {
  stage: "review",
  journal: {
    id: JOURNAL_ID,
    journalDate: "2026-12-06",
    status: "in_progress",
    summary: "Generated summary.",
    moodRating: 3,
  },
  questions: [],
  currentQuestion: null,
  progress: { answeredCount: 5, totalQuestions: 5 },
};

describe("prepareJournalForAccountSave", () => {
  beforeEach(() => {
    vi.mocked(getJournalWorkflowSnapshot).mockReset();
    vi.mocked(JournalRepository.prepareAccountSave).mockReset();
    vi.mocked(JournalRepository.findByIdForUser).mockReset();
  });

  it("stores the final review and marks the owned journal for transfer", async () => {
    vi.mocked(getJournalWorkflowSnapshot).mockResolvedValue(reviewSnapshot);
    vi.mocked(JournalRepository.prepareAccountSave).mockResolvedValue(journal);

    await expect(
      prepareJournalForAccountSave(
        USER_ID,
        JOURNAL_ID,
        { summary: "Edited summary.", moodRating: 5 },
        requestedAt,
      ),
    ).resolves.toEqual({ journalId: JOURNAL_ID, prepared: true });
    expect(JournalRepository.prepareAccountSave).toHaveBeenCalledWith(
      JOURNAL_ID,
      USER_ID,
      "Edited summary.",
      5,
      requestedAt,
    );
  });

  it("rejects a journal that has not reached review", async () => {
    vi.mocked(getJournalWorkflowSnapshot).mockResolvedValue({
      ...reviewSnapshot,
      stage: "answering",
      currentQuestion: {
        number: 5,
        questionText: "What will you remember?",
        answerText: null,
      },
    });

    await expect(
      prepareJournalForAccountSave(USER_ID, JOURNAL_ID, {
        summary: "Too early.",
        moodRating: 3,
      }),
    ).rejects.toBeInstanceOf(JournalAccountSaveConflictError);
    expect(JournalRepository.prepareAccountSave).not.toHaveBeenCalled();
  });

  it("does not turn an ownership mismatch into a prepared save", async () => {
    vi.mocked(getJournalWorkflowSnapshot).mockResolvedValue(reviewSnapshot);
    vi.mocked(JournalRepository.prepareAccountSave).mockResolvedValue(null);
    vi.mocked(JournalRepository.findByIdForUser).mockResolvedValue(null);

    await expect(
      prepareJournalForAccountSave(USER_ID, JOURNAL_ID, {
        summary: "Edited summary.",
        moodRating: 5,
      }),
    ).rejects.toBeInstanceOf(JournalNotFoundError);
  });
});
