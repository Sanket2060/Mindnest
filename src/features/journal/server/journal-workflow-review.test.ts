import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Journal, JournalAnswer } from "@/db/schema";
import { JournalAiService } from "./journal-ai-service";
import { JournalRepository } from "./journal-repository";
import {
  JournalWorkflowConflictError,
  reviseJournalAnswer,
  submitJournalAnswer,
} from "./journal-workflow-service";

vi.mock("./journal-repository", () => ({
  JournalRepository: {
    findByIdForUser: vi.fn(),
    getAnswer: vi.fn(),
    getAnswers: vi.fn(),
    saveAnswerIfUnanswered: vi.fn(),
    addQuestionIfMissing: vi.fn(),
    saveReviewIfMissing: vi.fn(),
    reviseAnswer: vi.fn(),
    replaceReview: vi.fn(),
  },
}));

vi.mock("./journal-ai-service", () => ({
  JournalAiService: {
    generateFollowUpQuestion: vi.fn(),
    generateJournalReview: vi.fn(),
  },
}));

vi.mock("./daily-question-service", () => ({
  getCurrentUtcDate: vi.fn(),
  selectDailyJournalQuestions: vi.fn(),
}));

const USER_ID = "00000000-0000-0000-0000-000000000000";
const JOURNAL_ID = "11111111-1111-1111-1111-111111111111";

function createQuestion(number: number, answerText: string | null) {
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

describe("Q5 journal review workflow", () => {
  let journal: Journal;
  let questions: JournalAnswer[];

  beforeEach(() => {
    journal = {
      id: JOURNAL_ID,
      userId: USER_ID,
      journalDate: "2026-11-22",
      summary: null,
      moodRating: null,
      status: "in_progress",
      createdAt: new Date("2026-11-22T00:00:00Z"),
      updatedAt: new Date("2026-11-22T00:00:00Z"),
      completedAt: null,
      accountSaveRequestedAt: null,
    };
    questions = [
      createQuestion(1, "Answer 1"),
      createQuestion(2, "Answer 2"),
      createQuestion(3, "Answer 3"),
      createQuestion(4, "Answer 4"),
      createQuestion(5, null),
    ];

    vi.mocked(JournalRepository.findByIdForUser).mockImplementation(
      async () => journal,
    );
    vi.mocked(JournalRepository.getAnswer).mockImplementation(
      async (_journalId, number) =>
        questions.find((question) => question.questionNumber === number) ??
        null,
    );
    vi.mocked(JournalRepository.getAnswers).mockImplementation(
      async () => questions,
    );
    vi.mocked(JournalRepository.saveAnswerIfUnanswered).mockImplementation(
      async (_journalId, number, answerText) => {
        const index = questions.findIndex(
          (question) => question.questionNumber === number,
        );
        const question = questions[index];

        if (!question || question.answerText !== null) return null;

        const saved = { ...question, answerText };
        questions[index] = saved;
        return saved;
      },
    );
    vi.mocked(JournalAiService.generateJournalReview).mockResolvedValue({
      summary: "Today I worked through several meaningful moments.",
      moodRating: 4,
    });
    vi.mocked(JournalRepository.saveReviewIfMissing).mockImplementation(
      async (_journalId, summary, moodRating) => {
        journal = { ...journal, summary, moodRating };
        return journal;
      },
    );
  });

  it("saves Q5 and returns the persisted review draft", async () => {
    const result = await submitJournalAnswer(USER_ID, JOURNAL_ID, {
      questionNumber: 5,
      answerText: "Nothing else today.",
    });

    expect(JournalAiService.generateJournalReview).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({
          number: 5,
          answerText: "Nothing else today.",
        }),
      ]),
    );
    expect(JournalRepository.saveReviewIfMissing).toHaveBeenCalledWith(
      JOURNAL_ID,
      "Today I worked through several meaningful moments.",
      4,
    );
    expect(result.stage).toBe("review");
    expect(result.currentQuestion).toBeNull();
    expect(result.progress.answeredCount).toBe(5);
  });

  it("reuses an existing review without another AI call", async () => {
    questions[4] = createQuestion(5, "Nothing else today.");
    journal = { ...journal, summary: "Existing review", moodRating: 3 };

    const result = await submitJournalAnswer(USER_ID, JOURNAL_ID, {
      questionNumber: 5,
      answerText: "Nothing else today.",
    });

    expect(result.stage).toBe("review");
    expect(JournalAiService.generateJournalReview).not.toHaveBeenCalled();
  });

  it("keeps Q5 saved when AI generation fails", async () => {
    vi.mocked(JournalAiService.generateJournalReview).mockRejectedValue(
      new Error("AI unavailable"),
    );

    await expect(
      submitJournalAnswer(USER_ID, JOURNAL_ID, {
        questionNumber: 5,
        answerText: "Nothing else today.",
      }),
    ).rejects.toThrow("AI unavailable");
    expect(questions[4].answerText).toBe("Nothing else today.");
  });

  it("rejects Q5 when an earlier answer is missing", async () => {
    questions[3] = createQuestion(4, null);

    await expect(
      submitJournalAnswer(USER_ID, JOURNAL_ID, {
        questionNumber: 5,
        answerText: "Nothing else today.",
      }),
    ).rejects.toBeInstanceOf(JournalWorkflowConflictError);
    expect(JournalRepository.saveAnswerIfUnanswered).not.toHaveBeenCalled();
  });

  it("revises an answer in review and refreshes the generated summary", async () => {
    questions[4] = createQuestion(5, "Answer 5");
    journal = { ...journal, summary: "Old summary", moodRating: 3 };
    vi.mocked(JournalRepository.reviseAnswer).mockImplementation(
      async (_journalId, number, answerText) => {
        const index = questions.findIndex(
          (question) => question.questionNumber === number,
        );
        questions[index] = { ...questions[index], answerText };
        return questions[index];
      },
    );
    vi.mocked(JournalRepository.replaceReview).mockImplementation(
      async (_journalId, _userId, summary, moodRating) => {
        journal = { ...journal, summary, moodRating };
        return journal;
      },
    );

    const result = await reviseJournalAnswer(USER_ID, JOURNAL_ID, {
      questionNumber: 2,
      answerText: "A revised answer",
    });

    expect(JournalAiService.generateJournalReview).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ number: 2, answerText: "A revised answer" }),
      ]),
    );
    expect(result.questions[1].answerText).toBe("A revised answer");
    expect(result.journal.summary).toBe(
      "Today I worked through several meaningful moments.",
    );
  });

  it("does not revise a completed journal", async () => {
    journal = { ...journal, status: "completed", summary: "Saved" };
    await expect(
      reviseJournalAnswer(USER_ID, JOURNAL_ID, {
        questionNumber: 1,
        answerText: "Changed",
      }),
    ).rejects.toBeInstanceOf(JournalWorkflowConflictError);
    expect(JournalRepository.reviseAnswer).not.toHaveBeenCalled();
  });
});
