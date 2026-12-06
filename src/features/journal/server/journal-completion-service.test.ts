import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Journal, JournalAnswer } from "@/db/schema";
import {
  completeJournal,
  JournalCompletionConflictError,
} from "./journal-completion-service";
import { JournalRepository } from "./journal-repository";

vi.mock("./journal-repository", () => ({
  JournalRepository: {
    findByIdForUser: vi.fn(),
    getAnswers: vi.fn(),
    completeJournal: vi.fn(),
  },
}));

vi.mock("./daily-question-service", () => ({
  getCurrentUtcDate: vi.fn(),
  selectDailyJournalQuestions: vi.fn(),
}));

const USER_ID = "00000000-0000-0000-0000-000000000000";
const JOURNAL_ID = "11111111-1111-1111-1111-111111111111";
const COMPLETED_AT = new Date("2026-11-22T12:00:00Z");
const input = { summary: "My edited summary.", moodRating: 4 as const };

function createAnswer(number: number, answerText: string | null = "Answer") {
  return {
    id: `00000000-0000-0000-0000-00000000000${number}`,
    journalId: JOURNAL_ID,
    questionNumber: number,
    questionText: `Question ${number}`,
    answerText,
    createdAt: new Date("2026-11-22T00:00:00Z"),
    updatedAt: new Date("2026-11-22T00:00:00Z"),
  } satisfies JournalAnswer;
}

describe("completeJournal", () => {
  let journal: Journal;
  let answers: JournalAnswer[];

  beforeEach(() => {
    journal = {
      id: JOURNAL_ID,
      userId: USER_ID,
      journalDate: "2026-11-22",
      summary: "Generated summary.",
      moodRating: 3,
      status: "in_progress",
      createdAt: new Date("2026-11-22T00:00:00Z"),
      updatedAt: new Date("2026-11-22T00:00:00Z"),
      completedAt: null,
    accountSaveRequestedAt: null,
    };
    answers = [1, 2, 3, 4, 5].map((number) => createAnswer(number));

    vi.mocked(JournalRepository.findByIdForUser).mockImplementation(
      async () => journal,
    );
    vi.mocked(JournalRepository.getAnswers).mockImplementation(
      async () => answers,
    );
    vi.mocked(JournalRepository.completeJournal).mockImplementation(
      async (_journalId, _userId, summary, moodRating, completedAt) => {
        journal = {
          ...journal,
          summary,
          moodRating,
          status: "completed",
          completedAt,
        };
        return journal;
      },
    );
  });

  it("atomically saves the edited review and completes the journal", async () => {
    const result = await completeJournal(
      USER_ID,
      JOURNAL_ID,
      input,
      COMPLETED_AT,
    );

    expect(JournalRepository.completeJournal).toHaveBeenCalledWith(
      JOURNAL_ID,
      USER_ID,
      input.summary,
      input.moodRating,
      COMPLETED_AT,
    );
    expect(result.stage).toBe("completed");
    expect(result.journal).toEqual(
      expect.objectContaining({
        status: "completed",
        summary: input.summary,
        moodRating: input.moodRating,
      }),
    );
  });

  it("rejects completion before all five answers are saved", async () => {
    answers[4] = createAnswer(5, null);

    await expect(
      completeJournal(USER_ID, JOURNAL_ID, input, COMPLETED_AT),
    ).rejects.toBeInstanceOf(JournalCompletionConflictError);
    expect(JournalRepository.completeJournal).not.toHaveBeenCalled();
  });

  it("rejects completion before the generated review exists", async () => {
    journal = { ...journal, summary: null, moodRating: null };

    await expect(
      completeJournal(USER_ID, JOURNAL_ID, input, COMPLETED_AT),
    ).rejects.toBeInstanceOf(JournalCompletionConflictError);
    expect(JournalRepository.getAnswers).not.toHaveBeenCalled();
  });

  it("treats an identical retry of a completed journal as idempotent", async () => {
    journal = {
      ...journal,
      status: "completed",
      summary: input.summary,
      moodRating: input.moodRating,
      completedAt: COMPLETED_AT,
    };

    const result = await completeJournal(USER_ID, JOURNAL_ID, input);

    expect(result.stage).toBe("completed");
    expect(JournalRepository.completeJournal).not.toHaveBeenCalled();
  });

  it("rejects changes to an already completed journal", async () => {
    journal = {
      ...journal,
      status: "completed",
      summary: "Previously saved summary.",
      completedAt: COMPLETED_AT,
    };

    await expect(
      completeJournal(USER_ID, JOURNAL_ID, input),
    ).rejects.toBeInstanceOf(JournalCompletionConflictError);
  });

  it("accepts an identical concurrent completion", async () => {
    vi.mocked(JournalRepository.completeJournal).mockImplementationOnce(
      async () => {
        journal = {
          ...journal,
          status: "completed",
          summary: input.summary,
          moodRating: input.moodRating,
          completedAt: COMPLETED_AT,
        };
        return null;
      },
    );

    const result = await completeJournal(
      USER_ID,
      JOURNAL_ID,
      input,
      COMPLETED_AT,
    );

    expect(result.stage).toBe("completed");
  });
});
