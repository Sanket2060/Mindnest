// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  JOURNAL_SESSION_DATE_KEY,
  useJournalSession,
} from "@/features/journal/hooks/use-journal-session";
import type { JournalWorkflowStartResult } from "@/features/journal/types";
import { JournalApiError, JournalService } from "@/services/journal";

vi.mock("@/services/journal", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/services/journal")>();
  return {
    ...original,
    JournalService: {
      ...original.JournalService,
      startOrResume: vi.fn(),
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
    vi.mocked(JournalService.startOrResume).mockReset();
    vi.mocked(JournalService.startOrResume).mockResolvedValue(snapshot);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("does not create or resume a journal without today's marker", () => {
    renderHook(() => useJournalSession(), { wrapper: createWrapper() });

    expect(JournalService.startOrResume).not.toHaveBeenCalled();
  });

  it("starts a journal and stores today's UTC marker", async () => {
    const { result } = renderHook(() => useJournalSession(), {
      wrapper: createWrapper(),
    });

    await act(() => result.current.start());

    expect(result.current.snapshot).toEqual(snapshot);
    expect(window.localStorage.getItem(JOURNAL_SESSION_DATE_KEY)).toBe(
      "2026-12-01",
    );
  });

  it("automatically resumes when today's marker exists", async () => {
    window.localStorage.setItem(JOURNAL_SESSION_DATE_KEY, "2026-12-01");

    const { result } = renderHook(() => useJournalSession(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.snapshot).toEqual(snapshot));
    expect(JournalService.startOrResume).toHaveBeenCalledOnce();
  });

  it("ignores and removes an expired marker", () => {
    window.localStorage.setItem(JOURNAL_SESSION_DATE_KEY, "2026-11-30");

    renderHook(() => useJournalSession(), { wrapper: createWrapper() });

    expect(JournalService.startOrResume).not.toHaveBeenCalled();
    expect(window.localStorage.getItem(JOURNAL_SESSION_DATE_KEY)).toBeNull();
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
});
