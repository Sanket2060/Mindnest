// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import JournalPage from "@/app/journal/page";
import { useJournalSession } from "@/features/journal/hooks/use-journal-session";
import type {
  JournalWorkflowSnapshot,
  JournalWorkflowStartResult,
} from "@/features/journal/types";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("@/features/journal/hooks/use-journal-session", () => ({
  useJournalSession: vi.fn(),
}));

const answeringSnapshot: JournalWorkflowSnapshot = {
  stage: "answering",
  journal: {
    id: "11111111-1111-1111-1111-111111111111",
    journalDate: "2026-12-01",
    status: "in_progress",
    summary: null,
    moodRating: null,
  },
  questions: [],
  currentQuestion: {
    number: 2,
    questionText: "What gave you energy today?",
    answerText: null,
  },
  progress: { answeredCount: 1, totalQuestions: 5 },
};

const startSnapshot: JournalWorkflowStartResult = {
  ...answeringSnapshot,
  resumed: false,
};

const start = vi.fn(() => Promise.resolve(startSnapshot));
const retryStart = vi.fn(() => Promise.resolve(startSnapshot));
const submitAnswer = vi.fn(() => Promise.resolve(answeringSnapshot));
const retryAnswer = vi.fn(() => Promise.resolve(answeringSnapshot));

function mockSession(
  overrides: Partial<ReturnType<typeof useJournalSession>> = {},
) {
  vi.mocked(useJournalSession).mockReturnValue({
    snapshot: null,
    start,
    retryStart,
    isStarting: false,
    error: null,
    errorMessage: null,
    submitAnswer,
    retryAnswer,
    isSubmittingAnswer: false,
    answerError: null,
    answerErrorMessage: null,
    ...overrides,
  });
}

describe("JournalPage start and resume states", () => {
  beforeEach(() => {
    start.mockClear();
    retryStart.mockClear();
    submitAnswer.mockClear();
    retryAnswer.mockClear();
    mockSession();
  });

  it("shows the welcome screen before a journal is started", () => {
    render(<JournalPage />);

    expect(
      screen.getByRole("button", { name: "Start journaling" }),
    ).toBeEnabled();
  });

  it("shows the branded loading state while the journal is prepared", () => {
    mockSession({ isStarting: true });
    render(<JournalPage />);

    expect(
      screen.getByRole("status", { name: "Preparing your journal" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Opening your journal" }),
    ).toBeInTheDocument();
  });

  it("allows a failed start to be retried", async () => {
    const user = userEvent.setup();
    mockSession({ errorMessage: "We couldn't prepare your journal." });
    render(<JournalPage />);

    expect(
      screen.getByRole("heading", { name: "We hit a small pause" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(retryStart).toHaveBeenCalledOnce();
  });

  it("renders the question supplied by the server snapshot", () => {
    mockSession({ snapshot: answeringSnapshot });
    render(<JournalPage />);

    expect(
      screen.getByRole("heading", { name: "What gave you energy today?" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Question 2 of about 5")).toBeInTheDocument();
  });

  it("submits the typed reflection", async () => {
    const user = userEvent.setup();
    mockSession({ snapshot: answeringSnapshot });
    render(<JournalPage />);

    await user.type(
      screen.getByLabelText("Your reflection"),
      "A walk outside gave me energy.",
    );
    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(submitAnswer).toHaveBeenCalledWith("A walk outside gave me energy.");
  });

  it("keeps the transcript visible while an answer is processing", async () => {
    const user = userEvent.setup();
    mockSession({ snapshot: answeringSnapshot });
    const view = render(<JournalPage />);

    const reflection = screen.getByLabelText("Your reflection");
    await user.type(reflection, "A walk outside gave me energy.");
    mockSession({ snapshot: answeringSnapshot, isSubmittingAnswer: true });
    view.rerender(<JournalPage />);

    expect(screen.getByRole("status")).toHaveTextContent(
      "Holding onto your reflection",
    );
    expect(reflection).toHaveValue("A walk outside gave me energy.");
    expect(reflection).toBeDisabled();
    expect(screen.getByRole("button", { name: "Saving…" })).toBeDisabled();
  });

  it("retries the exact failed answer through the session controller", async () => {
    const user = userEvent.setup();
    mockSession({
      snapshot: answeringSnapshot,
      answerErrorMessage: "Your words are still here—please try again.",
    });
    render(<JournalPage />);

    await user.click(screen.getByRole("button", { name: "Retry same answer" }));

    expect(retryAnswer).toHaveBeenCalledOnce();
  });

  it("recognizes a resumed review snapshot", () => {
    mockSession({ snapshot: { ...answeringSnapshot, stage: "review" } });
    render(<JournalPage />);

    expect(
      screen.getByRole("heading", { name: "Your journal is ready to review" }),
    ).toBeInTheDocument();
  });

  it("recognizes a resumed completed snapshot", () => {
    mockSession({ snapshot: { ...answeringSnapshot, stage: "completed" } });
    render(<JournalPage />);

    expect(
      screen.getByRole("heading", { name: "Today's journal is saved" }),
    ).toBeInTheDocument();
  });
});
