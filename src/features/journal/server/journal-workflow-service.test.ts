import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Journal, JournalAnswer } from "@/db/schema";
import { JournalRepository } from "./journal-repository";
import {
  JournalWorkflowConflictError,
  submitJournalAnswer,
} from "./journal-workflow-service";
import { JournalNotFoundError } from "./journal-service";

vi.mock("./journal-repository", () => ({
  JournalRepository: {
    findByIdForUser: vi.fn(),
    getAnswer: vi.fn(),
    getAnswers: vi.fn(),
    saveAnswerIfUnanswered: vi.fn(),
  },
}));

vi.mock("./daily-question-service", () => ({
  getCurrentUtcDate: vi.fn(),
  selectDailyJournalQuestions: vi.fn(),
}));

const USER_ID = "00000000-0000-0000-0000-000000000000";
const JOURNAL_ID = "11111111-1111-1111-1111-111111111111";

const journal: Journal = {
  id: JOURNAL_ID,
  userId: USER_ID,
  journalDate: "2026-11-17",
  summary: null,
  moodRating: null,
  status: "in_progress",
  createdAt: new Date("2026-11-17T00:00:00Z"),
  updatedAt: new Date("2026-11-17T00:00:00Z"),
  completedAt: null,
};

function createQuestion(
  questionNumber: number,
  answerText: string | null = null,
): JournalAnswer {
  return {
    id: `00000000-0000-0000-0000-00000000000${questionNumber}`,
    journalId: JOURNAL_ID,
    questionNumber,
    questionText: `Question ${questionNumber}`,
    answerText,
    createdAt: new Date("2026-11-17T00:00:00Z"),
    updatedAt: new Date("2026-11-17T00:00:00Z"),
  };
}

describe("submitJournalAnswer", () => {
  let q1: JournalAnswer;
  let q2: JournalAnswer;

  beforeEach(() => {
    q1 = createQuestion(1);
    q2 = createQuestion(2);

    vi.mocked(JournalRepository.findByIdForUser).mockResolvedValue(journal);
    vi.mocked(JournalRepository.getAnswer).mockImplementation(
      async (_journalId, questionNumber) => (questionNumber === 1 ? q1 : q2),
    );
    vi.mocked(JournalRepository.getAnswers).mockImplementation(async () => [
      q1,
      q2,
    ]);
    vi.mocked(JournalRepository.saveAnswerIfUnanswered).mockImplementation(
      async (_journalId, _questionNumber, answerText) => {
        if (q1.answerText !== null) return null;
        q1 = { ...q1, answerText };
        return q1;
      },
    );
  });

  it("saves Q1 and advances the workflow to Q2", async () => {
    const result = await submitJournalAnswer(USER_ID, JOURNAL_ID, {
      questionNumber: 1,
      answerText: "It was a calm day.",
    });

    expect(result.currentQuestion?.number).toBe(2);
    expect(result.progress.answeredCount).toBe(1);
    expect(JournalRepository.saveAnswerIfUnanswered).toHaveBeenCalledOnce();
  });

  it("treats an identical retry as idempotent", async () => {
    q1 = createQuestion(1, "It was a calm day.");

    const result = await submitJournalAnswer(USER_ID, JOURNAL_ID, {
      questionNumber: 1,
      answerText: "It was a calm day.",
    });

    expect(result.currentQuestion?.number).toBe(2);
    expect(JournalRepository.saveAnswerIfUnanswered).not.toHaveBeenCalled();
  });

  it("rejects changing Q1 after the workflow has advanced", async () => {
    q1 = createQuestion(1, "Original answer");

    await expect(
      submitJournalAnswer(USER_ID, JOURNAL_ID, {
        questionNumber: 1,
        answerText: "Changed answer",
      }),
    ).rejects.toBeInstanceOf(JournalWorkflowConflictError);
  });

  it("rejects Q2 until its workflow step is implemented", async () => {
    await expect(
      submitJournalAnswer(USER_ID, JOURNAL_ID, {
        questionNumber: 2,
        answerText: "Too early",
      }),
    ).rejects.toBeInstanceOf(JournalWorkflowConflictError);
  });

  it("rejects a journal that does not belong to the current user", async () => {
    vi.mocked(JournalRepository.findByIdForUser).mockResolvedValue(null);

    await expect(
      submitJournalAnswer(USER_ID, JOURNAL_ID, {
        questionNumber: 1,
        answerText: "Answer",
      }),
    ).rejects.toBeInstanceOf(JournalNotFoundError);
  });

  it("rejects answers after journal completion", async () => {
    vi.mocked(JournalRepository.findByIdForUser).mockResolvedValue({
      ...journal,
      status: "completed",
    });

    await expect(
      submitJournalAnswer(USER_ID, JOURNAL_ID, {
        questionNumber: 1,
        answerText: "Answer",
      }),
    ).rejects.toBeInstanceOf(JournalWorkflowConflictError);
  });
});
