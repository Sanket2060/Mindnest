import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  InsufficientJournalQuestionsError,
  selectTodayJournalQuestions,
} from "@/features/journal/server/daily-question-service";
import { GET } from "./route";
import { prepareSharedQuestionVoices } from "@/features/journal/server/question-voice/journal-question-voice";

vi.mock("@/features/journal/server/daily-question-service", () => ({
  InsufficientJournalQuestionsError: class InsufficientJournalQuestionsError extends Error {
    constructor() {
      super("At least two active journal question categories are required.");
    }
  },
  selectTodayJournalQuestions: vi.fn(),
}));

vi.mock(
  "@/features/journal/server/question-voice/journal-question-voice",
  () => ({ prepareSharedQuestionVoices: vi.fn() }),
);

function createRequest(authorization?: string) {
  return new Request("http://localhost/api/cron/journal-questions", {
    headers: authorization ? { authorization } : undefined,
  });
}

describe("GET /api/cron/journal-questions", () => {
  beforeEach(() => {
    vi.stubEnv("CRON_SECRET", "test-secret");
    vi.mocked(selectTodayJournalQuestions).mockResolvedValue({
      date: "2026-11-25",
      created: true,
      questions: [],
    });
    vi.mocked(prepareSharedQuestionVoices).mockResolvedValue({
      prepared: 0,
      failed: 0,
      skipped: true,
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("returns the selected questions for an authorized request", async () => {
    const response = await GET(createRequest("Bearer test-secret"));

    expect(response.status).toBe(200);
    expect(selectTodayJournalQuestions).toHaveBeenCalledOnce();
    expect(prepareSharedQuestionVoices).toHaveBeenCalledOnce();
  });

  it("returns the standard 401 error for an unauthorized request", async () => {
    const response = await GET(createRequest("Bearer wrong-secret"));

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({
      error: { code: "UNAUTHORIZED", message: "Unauthorized." },
    });
  });

  it("returns the standard error when the cron secret is missing", async () => {
    vi.stubEnv("CRON_SECRET", "");
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    const response = await GET(createRequest());

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({
      error: {
        code: "INTERNAL_ERROR",
        message: "The scheduled journal service is unavailable.",
      },
    });
  });

  it("returns the standard 503 error when questions are unavailable", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.mocked(selectTodayJournalQuestions).mockRejectedValue(
      new InsufficientJournalQuestionsError(),
    );

    const response = await GET(createRequest("Bearer test-secret"));

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({
      error: {
        code: "DAILY_QUESTIONS_UNAVAILABLE",
        message:
          "Today's journal is temporarily unavailable. Please try again later.",
      },
    });
  });
});
