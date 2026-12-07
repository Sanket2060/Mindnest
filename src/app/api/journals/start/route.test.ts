import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  requireAuthSession,
  SessionRequiredError,
} from "@/features/auth/server/session";
import type { JournalWorkflowStartResult } from "@/features/journal/types";
import { InsufficientJournalQuestionsError } from "@/features/journal/server/daily-question-service";
import {
  JournalUserNotFoundError,
  startOrResumeJournal,
} from "@/features/journal/server/journal-service";
import { POST } from "./route";

vi.mock("@/features/auth/server/session", () => ({
  SessionRequiredError: class SessionRequiredError extends Error {
    readonly status = 401;

    constructor() {
      super("A valid session is required.");
    }
  },
  requireAuthSession: vi.fn(),
}));

vi.mock("@/features/journal/server/daily-question-service", () => ({
  InsufficientJournalQuestionsError: class InsufficientJournalQuestionsError extends Error {
    constructor() {
      super("At least two active journal question categories are required.");
    }
  },
}));

vi.mock("@/features/journal/server/journal-service", () => ({
  JournalUserNotFoundError: class JournalUserNotFoundError extends Error {
    constructor() {
      super("User not found.");
    }
  },
  startOrResumeJournal: vi.fn(),
}));

const snapshot: JournalWorkflowStartResult = {
  resumed: false,
  stage: "answering",
  journal: {
    id: "11111111-1111-1111-1111-111111111111",
    journalDate: "2026-11-25",
    status: "in_progress",
    summary: null,
    moodRating: null,
  },
  questions: [],
  currentQuestion: null,
  progress: { answeredCount: 0, totalQuestions: 5 },
};

const AUTH_USER_ID = "22222222-2222-2222-2222-222222222222";

function createRequest() {
  return new Request("http://localhost/api/journals/start", {
    method: "POST",
    headers: { cookie: "better-auth.session_token=test" },
  });
}

describe("POST /api/journals/start", () => {
  beforeEach(() => {
    vi.mocked(requireAuthSession).mockReset();
    vi.mocked(requireAuthSession).mockResolvedValue({
      user: { id: AUTH_USER_ID, isAnonymous: true },
    } as Awaited<ReturnType<typeof requireAuthSession>>);
    vi.mocked(startOrResumeJournal).mockResolvedValue(snapshot);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns 201 for a newly created journal", async () => {
    const response = await POST(createRequest());

    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toEqual(snapshot);
    expect(startOrResumeJournal).toHaveBeenCalledWith(AUTH_USER_ID);
  });

  it("returns 200 for a resumed journal", async () => {
    vi.mocked(startOrResumeJournal).mockResolvedValue({
      ...snapshot,
      resumed: true,
    });

    const response = await POST(createRequest());

    expect(response.status).toBe(200);
  });

  it("returns the standard 404 error for an unavailable user", async () => {
    vi.mocked(startOrResumeJournal).mockRejectedValue(
      new JournalUserNotFoundError(),
    );

    const response = await POST(createRequest());

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({
      error: {
        code: "USER_NOT_FOUND",
        message: "User not found.",
      },
    });
  });

  it("returns the standard 503 error when daily questions are unavailable", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.mocked(startOrResumeJournal).mockRejectedValue(
      new InsufficientJournalQuestionsError(),
    );

    const response = await POST(createRequest());

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({
      error: {
        code: "DAILY_QUESTIONS_UNAVAILABLE",
        message:
          "Today's journal is temporarily unavailable. Please try again later.",
      },
    });
  });

  it("returns the standard 500 error without exposing the exception", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.mocked(startOrResumeJournal).mockRejectedValue(new Error("database"));

    const response = await POST(createRequest());

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({
      error: {
        code: "INTERNAL_ERROR",
        message: "Failed to start or resume journal.",
      },
    });
  });

  it("rejects requests without a validated session", async () => {
    vi.mocked(requireAuthSession).mockRejectedValue(new SessionRequiredError());

    const response = await POST(createRequest());

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({
      error: {
        code: "UNAUTHORIZED",
        message: "A valid session is required.",
      },
    });
    expect(startOrResumeJournal).not.toHaveBeenCalled();
  });
});
