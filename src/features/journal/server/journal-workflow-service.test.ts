import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Journal, JournalAnswer } from "@/db/schema";
import { FINAL_JOURNAL_QUESTION } from "@/features/journal/constants";
import { JournalRepository } from "./journal-repository";
import {
  JournalWorkflowConflictError,
  submitJournalAnswer,
} from "./journal-workflow-service";
import { JournalNotFoundError } from "./journal-service";
import { JournalAiService } from "./journal-ai-service";

vi.mock("./journal-repository", () => ({
  JournalRepository: {
    findByIdForUser: vi.fn(),
    getAnswer: vi.fn(),
    getAnswers: vi.fn(),
    saveAnswerIfUnanswered: vi.fn(),
    addQuestionIfMissing: vi.fn(),
  },
}));

vi.mock("./journal-ai-service", () => ({
  JournalAiService: {
    generateFollowUpQuestion: vi.fn(),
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
      accountSaveRequestedAt: null,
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
  let q3: JournalAnswer | null;
  let q4: JournalAnswer | null;
  let q5: JournalAnswer | null;

  beforeEach(() => {
    q1 = createQuestion(1);
    q2 = createQuestion(2);
    q3 = null;
    q4 = null;
    q5 = null;

    vi.mocked(JournalRepository.findByIdForUser).mockResolvedValue(journal);
    vi.mocked(JournalRepository.getAnswer).mockImplementation(
      async (_journalId, questionNumber) => {
        if (questionNumber === 1) return q1;
        if (questionNumber === 2) return q2;
        if (questionNumber === 3) return q3;
        if (questionNumber === 4) return q4;
        return q5;
      },
    );
    vi.mocked(JournalRepository.getAnswers).mockImplementation(async () => [
      q1,
      q2,
      ...(q3 ? [q3] : []),
      ...(q4 ? [q4] : []),
      ...(q5 ? [q5] : []),
    ]);
    vi.mocked(JournalRepository.saveAnswerIfUnanswered).mockImplementation(
      async (_journalId, questionNumber, answerText) => {
        const question =
          questionNumber === 1
            ? q1
            : questionNumber === 2
              ? q2
              : questionNumber === 3
                ? q3
                : q4;

        if (!question || question.answerText !== null) return null;

        const savedQuestion = { ...question, answerText };
        if (questionNumber === 1) q1 = savedQuestion;
        if (questionNumber === 2) q2 = savedQuestion;
        if (questionNumber === 3) q3 = savedQuestion;
        if (questionNumber === 4) q4 = savedQuestion;
        return savedQuestion;
      },
    );
    vi.mocked(JournalAiService.generateFollowUpQuestion).mockResolvedValue(
      "What helped you feel calm today?",
    );
    vi.mocked(JournalRepository.addQuestionIfMissing).mockImplementation(
      async (_journalId, questionNumber, questionText) => {
        if (questionNumber === 3) {
          q3 ??= { ...createQuestion(3), questionText };
          return q3;
        }

        if (questionNumber === 4) {
          q4 ??= { ...createQuestion(4), questionText };
          return q4;
        }

        q5 ??= { ...createQuestion(5), questionText };
        return q5;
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

  it("rejects Q2 when Q1 has not been answered", async () => {
    await expect(
      submitJournalAnswer(USER_ID, JOURNAL_ID, {
        questionNumber: 2,
        answerText: "Too early",
      }),
    ).rejects.toBeInstanceOf(JournalWorkflowConflictError);
    expect(JournalAiService.generateFollowUpQuestion).not.toHaveBeenCalled();
  });

  it("saves Q2, generates Q3 from Q1/Q2, and advances to Q3", async () => {
    q1 = createQuestion(1, "It was a calm day.");

    const result = await submitJournalAnswer(USER_ID, JOURNAL_ID, {
      questionNumber: 2,
      answerText: "A quiet walk helped.",
    });

    expect(JournalAiService.generateFollowUpQuestion).toHaveBeenCalledWith([
      expect.objectContaining({ number: 1, answerText: q1.answerText }),
      expect.objectContaining({
        number: 2,
        answerText: "A quiet walk helped.",
      }),
    ]);
    expect(JournalRepository.addQuestionIfMissing).toHaveBeenCalledWith(
      JOURNAL_ID,
      3,
      "What helped you feel calm today?",
    );
    expect(result.currentQuestion?.number).toBe(3);
    expect(result.progress.answeredCount).toBe(2);
  });

  it("returns the stored Q3 on an identical Q2 retry without calling AI", async () => {
    q1 = createQuestion(1, "It was a calm day.");
    q2 = createQuestion(2, "A quiet walk helped.");
    q3 = createQuestion(3);

    const result = await submitJournalAnswer(USER_ID, JOURNAL_ID, {
      questionNumber: 2,
      answerText: "A quiet walk helped.",
    });

    expect(result.currentQuestion?.number).toBe(3);
    expect(JournalAiService.generateFollowUpQuestion).not.toHaveBeenCalled();
  });

  it("retries Q3 generation when Q2 was saved but Q3 is missing", async () => {
    q1 = createQuestion(1, "It was a calm day.");
    q2 = createQuestion(2, "A quiet walk helped.");

    const result = await submitJournalAnswer(USER_ID, JOURNAL_ID, {
      questionNumber: 2,
      answerText: "A quiet walk helped.",
    });

    expect(JournalAiService.generateFollowUpQuestion).toHaveBeenCalledOnce();
    expect(result.currentQuestion?.number).toBe(3);
  });

  it("keeps Q2 saved when Q3 generation fails so the request can be retried", async () => {
    q1 = createQuestion(1, "It was a calm day.");
    vi.mocked(JournalAiService.generateFollowUpQuestion).mockRejectedValue(
      new Error("AI unavailable"),
    );

    await expect(
      submitJournalAnswer(USER_ID, JOURNAL_ID, {
        questionNumber: 2,
        answerText: "A quiet walk helped.",
      }),
    ).rejects.toThrow("AI unavailable");
    expect(q2.answerText).toBe("A quiet walk helped.");
    expect(JournalRepository.addQuestionIfMissing).not.toHaveBeenCalled();
  });

  it("rejects changing Q2 after it has been answered", async () => {
    q1 = createQuestion(1, "It was a calm day.");
    q2 = createQuestion(2, "Original answer");

    await expect(
      submitJournalAnswer(USER_ID, JOURNAL_ID, {
        questionNumber: 2,
        answerText: "Changed answer",
      }),
    ).rejects.toBeInstanceOf(JournalWorkflowConflictError);
  });

  it("rejects Q3 when Q2 has not been answered", async () => {
    q1 = createQuestion(1, "It was a calm day.");
    q3 = createQuestion(3);

    await expect(
      submitJournalAnswer(USER_ID, JOURNAL_ID, {
        questionNumber: 3,
        answerText: "Too early",
      }),
    ).rejects.toBeInstanceOf(JournalWorkflowConflictError);
    expect(JournalAiService.generateFollowUpQuestion).not.toHaveBeenCalled();
  });

  it("rejects Q3 when Q1 is missing even if Q2 has an answer", async () => {
    q2 = createQuestion(2, "A quiet walk helped.");
    q3 = createQuestion(3);

    await expect(
      submitJournalAnswer(USER_ID, JOURNAL_ID, {
        questionNumber: 3,
        answerText: "Too early",
      }),
    ).rejects.toBeInstanceOf(JournalWorkflowConflictError);
    expect(JournalRepository.saveAnswerIfUnanswered).not.toHaveBeenCalled();
  });

  it("saves Q3, generates Q4 from Q1-Q3, and advances to Q4", async () => {
    q1 = createQuestion(1, "It was a calm day.");
    q2 = createQuestion(2, "A quiet walk helped.");
    q3 = createQuestion(3);

    const result = await submitJournalAnswer(USER_ID, JOURNAL_ID, {
      questionNumber: 3,
      answerText: "It gave me space to think.",
    });

    expect(JournalAiService.generateFollowUpQuestion).toHaveBeenCalledWith([
      expect.objectContaining({ number: 1, answerText: q1.answerText }),
      expect.objectContaining({ number: 2, answerText: q2.answerText }),
      expect.objectContaining({
        number: 3,
        answerText: "It gave me space to think.",
      }),
    ]);
    expect(JournalRepository.addQuestionIfMissing).toHaveBeenCalledWith(
      JOURNAL_ID,
      4,
      "What helped you feel calm today?",
    );
    expect(result.currentQuestion?.number).toBe(4);
    expect(result.progress.answeredCount).toBe(3);
  });

  it("returns the stored Q4 on an identical Q3 retry without calling AI", async () => {
    q1 = createQuestion(1, "It was a calm day.");
    q2 = createQuestion(2, "A quiet walk helped.");
    q3 = createQuestion(3, "It gave me space to think.");
    q4 = createQuestion(4);

    const result = await submitJournalAnswer(USER_ID, JOURNAL_ID, {
      questionNumber: 3,
      answerText: "It gave me space to think.",
    });

    expect(result.currentQuestion?.number).toBe(4);
    expect(JournalAiService.generateFollowUpQuestion).not.toHaveBeenCalled();
  });

  it("keeps Q3 saved when Q4 generation fails so the request can be retried", async () => {
    q1 = createQuestion(1, "It was a calm day.");
    q2 = createQuestion(2, "A quiet walk helped.");
    q3 = createQuestion(3);
    vi.mocked(JournalAiService.generateFollowUpQuestion).mockRejectedValue(
      new Error("AI unavailable"),
    );

    await expect(
      submitJournalAnswer(USER_ID, JOURNAL_ID, {
        questionNumber: 3,
        answerText: "It gave me space to think.",
      }),
    ).rejects.toThrow("AI unavailable");
    expect(q3.answerText).toBe("It gave me space to think.");
    expect(JournalRepository.addQuestionIfMissing).not.toHaveBeenCalled();
  });

  it("rejects Q4 when an earlier question has not been answered", async () => {
    q1 = createQuestion(1, "It was a calm day.");
    q2 = createQuestion(2, "A quiet walk helped.");
    q3 = createQuestion(3);
    q4 = createQuestion(4);

    await expect(
      submitJournalAnswer(USER_ID, JOURNAL_ID, {
        questionNumber: 4,
        answerText: "Too early",
      }),
    ).rejects.toBeInstanceOf(JournalWorkflowConflictError);
    expect(JournalRepository.saveAnswerIfUnanswered).not.toHaveBeenCalled();
  });

  it("saves Q4, stores the fixed closing Q5, and advances to Q5", async () => {
    q1 = createQuestion(1, "It was a calm day.");
    q2 = createQuestion(2, "A quiet walk helped.");
    q3 = createQuestion(3, "It gave me space to think.");
    q4 = createQuestion(4);

    const result = await submitJournalAnswer(USER_ID, JOURNAL_ID, {
      questionNumber: 4,
      answerText: "I want to carry that calm into tomorrow.",
    });

    expect(JournalRepository.addQuestionIfMissing).toHaveBeenCalledWith(
      JOURNAL_ID,
      5,
      FINAL_JOURNAL_QUESTION,
    );
    expect(JournalAiService.generateFollowUpQuestion).not.toHaveBeenCalled();
    expect(result.currentQuestion).toEqual(
      expect.objectContaining({
        number: 5,
        questionText: FINAL_JOURNAL_QUESTION,
      }),
    );
    expect(result.progress.answeredCount).toBe(4);
  });

  it("returns the stored Q5 on an identical Q4 retry", async () => {
    q1 = createQuestion(1, "It was a calm day.");
    q2 = createQuestion(2, "A quiet walk helped.");
    q3 = createQuestion(3, "It gave me space to think.");
    q4 = createQuestion(4, "I want to carry that calm into tomorrow.");
    q5 = { ...createQuestion(5), questionText: FINAL_JOURNAL_QUESTION };

    const result = await submitJournalAnswer(USER_ID, JOURNAL_ID, {
      questionNumber: 4,
      answerText: "I want to carry that calm into tomorrow.",
    });

    expect(result.currentQuestion?.number).toBe(5);
    expect(JournalRepository.addQuestionIfMissing).not.toHaveBeenCalled();
    expect(JournalAiService.generateFollowUpQuestion).not.toHaveBeenCalled();
  });

  it("restores a missing Q5 when the saved Q4 answer is retried", async () => {
    q1 = createQuestion(1, "It was a calm day.");
    q2 = createQuestion(2, "A quiet walk helped.");
    q3 = createQuestion(3, "It gave me space to think.");
    q4 = createQuestion(4, "I want to carry that calm into tomorrow.");

    const result = await submitJournalAnswer(USER_ID, JOURNAL_ID, {
      questionNumber: 4,
      answerText: "I want to carry that calm into tomorrow.",
    });

    expect(JournalRepository.addQuestionIfMissing).toHaveBeenCalledWith(
      JOURNAL_ID,
      5,
      FINAL_JOURNAL_QUESTION,
    );
    expect(result.currentQuestion?.number).toBe(5);
  });

  it("rejects Q5 until summary generation is implemented", async () => {
    await expect(
      submitJournalAnswer(USER_ID, JOURNAL_ID, {
        questionNumber: 5,
        answerText: "Nothing else today.",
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
