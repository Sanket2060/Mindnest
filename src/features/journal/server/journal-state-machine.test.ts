import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Journal, JournalAnswer } from "@/db/schema";
import { FINAL_JOURNAL_QUESTION } from "@/features/journal/constants";
import { JournalAiService } from "./journal-ai-service";
import { completeJournal } from "./journal-completion-service";
import { JournalRepository } from "./journal-repository";
import { getJournalWorkflowSnapshot } from "./journal-service";
import {
  JournalWorkflowConflictError,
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
    completeJournal: vi.fn(),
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

function createQuestion(
  questionNumber: number,
  questionText: string,
  answerText: string | null = null,
): JournalAnswer {
  return {
    id: `00000000-0000-0000-0000-00000000000${questionNumber}`,
    journalId: JOURNAL_ID,
    questionNumber,
    questionText,
    answerText,
    createdAt: new Date("2026-11-25T00:00:00Z"),
    updatedAt: new Date("2026-11-25T00:00:00Z"),
  };
}

describe("journal state machine", () => {
  let journal: Journal;
  let questions: JournalAnswer[];

  beforeEach(() => {
    journal = {
      id: JOURNAL_ID,
      userId: USER_ID,
      journalDate: "2026-11-25",
      summary: null,
      moodRating: null,
      status: "in_progress",
      createdAt: new Date("2026-11-25T00:00:00Z"),
      updatedAt: new Date("2026-11-25T00:00:00Z"),
      completedAt: null,
    accountSaveRequestedAt: null,
    };
    questions = [
      createQuestion(1, "How was your day?"),
      createQuestion(2, "What stood out today?"),
    ];

    vi.mocked(JournalRepository.findByIdForUser).mockImplementation(
      async () => journal,
    );
    vi.mocked(JournalRepository.getAnswer).mockImplementation(
      async (_journalId, questionNumber) =>
        questions.find(
          (question) => question.questionNumber === questionNumber,
        ) ?? null,
    );
    vi.mocked(JournalRepository.getAnswers).mockImplementation(async () =>
      [...questions].sort(
        (left, right) => left.questionNumber - right.questionNumber,
      ),
    );
    vi.mocked(JournalRepository.saveAnswerIfUnanswered).mockImplementation(
      async (_journalId, questionNumber, answerText) => {
        const index = questions.findIndex(
          (question) => question.questionNumber === questionNumber,
        );
        const question = questions[index];

        if (!question || question.answerText !== null) return null;

        const saved = { ...question, answerText, updatedAt: new Date() };
        questions[index] = saved;
        return saved;
      },
    );
    vi.mocked(JournalRepository.addQuestionIfMissing).mockImplementation(
      async (_journalId, questionNumber, questionText) => {
        const existing = questions.find(
          (question) => question.questionNumber === questionNumber,
        );
        if (existing) return existing;

        const question = createQuestion(questionNumber, questionText);
        questions.push(question);
        return question;
      },
    );
    vi.mocked(JournalRepository.saveReviewIfMissing).mockImplementation(
      async (_journalId, summary, moodRating) => {
        if (journal.summary !== null && journal.moodRating !== null)
          return null;
        journal = { ...journal, summary, moodRating, updatedAt: new Date() };
        return journal;
      },
    );
    vi.mocked(JournalRepository.completeJournal).mockImplementation(
      async (_journalId, _userId, summary, moodRating, completedAt) => {
        if (journal.status === "completed") return null;
        journal = {
          ...journal,
          summary,
          moodRating,
          status: "completed",
          completedAt,
          updatedAt: completedAt,
        };
        return journal;
      },
    );

    vi.mocked(JournalAiService.generateFollowUpQuestion)
      .mockResolvedValueOnce("What helped shape that moment?")
      .mockResolvedValueOnce("What would you like to remember from it?");
    vi.mocked(JournalAiService.generateJournalReview).mockResolvedValue({
      summary: "AI-generated journal draft.",
      moodRating: 4,
    });
  });

  it("persists and resumes every stage through final completion", async () => {
    const q1Input = { questionNumber: 1 as const, answerText: "A calm day." };
    const q2Input = {
      questionNumber: 2 as const,
      answerText: "A walk stood out.",
    };
    const q3Input = {
      questionNumber: 3 as const,
      answerText: "The quiet helped me think.",
    };
    const q4Input = {
      questionNumber: 4 as const,
      answerText: "I want to remember the calm.",
    };
    const q5Input = {
      questionNumber: 5 as const,
      answerText: "Nothing else today.",
    };

    expect(
      (await submitJournalAnswer(USER_ID, JOURNAL_ID, q1Input)).currentQuestion
        ?.number,
    ).toBe(2);
    await submitJournalAnswer(USER_ID, JOURNAL_ID, q1Input);

    expect(
      (await submitJournalAnswer(USER_ID, JOURNAL_ID, q2Input)).currentQuestion
        ?.number,
    ).toBe(3);
    await submitJournalAnswer(USER_ID, JOURNAL_ID, q2Input);
    expect(JournalAiService.generateFollowUpQuestion).toHaveBeenCalledTimes(1);

    const refreshedAtQ3 = await getJournalWorkflowSnapshot(USER_ID, JOURNAL_ID);
    expect(refreshedAtQ3.questions).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ number: 1, answerText: q1Input.answerText }),
        expect.objectContaining({ number: 2, answerText: q2Input.answerText }),
        expect.objectContaining({ number: 3, answerText: null }),
      ]),
    );

    expect(
      (await submitJournalAnswer(USER_ID, JOURNAL_ID, q3Input)).currentQuestion
        ?.number,
    ).toBe(4);
    await submitJournalAnswer(USER_ID, JOURNAL_ID, q3Input);
    expect(JournalAiService.generateFollowUpQuestion).toHaveBeenCalledTimes(2);

    expect(
      (await submitJournalAnswer(USER_ID, JOURNAL_ID, q4Input)).currentQuestion,
    ).toEqual(
      expect.objectContaining({
        number: 5,
        questionText: FINAL_JOURNAL_QUESTION,
      }),
    );
    await submitJournalAnswer(USER_ID, JOURNAL_ID, q4Input);
    expect(JournalAiService.generateFollowUpQuestion).toHaveBeenCalledTimes(2);

    const review = await submitJournalAnswer(USER_ID, JOURNAL_ID, q5Input);
    expect(review.stage).toBe("review");
    await submitJournalAnswer(USER_ID, JOURNAL_ID, q5Input);
    expect(JournalAiService.generateJournalReview).toHaveBeenCalledTimes(1);

    const refreshedReview = await getJournalWorkflowSnapshot(
      USER_ID,
      JOURNAL_ID,
    );
    expect(refreshedReview).toEqual(
      expect.objectContaining({
        stage: "review",
        progress: { answeredCount: 5, totalQuestions: 5 },
        journal: expect.objectContaining({
          summary: "AI-generated journal draft.",
          moodRating: 4,
        }),
      }),
    );

    const completed = await completeJournal(USER_ID, JOURNAL_ID, {
      summary: "My edited final journal.",
      moodRating: 5,
    });
    expect(completed).toEqual(
      expect.objectContaining({
        stage: "completed",
        journal: expect.objectContaining({
          status: "completed",
          summary: "My edited final journal.",
          moodRating: 5,
        }),
      }),
    );

    expect(JournalAiService.generateFollowUpQuestion).toHaveBeenCalledTimes(2);
    expect(JournalAiService.generateJournalReview).toHaveBeenCalledTimes(1);
  });

  it("rejects skipped questions and locks earlier answers", async () => {
    await expect(
      submitJournalAnswer(USER_ID, JOURNAL_ID, {
        questionNumber: 2,
        answerText: "Skipping Q1",
      }),
    ).rejects.toBeInstanceOf(JournalWorkflowConflictError);

    await submitJournalAnswer(USER_ID, JOURNAL_ID, {
      questionNumber: 1,
      answerText: "Original Q1 answer",
    });
    await submitJournalAnswer(USER_ID, JOURNAL_ID, {
      questionNumber: 2,
      answerText: "Original Q2 answer",
    });

    await expect(
      submitJournalAnswer(USER_ID, JOURNAL_ID, {
        questionNumber: 1,
        answerText: "Changed Q1 answer",
      }),
    ).rejects.toBeInstanceOf(JournalWorkflowConflictError);
    expect(questions[0].answerText).toBe("Original Q1 answer");

    questions.push(createQuestion(4, "Premature Q4"));
    await expect(
      submitJournalAnswer(USER_ID, JOURNAL_ID, {
        questionNumber: 4,
        answerText: "Skipping Q3",
      }),
    ).rejects.toBeInstanceOf(JournalWorkflowConflictError);
  });
});
