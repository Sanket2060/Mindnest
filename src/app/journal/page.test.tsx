// @vitest-environment jsdom

import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import JournalPage from "@/app/journal/page";
import { useJournalSession } from "@/features/journal/hooks/use-journal-session";
import type {
  JournalWorkflowSnapshot,
  JournalWorkflowStartResult,
} from "@/features/journal/types";

const authMocks = vi.hoisted(() => ({
  useSession: vi.fn(),
  signInSocial: vi.fn(),
  signOut: vi.fn(),
}));
const historyMocks = vi.hoisted(() => ({ useJournalHistory: vi.fn() }));

vi.mock("@/features/auth/client/auth-client", () => ({
  authClient: {
    useSession: authMocks.useSession,
    signIn: { social: authMocks.signInSocial },
    signOut: authMocks.signOut,
  },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("@/features/journal/hooks/use-journal-session", () => ({
  useJournalSession: vi.fn(),
}));

vi.mock("@/features/journal/hooks/use-journal-history", () => ({
  useJournalHistory: historyMocks.useJournalHistory,
}));

vi.mock("@/features/journal/speech-recognition/journal-provider", async () => {
  const webSpeech = await vi.importActual<
    typeof import("@/features/journal/speech-recognition/providers/web-speech-provider")
  >("@/features/journal/speech-recognition/providers/web-speech-provider");
  return { createJournalSpeechProvider: webSpeech.createWebSpeechProvider };
});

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
const reviseAnswer = vi.fn(() => Promise.resolve(answeringSnapshot));
const completeJournal = vi.fn(() =>
  Promise.resolve({ ...answeringSnapshot, stage: "completed" as const }),
);
const retryCompletion = vi.fn(() =>
  Promise.resolve({ ...answeringSnapshot, stage: "completed" as const }),
);
const prepareAccountSave = vi.fn(() =>
  Promise.resolve({
    journalId: answeringSnapshot.journal.id,
    prepared: true as const,
  }),
);
const retryAccountSave = vi.fn(() =>
  Promise.resolve({
    journalId: answeringSnapshot.journal.id,
    prepared: true as const,
  }),
);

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
    reviseAnswer,
    isRevisingAnswer: false,
    revisionErrorMessage: null,
    completeJournal,
    retryCompletion,
    isCompleting: false,
    completionError: null,
    completionErrorMessage: null,
    prepareAccountSave,
    retryAccountSave,
    isPreparingAccountSave: false,
    accountSaveError: null,
    accountSaveErrorMessage: null,
    ...overrides,
  });
}

describe("JournalPage start and resume states", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    window.history.replaceState(null, "", "/journal");
    authMocks.useSession.mockReturnValue({
      data: { user: { id: "registered-user" } },
      isPending: false,
    });
    historyMocks.useJournalHistory.mockReturnValue({
      history: [],
      isLoadingHistory: false,
      historyError: null,
      retryHistory: vi.fn(),
      refreshHistory: vi.fn(),
      selectedJournalId: null,
      selectedJournal: null,
      isLoadingSelectedJournal: false,
      selectedJournalError: null,
      retrySelectedJournal: vi.fn(),
      selectJournal: vi.fn(),
      clearSelection: vi.fn(),
    });
    delete window.SpeechRecognition;
    delete window.webkitSpeechRecognition;
    start.mockClear();
    retryStart.mockClear();
    submitAnswer.mockClear();
    retryAnswer.mockClear();
    completeJournal.mockClear();
    retryCompletion.mockClear();
    prepareAccountSave.mockClear();
    retryAccountSave.mockClear();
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
    expect(screen.getByText("Question 2 of 5")).toBeInTheDocument();
    expect(
      screen.getByRole("progressbar", { name: "Journal progress" }),
    ).toHaveAttribute("aria-valuenow", "1");
    expect(
      screen.getByRole("status", { name: "Microphone status" }),
    ).toHaveTextContent("Voice input unavailable");
  });

  it("opens each new question at the top of the editor", () => {
    mockSession({ snapshot: answeringSnapshot });
    const view = render(<JournalPage />);
    const firstEditor = document.querySelector("#journal-question-form");
    const scrollArea = firstEditor?.firstElementChild as HTMLElement;
    scrollArea.scrollTop = 120;

    mockSession({
      snapshot: {
        ...answeringSnapshot,
        currentQuestion: {
          number: 3,
          questionText: "What would you like to try tomorrow?",
          answerText: null,
        },
        progress: { answeredCount: 2, totalQuestions: 5 },
      },
    });
    view.rerender(<JournalPage />);

    const nextEditor = document.querySelector("#journal-question-form");
    expect(nextEditor).not.toBe(firstEditor);
    expect((nextEditor?.firstElementChild as HTMLElement).scrollTop).toBe(0);
    expect(
      screen.getByRole("button", { name: "Start recording" }),
    ).toBeInTheDocument();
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

  it("continues with Ctrl+Enter even when no question control is focused", async () => {
    const user = userEvent.setup();
    mockSession({ snapshot: answeringSnapshot });
    render(<JournalPage />);

    await user.type(
      screen.getByLabelText("Your reflection"),
      "A keyboard reflection.",
    );
    (document.activeElement as HTMLElement).blur();
    await user.keyboard("{Control>}{Enter}{/Control}");

    expect(submitAnswer).toHaveBeenCalledWith("A keyboard reflection.");
  });

  it("starts and stops the microphone from the keyboard", async () => {
    const user = userEvent.setup();
    const stop = vi.fn();
    class KeyboardSpeechRecognition {
      continuous = false;
      interimResults = false;
      lang = "";
      start = vi.fn();
      stop = stop;
      onresult = null;
      onend = null;
      onerror = null;
    }
    window.SpeechRecognition =
      KeyboardSpeechRecognition as unknown as NonNullable<
        typeof window.SpeechRecognition
      >;
    mockSession({ snapshot: answeringSnapshot });
    render(<JournalPage />);

    const microphone = screen.getByRole("button", { name: "Start recording" });
    microphone.focus();
    await user.keyboard("{Enter}");
    expect(
      screen.getByRole("button", { name: "Stop recording" }),
    ).toHaveFocus();

    await user.keyboard(" ");
    expect(stop).toHaveBeenCalledOnce();
    expect(
      screen.getByRole("button", { name: "Start recording" }),
    ).toBeInTheDocument();

    await user.keyboard("{Enter}");
    await user.keyboard("{Escape}");
    expect(stop).toHaveBeenCalledTimes(2);
  });

  it("toggles the microphone with Space when no control is focused", async () => {
    const user = userEvent.setup();
    const stop = vi.fn();
    class GlobalShortcutSpeechRecognition {
      continuous = false;
      interimResults = false;
      lang = "";
      start = vi.fn();
      stop = stop;
      onresult = null;
      onend = null;
      onerror = null;
    }
    window.SpeechRecognition =
      GlobalShortcutSpeechRecognition as unknown as NonNullable<
        typeof window.SpeechRecognition
      >;
    mockSession({ snapshot: answeringSnapshot });
    render(<JournalPage />);

    await user.keyboard(" ");
    expect(
      screen.getByRole("button", { name: "Stop recording" }),
    ).toBeInTheDocument();

    await user.keyboard(" ");
    expect(stop).toHaveBeenCalledOnce();
    expect(
      screen.getByRole("button", { name: "Start recording" }),
    ).toBeInTheDocument();
  });

  it("writes live speech into the reflection textarea", async () => {
    const user = userEvent.setup();
    type RecognitionResult = {
      isFinal: boolean;
      0: { transcript: string };
    };
    class LiveSpeechRecognition {
      static instances: LiveSpeechRecognition[] = [];

      continuous = false;
      interimResults = false;
      lang = "";
      start = vi.fn();
      stop = vi.fn();
      onresult:
        ((event: { results: ArrayLike<RecognitionResult> }) => void) | null =
        null;
      onend: (() => void) | null = null;
      onerror: ((event: { error?: string }) => void) | null = null;

      constructor() {
        LiveSpeechRecognition.instances.push(this);
      }
    }
    window.SpeechRecognition = LiveSpeechRecognition as unknown as NonNullable<
      typeof window.SpeechRecognition
    >;
    mockSession({ snapshot: answeringSnapshot });
    render(<JournalPage />);

    await user.click(screen.getByRole("button", { name: "Start recording" }));
    const recognitionInstance = LiveSpeechRecognition.instances[0];
    act(() => {
      recognitionInstance?.onresult?.({
        results: [
          {
            isFinal: false,
            0: { transcript: "Speaking into my reflection" },
          },
        ],
      });
    });

    expect(screen.getByLabelText("Your reflection")).toHaveValue(
      "Speaking into my reflection",
    );
  });

  it("keeps the transcript visible while an answer is processing", async () => {
    const user = userEvent.setup();
    mockSession({ snapshot: answeringSnapshot });
    const view = render(<JournalPage />);

    const reflection = screen.getByLabelText("Your reflection");
    await user.type(reflection, "A walk outside gave me energy.");
    mockSession({ snapshot: answeringSnapshot, isSubmittingAnswer: true });
    view.rerender(<JournalPage />);

    expect(
      screen.getByRole("status", { name: "Saving reflection" }),
    ).toHaveTextContent("Holding onto your reflection");
    expect(reflection).toHaveValue("A walk outside gave me energy.");
    expect(reflection).toBeDisabled();
    expect(reflection.closest("form")).toHaveAttribute("aria-busy", "true");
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
      screen.getByRole("heading", { name: "Take a final look at your day" }),
    ).toBeInTheDocument();
  });

  it("prepares a guest journal on the server before offering Google sign-in", async () => {
    const user = userEvent.setup();
    authMocks.useSession.mockReturnValue({
      data: { user: { id: "anonymous-user", isAnonymous: true } },
      isPending: false,
    });
    mockSession({
      snapshot: {
        ...answeringSnapshot,
        stage: "review",
        journal: {
          ...answeringSnapshot.journal,
          summary: "A thoughtful day.",
          moodRating: 4,
        },
      },
    });
    render(<JournalPage />);

    expect(
      screen.getByText(/Sign in with Google to save and revisit/),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Sign in to save" }));

    expect(prepareAccountSave).toHaveBeenCalledWith({
      summary: "A thoughtful day.",
      moodRating: 4,
    });
    expect(
      await screen.findByRole("heading", {
        name: "Sign in to save your journal",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Continue with Google" }),
    ).toBeEnabled();
    expect(completeJournal).not.toHaveBeenCalled();
    expect(window.sessionStorage).toHaveLength(0);
    expect(window.localStorage).toHaveLength(0);
  });

  it("completes the transferred journal from its server-stored review", async () => {
    const reviewSnapshot: JournalWorkflowSnapshot = {
      ...answeringSnapshot,
      stage: "review",
      journal: {
        ...answeringSnapshot.journal,
        summary: "My server-stored edit.",
        moodRating: 5,
      },
    };
    window.history.replaceState(null, "", "/journal?save=pending");
    mockSession({ snapshot: reviewSnapshot });

    render(<JournalPage />);

    await waitFor(() =>
      expect(completeJournal).toHaveBeenCalledWith({
        summary: "My server-stored edit.",
        moodRating: 5,
      }),
    );
    await waitFor(() => expect(window.location.search).toBe(""));
    expect(window.sessionStorage).toHaveLength(0);
    expect(window.localStorage).toHaveLength(0);
  });

  it("resumes the server-owned journal after returning from Google", async () => {
    window.history.replaceState(null, "", "/journal?save=pending");
    mockSession({ snapshot: null });

    render(<JournalPage />);

    await waitFor(() => expect(start).toHaveBeenCalledOnce());
  });

  it("recognizes a resumed completed snapshot", () => {
    mockSession({ snapshot: { ...answeringSnapshot, stage: "completed" } });
    render(<JournalPage />);

    expect(
      screen.getByRole("heading", { name: "Journal for December 1, 2026" }),
    ).toBeInTheDocument();
  });
});
