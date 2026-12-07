import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Journal } from "@/db/schema";
import { JournalRepository } from "./journal-repository";
import {
  getJournalWorkflowSnapshot,
  JournalNotFoundError,
} from "./journal-service";
import {
  getCompletedJournal,
  listJournalHistory,
} from "./journal-history-service";

vi.mock("./journal-repository", () => ({
  JournalRepository: { listCompletedByUser: vi.fn() },
}));

vi.mock("./journal-service", () => ({
  JournalNotFoundError: class JournalNotFoundError extends Error {},
  getJournalWorkflowSnapshot: vi.fn(),
}));

const completedJournal: Journal = {
  id: "11111111-1111-1111-1111-111111111111",
  userId: "registered-user",
  journalDate: "2026-12-06",
  summary: "A thoughtful day.",
  moodRating: 4,
  status: "completed",
  createdAt: new Date("2026-12-06T10:00:00Z"),
  updatedAt: new Date("2026-12-06T12:00:00Z"),
  completedAt: new Date("2026-12-06T12:00:00Z"),
  accountSaveRequestedAt: null,
};

const completedSnapshot = {
  stage: "completed" as const,
  journal: {
    id: completedJournal.id,
    journalDate: completedJournal.journalDate,
    status: "completed" as const,
    summary: completedJournal.summary,
    moodRating: 4 as const,
  },
  questions: [],
  currentQuestion: null,
  progress: { answeredCount: 5, totalQuestions: 5 as const },
};

describe("journal history service", () => {
  beforeEach(() => {
    vi.mocked(JournalRepository.listCompletedByUser).mockReset();
    vi.mocked(getJournalWorkflowSnapshot).mockReset();
  });

  it("returns a compact list of completed journals", async () => {
    vi.mocked(JournalRepository.listCompletedByUser).mockResolvedValue([
      completedJournal,
    ]);

    await expect(listJournalHistory("registered-user")).resolves.toEqual([
      {
        id: completedJournal.id,
        journalDate: "2026-12-06",
        summary: "A thoughtful day.",
        moodRating: 4,
        completedAt: "2026-12-06T12:00:00.000Z",
      },
    ]);
    expect(JournalRepository.listCompletedByUser).toHaveBeenCalledWith(
      "registered-user",
      50,
    );
  });

  it("omits malformed incomplete history rows", async () => {
    vi.mocked(JournalRepository.listCompletedByUser).mockResolvedValue([
      { ...completedJournal, summary: null },
    ]);

    await expect(listJournalHistory("registered-user")).resolves.toEqual([]);
  });

  it("returns an ownership-checked completed journal", async () => {
    vi.mocked(getJournalWorkflowSnapshot).mockResolvedValue(completedSnapshot);

    await expect(
      getCompletedJournal("registered-user", completedJournal.id),
    ).resolves.toEqual(completedSnapshot);
  });

  it("does not expose an in-progress journal through history", async () => {
    vi.mocked(getJournalWorkflowSnapshot).mockResolvedValue({
      ...completedSnapshot,
      stage: "review",
      journal: { ...completedSnapshot.journal, status: "in_progress" },
    });

    await expect(
      getCompletedJournal("registered-user", completedJournal.id),
    ).rejects.toBeInstanceOf(JournalNotFoundError);
  });
});
