// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import JournalPage from "@/app/journal/page";
import type {
  JournalWorkflowQuestion,
  JournalWorkflowSnapshot,
  JournalWorkflowStartResult,
} from "@/features/journal/types";
import type {
  CompleteJournalInput,
  SubmitJournalAnswerInput,
} from "@/features/journal/validation";
import { JournalService } from "@/services/journal";

const authMocks = vi.hoisted(() => ({ ensureJournalSession: vi.fn() }));

vi.mock("@/features/auth/client/ensure-journal-session", () => ({
  ensureJournalSession: authMocks.ensureJournalSession,
}));

vi.mock("@/features/auth/client/auth-client", () => ({
  authClient: {
    useSession: () => ({
      data: { user: { id: "registered-user" } },
      isPending: false,
    }),
    signOut: vi.fn(),
  },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

const JOURNAL_ID = "11111111-1111-1111-1111-111111111111";
const QUESTION_TEXTS = [
  "What felt meaningful today?",
  "What gave you energy today?",
  "What felt difficult today?",
  "What are you grateful for?",
  "What would you like to carry into tomorrow?",
] as const;
const ANSWERS = [
  "A thoughtful conversation.",
  "A walk outside.",
  "Staying focused was difficult.",
  "I am grateful for my family.",
  "I want to carry more patience into tomorrow.",
] as const;

function question(
  index: number,
  answers: readonly string[],
): JournalWorkflowQuestion {
  return {
    number: (index + 1) as JournalWorkflowQuestion["number"],
    questionText: QUESTION_TEXTS[index],
    answerText: answers[index] ?? null,
  };
}

function answeringSnapshot(
  questionIndex: number,
  answers: readonly string[],
): JournalWorkflowSnapshot {
  return {
    stage: "answering",
    journal: {
      id: JOURNAL_ID,
      journalDate: "2026-12-02",
      status: "in_progress",
      summary: null,
      moodRating: null,
    },
    questions: answers.map((_, index) => question(index, answers)),
    currentQuestion: question(questionIndex, answers),
    progress: { answeredCount: answers.length, totalQuestions: 5 },
  };
}

function reviewSnapshot(answers: readonly string[]): JournalWorkflowSnapshot {
  return {
    stage: "review",
    journal: {
      id: JOURNAL_ID,
      journalDate: "2026-12-02",
      status: "in_progress",
      summary: "Generated summary.",
      moodRating: 4,
    },
    questions: answers.map((_, index) => question(index, answers)),
    currentQuestion: null,
    progress: { answeredCount: 5, totalQuestions: 5 },
  };
}

describe("complete journal workflow", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    window.history.replaceState(null, "", "/journal");
    authMocks.ensureJournalSession.mockReset();
    authMocks.ensureJournalSession.mockResolvedValue({
      userId: "registered-user",
      kind: "registered",
      created: false,
    });
    delete window.SpeechRecognition;
    delete window.webkitSpeechRecognition;
    vi.spyOn(JournalService, "startOrResume").mockResolvedValue({
      ...answeringSnapshot(0, []),
      resumed: false,
    } satisfies JournalWorkflowStartResult);
    vi.spyOn(JournalService, "submitAnswer").mockImplementation(
      async (_journalId: string, input: SubmitJournalAnswerInput) => {
        const answered = ANSWERS.slice(0, input.questionNumber);
        return input.questionNumber === 5
          ? reviewSnapshot(answered)
          : answeringSnapshot(input.questionNumber, answered);
      },
    );
    vi.spyOn(JournalService, "complete").mockImplementation(
      async (_journalId: string, input: CompleteJournalInput) => ({
        ...reviewSnapshot(ANSWERS),
        stage: "completed",
        journal: {
          id: JOURNAL_ID,
          journalDate: "2026-12-02",
          status: "completed",
          summary: input.summary,
          moodRating: input.moodRating,
        },
      }),
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("moves from welcome through five answers, review edits, and completion", async () => {
    const user = userEvent.setup();
    const queryClient = new QueryClient({
      defaultOptions: { mutations: { retry: false } },
    });
    render(
      <QueryClientProvider client={queryClient}>
        <JournalPage />
      </QueryClientProvider>,
    );

    await user.click(screen.getByRole("button", { name: "Start journaling" }));

    for (let index = 0; index < QUESTION_TEXTS.length; index += 1) {
      await screen.findByRole("heading", { name: QUESTION_TEXTS[index] });
      const reflection = screen.getByLabelText("Your reflection");
      await user.type(reflection, ANSWERS[index]);
      await user.click(screen.getByRole("button", { name: "Continue" }));
    }

    await screen.findByRole("heading", {
      name: "Take a final look at your day",
    });
    const summary = screen.getByLabelText("Your day in a few words");
    await user.clear(summary);
    await user.type(summary, "I stayed present and ended the day grateful.");
    await user.click(screen.getByRole("radio", { name: "Great" }));
    await user.click(screen.getByRole("button", { name: "Save journal" }));

    await screen.findByRole("heading", {
      name: "Journal for December 2, 2026",
    });
    expect(
      screen.getByText("I stayed present and ended the day grateful."),
    ).toBeInTheDocument();
    expect(screen.getByText("Great")).toBeInTheDocument();
    expect(JournalService.submitAnswer).toHaveBeenCalledTimes(5);
    expect(JournalService.complete).toHaveBeenCalledWith(JOURNAL_ID, {
      summary: "I stayed present and ended the day grateful.",
      moodRating: 5,
    });
  }, 10_000);
});
