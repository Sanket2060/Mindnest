// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { JournalService } from "@/services/journal";
import { useJournalHistory } from "./use-journal-history";

vi.mock("@/services/journal", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/services/journal")>();
  return {
    ...original,
    JournalService: {
      ...original.JournalService,
      listHistory: vi.fn(),
      getCompleted: vi.fn(),
    },
  };
});

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };
}

const historyItem = {
  id: "11111111-1111-1111-1111-111111111111",
  journalDate: "2026-12-06",
  summary: "A thoughtful day.",
  moodRating: 4 as const,
  completedAt: "2026-12-06T12:00:00.000Z",
};

describe("useJournalHistory", () => {
  beforeEach(() => {
    vi.mocked(JournalService.listHistory).mockReset();
    vi.mocked(JournalService.getCompleted).mockReset();
  });

  it("does not request history for a guest", () => {
    renderHook(() => useJournalHistory(false), { wrapper: createWrapper() });

    expect(JournalService.listHistory).not.toHaveBeenCalled();
  });

  it("loads registered history and fetches a selected entry", async () => {
    vi.mocked(JournalService.listHistory).mockResolvedValue({
      history: [historyItem],
    });
    vi.mocked(JournalService.getCompleted).mockResolvedValue({
      stage: "completed",
      journal: {
        id: historyItem.id,
        journalDate: historyItem.journalDate,
        status: "completed",
        summary: historyItem.summary,
        moodRating: 4,
      },
      questions: [],
      currentQuestion: null,
      progress: { answeredCount: 5, totalQuestions: 5 },
    });
    const { result } = renderHook(() => useJournalHistory(true), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.history).toEqual([historyItem]));
    act(() => result.current.selectJournal(historyItem.id));
    await waitFor(() => expect(result.current.selectedJournal).not.toBeNull());

    expect(JournalService.getCompleted).toHaveBeenCalledWith(historyItem.id);
    act(() => result.current.clearSelection());
    expect(result.current.selectedJournalId).toBeNull();
  });
});
