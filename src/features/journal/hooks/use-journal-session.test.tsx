// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useJournalSession } from "@/features/journal/hooks/use-journal-session";
import type {
  JournalWorkflowSnapshot,
  JournalWorkflowStartResult,
} from "@/features/journal/types";
import { JournalApiError, JournalService } from "@/services/journal";

const authMocks = vi.hoisted(() => ({ ensureJournalSession: vi.fn() }));

vi.mock("@/features/auth/client/ensure-journal-session", () => ({
  ensureJournalSession: authMocks.ensureJournalSession,
}));

vi.mock("@/services/journal", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/services/journal")>();
  return {
    ...original,
    JournalService: {
      ...original.JournalService,
      startOrResume: vi.fn(),
      submitAnswer: vi.fn(),
      complete: vi.fn(),
      prepareAccountSave: vi.fn(),
    },
  };
});

const snapshot: JournalWorkflowStartResult = {
  resumed: false,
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
    number: 1,
    questionText: "How are you feeling today?",
    answerText: null,
  },
  progress: { answeredCount: 0, totalQuestions: 5 },
};

const nextSnapshot: JournalWorkflowSnapshot = {
  stage: "answering",
  journal: snapshot.journal,
  currentQuestion: {
    number: 2 as const,
    questionText: "What gave you energy today?",
    answerText: null,
  },
  questions: [
    {
      number: 1 as const,
      questionText: "How are you feeling today?",
      answerText: "I feel calm.",
    },
  ],
  progress: { answeredCount: 1, totalQuestions: 5 as const },
};

const reviewSnapshot: JournalWorkflowStartResult = {
  ...snapshot,
  resumed: true,
  stage: "review",
  journal: {
    ...snapshot.journal,
    summary: "A generated summary.",
    moodRating: 4,
  },
  currentQuestion: null,
  progress: { answeredCount: 5, totalQuestions: 5 },
};

const completedSnapshot: JournalWorkflowSnapshot = {
  ...reviewSnapshot,
  stage: "completed",
  journal: {
    ...reviewSnapshot.journal,
    status: "completed",
    summary: "My edited summary.",
    moodRating: 5,
  },
};

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });

  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };
}

describe("useJournalSession", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date("2026-12-01T08:00:00.000Z"));
    window.localStorage.clear();
    window.sessionStorage.clear();
    authMocks.ensureJournalSession.mockReset();
    authMocks.ensureJournalSession.mockResolvedValue({
      userId: "registered-user-id",
      kind: "registered",
      created: false,
    });
    vi.mocked(JournalService.startOrResume).mockReset();
    vi.mocked(JournalService.startOrResume).mockResolvedValue(snapshot);
    vi.mocked(JournalService.submitAnswer).mockReset();
    vi.mocked(JournalService.submitAnswer).mockResolvedValue(nextSnapshot);
    vi.mocked(JournalService.complete).mockReset();
    vi.mocked(JournalService.complete).mockResolvedValue(completedSnapshot);
    vi.mocked(JournalService.prepareAccountSave).mockReset();
    vi.mocked(JournalService.prepareAccountSave).mockResolvedValue({
      journalId: reviewSnapshot.journal.id,
      prepared: true,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("does not create or resume a journal until start is requested", () => {
    renderHook(() => useJournalSession(), { wrapper: createWrapper() });

    expect(JournalService.startOrResume).not.toHaveBeenCalled();
  });

  it("starts a journal without writing browser storage", async () => {
    const { result } = renderHook(() => useJournalSession(), {
      wrapper: createWrapper(),
    });

    await act(() => result.current.start());

    expect(result.current.snapshot).toEqual(snapshot);
    expect(window.localStorage).toHaveLength(0);
    expect(window.sessionStorage).toHaveLength(0);
  });

  it("shows a friendly error and allows a retry", async () => {
    vi.mocked(JournalService.startOrResume)
      .mockRejectedValueOnce(
        new JournalApiError("Unavailable", {
          code: "DAILY_QUESTIONS_UNAVAILABLE",
          status: 503,
        }),
      )
      .mockResolvedValueOnce(snapshot);
    const { result } = renderHook(() => useJournalSession(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await expect(result.current.start()).rejects.toBeInstanceOf(
        JournalApiError,
      );
    });
    await waitFor(() =>
      expect(result.current.errorMessage).toContain("aren't ready yet"),
    );

    await act(() => result.current.retryStart());
    expect(result.current.snapshot).toEqual(snapshot);
    expect(result.current.errorMessage).toBeNull();
  });

  it("deduplicates simultaneous start requests", async () => {
    let resolveRequest: (value: JournalWorkflowStartResult) => void = () => {};
    vi.mocked(JournalService.startOrResume).mockReturnValue(
      new Promise((resolve) => {
        resolveRequest = resolve;
      }),
    );
    const { result } = renderHook(() => useJournalSession(), {
      wrapper: createWrapper(),
    });

    let firstRequest!: Promise<JournalWorkflowStartResult>;
    let secondRequest!: Promise<JournalWorkflowStartResult>;
    act(() => {
      firstRequest = result.current.start();
      secondRequest = result.current.start();
    });

    expect(firstRequest).toBe(secondRequest);
    await waitFor(() =>
      expect(JournalService.startOrResume).toHaveBeenCalledOnce(),
    );

    await act(async () => {
      resolveRequest(snapshot);
      await firstRequest;
    });
  });

  it("submits the current answer and advances from the server snapshot", async () => {
    const { result } = renderHook(() => useJournalSession(), {
      wrapper: createWrapper(),
    });
    await act(() => result.current.start());

    await act(() => result.current.submitAnswer("I feel calm."));

    expect(JournalService.submitAnswer).toHaveBeenCalledWith(
      snapshot.journal.id,
      { questionNumber: 1, answerText: "I feel calm." },
    );
    expect(result.current.snapshot).toEqual(nextSnapshot);
  });

  it("preserves the exact failed answer for retry", async () => {
    vi.mocked(JournalService.submitAnswer)
      .mockRejectedValueOnce(
        new JournalApiError("Generation failed", {
          code: "INTERNAL_ERROR",
          status: 500,
        }),
      )
      .mockResolvedValueOnce(nextSnapshot);
    const { result } = renderHook(() => useJournalSession(), {
      wrapper: createWrapper(),
    });
    await act(() => result.current.start());

    await act(async () => {
      await expect(
        result.current.submitAnswer("My exact reflection."),
      ).rejects.toBeInstanceOf(JournalApiError);
    });
    await waitFor(() =>
      expect(result.current.answerErrorMessage).toContain(
        "Your words are still here",
      ),
    );

    await act(() => result.current.retryAnswer());

    expect(JournalService.submitAnswer).toHaveBeenCalledTimes(2);
    expect(JournalService.submitAnswer).toHaveBeenNthCalledWith(
      1,
      snapshot.journal.id,
      { questionNumber: 1, answerText: "My exact reflection." },
    );
    expect(JournalService.submitAnswer).toHaveBeenNthCalledWith(
      2,
      snapshot.journal.id,
      { questionNumber: 1, answerText: "My exact reflection." },
    );
  });

  it("completes a review using the edited summary and mood", async () => {
    vi.mocked(JournalService.startOrResume).mockResolvedValue(reviewSnapshot);
    const { result } = renderHook(() => useJournalSession(), {
      wrapper: createWrapper(),
    });
    await act(() => result.current.start());
    const input = { summary: "My edited summary.", moodRating: 5 as const };

    await act(() => result.current.completeJournal(input));

    expect(JournalService.complete).toHaveBeenCalledWith(
      reviewSnapshot.journal.id,
      input,
    );
    expect(result.current.snapshot).toEqual(completedSnapshot);
  });

  it("prepares the exact edited review for server-side account linking", async () => {
    vi.mocked(JournalService.startOrResume).mockResolvedValue(reviewSnapshot);
    const { result } = renderHook(() => useJournalSession(), {
      wrapper: createWrapper(),
    });
    await act(() => result.current.start());
    const input = { summary: "My edited summary.", moodRating: 5 as const };

    await act(() => result.current.prepareAccountSave(input));

    expect(JournalService.prepareAccountSave).toHaveBeenCalledWith(
      reviewSnapshot.journal.id,
      input,
    );
    expect(window.localStorage).toHaveLength(0);
    expect(window.sessionStorage).toHaveLength(0);
  });

  it("retries completion with the exact failed review", async () => {
    vi.mocked(JournalService.startOrResume).mockResolvedValue(reviewSnapshot);
    vi.mocked(JournalService.complete)
      .mockRejectedValueOnce(
        new JournalApiError("Save failed", {
          code: "INTERNAL_ERROR",
          status: 500,
        }),
      )
      .mockResolvedValueOnce(completedSnapshot);
    const { result } = renderHook(() => useJournalSession(), {
      wrapper: createWrapper(),
    });
    await act(() => result.current.start());
    const input = { summary: "Exact retry summary.", moodRating: 3 as const };

    await act(async () => {
      await expect(
        result.current.completeJournal(input),
      ).rejects.toBeInstanceOf(JournalApiError);
    });
    await waitFor(() =>
      expect(result.current.completionErrorMessage).toContain(
        "edits are still here",
      ),
    );
    await act(() => result.current.retryCompletion());

    expect(JournalService.complete).toHaveBeenCalledTimes(2);
    expect(JournalService.complete).toHaveBeenNthCalledWith(
      1,
      reviewSnapshot.journal.id,
      input,
    );
    expect(JournalService.complete).toHaveBeenNthCalledWith(
      2,
      reviewSnapshot.journal.id,
      input,
    );
  });
});
