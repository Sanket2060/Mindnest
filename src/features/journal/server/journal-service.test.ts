import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Journal, JournalAnswer } from "@/db/schema";
import { JournalRepository } from "./journal-repository";
import {
  getCurrentUtcDate,
  selectDailyJournalQuestions,
} from "./daily-question-service";
import {
  JournalUserNotFoundError,
  startOrResumeJournal,
} from "./journal-service";

vi.mock("./journal-repository", () => ({
  JournalRepository: {
    userExists: vi.fn(),
    createIfMissing: vi.fn(),
    findByUserAndDate: vi.fn(),
    addQuestionsIfMissing: vi.fn(),
    getAnswers: vi.fn(),
  },
}));

vi.mock("./daily-question-service", () => ({
  getCurrentUtcDate: vi.fn(),
  selectDailyJournalQuestions: vi.fn(),
}));

const USER_ID = "00000000-0000-0000-0000-000000000000";
const JOURNAL_DATE = "2026-11-17";

const journal: Journal = {
  id: "11111111-1111-1111-1111-111111111111",
  userId: USER_ID,
  journalDate: JOURNAL_DATE,
  summary: null,
  moodRating: null,
  status: "in_progress",
  createdAt: new Date("2026-11-17T00:00:00Z"),
  updatedAt: new Date("2026-11-17T00:00:00Z"),
  completedAt: null,
      accountSaveRequestedAt: null,
};

const dailyQuestions = [
  {
    order: 1,
    id: 1,
    question: "How was your day?",
    category: "reflection" as const,
  },
  {
    order: 2,
    id: 2,
    question: "What made you feel good today?",
    category: "positive" as const,
  },
];

const savedQuestions: JournalAnswer[] = dailyQuestions.map((question) => ({
  id: `00000000-0000-0000-0000-00000000000${question.order}`,
  journalId: journal.id,
  questionNumber: question.order,
  questionText: question.question,
  answerText: null,
  createdAt: new Date("2026-11-17T00:00:00Z"),
  updatedAt: new Date("2026-11-17T00:00:00Z"),
}));

describe("startOrResumeJournal", () => {
  beforeEach(() => {
    vi.mocked(getCurrentUtcDate).mockReturnValue(JOURNAL_DATE); //vi.mocked() helps TypeScript understand its mocked type, and mockResolvedValue() / mockRejectedValue() control what happens when that fake function is called.
    vi.mocked(selectDailyJournalQuestions).mockResolvedValue({
      date: JOURNAL_DATE,
      created: false,
      questions: dailyQuestions,
    });
    vi.mocked(JournalRepository.userExists).mockResolvedValue(true);
    vi.mocked(JournalRepository.createIfMissing).mockResolvedValue(journal);
    vi.mocked(JournalRepository.findByUserAndDate).mockResolvedValue(journal);
    vi.mocked(JournalRepository.addQuestionsIfMissing).mockResolvedValue();
    vi.mocked(JournalRepository.getAnswers).mockResolvedValue(savedQuestions);
  });

  it("creates a journal, persists Q1/Q2, and returns Q1 as current", async () => {
    const result = await startOrResumeJournal(USER_ID);

    expect(result.resumed).toBe(false);
    expect(result.stage).toBe("answering");
    expect(result.currentQuestion?.number).toBe(1);
    expect(result.questions).toHaveLength(2);
    expect(result.progress).toEqual({ answeredCount: 0, totalQuestions: 5 });
    expect(JournalRepository.addQuestionsIfMissing).toHaveBeenCalledWith(
      journal.id,
      dailyQuestions,
    );
  });

  it("resumes the existing journal without creating another one", async () => {
    vi.mocked(JournalRepository.createIfMissing).mockResolvedValue(null);

    const result = await startOrResumeJournal(USER_ID);

    expect(result.resumed).toBe(true);
    expect(result.journal.id).toBe(journal.id);
    expect(JournalRepository.findByUserAndDate).toHaveBeenCalledWith(
      USER_ID,
      JOURNAL_DATE,
    );
  });

  it("rejects an unknown user before selecting daily questions", async () => {
    vi.mocked(JournalRepository.userExists).mockResolvedValue(false);

    await expect(startOrResumeJournal(USER_ID)).rejects.toBeInstanceOf(
      JournalUserNotFoundError,
    );
    expect(selectDailyJournalQuestions).not.toHaveBeenCalled();
  });
});
