import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  requireAuthSession,
  SessionRequiredError,
} from "@/features/auth/server/session";
import type { JournalWorkflowSnapshot } from "@/features/journal/types";
import { JournalNotFoundError } from "@/features/journal/server/journal-service";
import { consumeJournalRateLimit } from "@/features/journal/server/journal-rate-limit";
import {
  JournalWorkflowConflictError,
  submitJournalAnswer,
} from "@/features/journal/server/journal-workflow-service";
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

vi.mock("@/features/journal/server/journal-rate-limit", () => ({
  consumeJournalRateLimit: vi.fn(),
}));

vi.mock("@/features/journal/server/journal-service", () => ({
  JournalNotFoundError: class JournalNotFoundError extends Error {
    constructor() {
      super("Journal not found.");
    }
  },
}));

//vi.fn() creates a mock function that can be used to replace the original function during testing. It allows you to control the behavior of the function and track its calls and arguments.

// vi.mock() replaces imports from an entire module with implementations that we control during testing.
vi.mock("@/features/journal/server/journal-workflow-service", () => ({
  //Whenever the tested code imports this module, use my mocked version instead.
  //second param is an arrow function that returns an object.the object contains the redefinition of the mock class instead of real class so that we can test the route without calling the actual class
  JournalWorkflowConflictError: class JournalWorkflowConflictError extends Error {},
  submitJournalAnswer: vi.fn(),
}));

const JOURNAL_ID = "11111111-1111-1111-1111-111111111111";
const AUTH_USER_ID = "22222222-2222-2222-2222-222222222222";
const routeContext = {
  params: Promise.resolve({ id: JOURNAL_ID }),
};

const snapshot: JournalWorkflowSnapshot = {
  stage: "answering",
  journal: {
    id: JOURNAL_ID,
    journalDate: "2026-11-17",
    status: "in_progress",
    summary: null,
    moodRating: null,
  },
  questions: [
    {
      number: 1,
      questionText: "How was your day?",
      answerText: "It was calm.",
    },
    {
      number: 2,
      questionText: "What made you feel good today?",
      answerText: null,
    },
  ],
  currentQuestion: {
    number: 2,
    questionText: "What made you feel good today?",
    answerText: null,
  },
  progress: {
    answeredCount: 1,
    totalQuestions: 5,
  },
};

function createRequest(body: unknown) {
  return new Request("http://localhost/api/journals/example/answers", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/journals/[id]/answers", () => {
  beforeEach(() => {
    vi.mocked(requireAuthSession).mockReset();
    vi.mocked(requireAuthSession).mockResolvedValue({
      user: { id: AUTH_USER_ID, isAnonymous: true },
    } as Awaited<ReturnType<typeof requireAuthSession>>);
    vi.mocked(consumeJournalRateLimit).mockReset();
    vi.mocked(consumeJournalRateLimit).mockReturnValue({ allowed: true });
    vi.mocked(submitJournalAnswer).mockResolvedValue(snapshot);
  });

  it("returns the updated workflow snapshot", async () => {
    const response = await POST(
      createRequest({ questionNumber: 1, answerText: "It was calm." }),
      routeContext,
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual(snapshot);
    expect(submitJournalAnswer).toHaveBeenCalledWith(AUTH_USER_ID, JOURNAL_ID, {
      questionNumber: 1,
      answerText: "It was calm.",
    });
  });

  it("returns 400 for invalid input", async () => {
    const response = await POST(
      createRequest({ questionNumber: 1, answerText: "   " }),
      routeContext,
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: {
        code: "INVALID_REQUEST",
        message: "Invalid input.",
        details: expect.any(Object),
      },
    });
    expect(submitJournalAnswer).not.toHaveBeenCalled();
  });

  it("returns 400 for malformed JSON", async () => {
    const response = await POST(
      new Request("http://localhost/api/journals/example/answers", {
        method: "POST",
        body: "{",
      }),
      routeContext,
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: { code: "INVALID_REQUEST", message: "Invalid JSON body." },
    });
  });

  it("returns 404 when the journal is unavailable", async () => {
    vi.mocked(submitJournalAnswer).mockRejectedValue(
      new JournalNotFoundError(),
    );

    const response = await POST(
      createRequest({ questionNumber: 1, answerText: "Answer" }),
      routeContext,
    );

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({
      error: { code: "JOURNAL_NOT_FOUND", message: "Journal not found." },
    });
  });

  it("returns 409 for a workflow conflict", async () => {
    vi.mocked(submitJournalAnswer).mockRejectedValue(
      new JournalWorkflowConflictError("Conflict"),
    );

    const response = await POST(
      createRequest({ questionNumber: 1, answerText: "Changed answer" }),
      routeContext,
    );

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toEqual({
      error: { code: "JOURNAL_CONFLICT", message: "Conflict" },
    });
  });

  it("rejects requests without a validated session", async () => {
    vi.mocked(requireAuthSession).mockRejectedValue(new SessionRequiredError());

    const response = await POST(
      createRequest({ questionNumber: 1, answerText: "Private answer" }),
      routeContext,
    );

    expect(response.status).toBe(401);
    expect(submitJournalAnswer).not.toHaveBeenCalled();
  });

  it("rate limits adaptive answer processing", async () => {
    vi.mocked(consumeJournalRateLimit).mockReturnValue({
      allowed: false,
      retryAfterSeconds: 9,
    });

    const response = await POST(
      createRequest({ questionNumber: 1, answerText: "Private answer" }),
      routeContext,
    );

    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("9");
    expect(submitJournalAnswer).not.toHaveBeenCalled();
  });
});
