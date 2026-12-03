import { AxiosError, type AxiosResponse } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type {
  JournalWorkflowSnapshot,
  JournalWorkflowStartResult,
} from "@/features/journal/types";
import { apiClient } from "@/lib/config/api-client";
import { JournalApiError, JournalService } from "@/services/journal";

vi.mock("@/lib/config/api-client", () => ({
  apiClient: { post: vi.fn() },
}));

const snapshot: JournalWorkflowSnapshot = {
  stage: "answering",
  journal: {
    id: "11111111-1111-1111-1111-111111111111",
    journalDate: "2026-11-29",
    status: "in_progress",
    summary: null,
    moodRating: null,
  },
  questions: [],
  currentQuestion: null,
  progress: { answeredCount: 0, totalQuestions: 5 },
};

const startSnapshot: JournalWorkflowStartResult = {
  ...snapshot,
  resumed: false,
};

function responseError(status: number, code: string, message: string) {
  const response = {
    status,
    data: { error: { code, message } },
    headers: {},
    config: { headers: {} },
    statusText: "",
  } as AxiosResponse;

  return new AxiosError(message, undefined, undefined, undefined, response);
}

describe("JournalService", () => {
  beforeEach(() => {
    vi.mocked(apiClient.post).mockReset();
  });

  it("starts or resumes a journal", async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ data: startSnapshot });

    await expect(JournalService.startOrResume()).resolves.toEqual(
      startSnapshot,
    );
    expect(apiClient.post).toHaveBeenCalledWith("/api/journals/start");
  });

  it("submits an answer", async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ data: snapshot });
    const input = { questionNumber: 1 as const, answerText: "A calm day." };

    await expect(
      JournalService.submitAnswer(snapshot.journal.id, input),
    ).resolves.toEqual(snapshot);
    expect(apiClient.post).toHaveBeenCalledWith(
      `/api/journals/${snapshot.journal.id}/answers`,
      input,
    );
  });

  it("completes a journal", async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ data: snapshot });
    const input = { summary: "A calm day.", moodRating: 4 as const };

    await expect(
      JournalService.complete(snapshot.journal.id, input),
    ).resolves.toEqual(snapshot);
    expect(apiClient.post).toHaveBeenCalledWith(
      `/api/journals/${snapshot.journal.id}/complete`,
      input,
    );
  });

  it.each([
    [400, "INVALID_REQUEST"],
    [404, "JOURNAL_NOT_FOUND"],
    [409, "JOURNAL_CONFLICT"],
    [500, "INTERNAL_ERROR"],
    [503, "DAILY_QUESTIONS_UNAVAILABLE"],
  ])("parses a standardized %i response", async (status, code) => {
    vi.mocked(apiClient.post).mockRejectedValue(
      responseError(status, code, "Journal request failed."),
    );

    const request = JournalService.startOrResume();

    await expect(request).rejects.toMatchObject({
      name: "JournalApiError",
      code,
      status,
      message: "Journal request failed.",
    });
    await expect(request).rejects.toBeInstanceOf(JournalApiError);
  });

  it("uses a safe fallback for network and malformed errors", async () => {
    vi.mocked(apiClient.post).mockRejectedValue(new Error("socket details"));

    await expect(JournalService.startOrResume()).rejects.toMatchObject({
      code: "INTERNAL_ERROR",
      status: null,
      message: "We couldn't reach the journal service. Please try again.",
    });
  });
});
