import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  RegisteredAccountRequiredError,
  requireRegisteredSession,
  SessionRequiredError,
} from "@/features/auth/server/session";
import type { JournalWorkflowSnapshot } from "@/features/journal/types";
import {
  completeJournal,
  JournalCompletionConflictError,
} from "@/features/journal/server/journal-completion-service";
import { JournalNotFoundError } from "@/features/journal/server/journal-service";
import { POST } from "./route";

vi.mock("@/features/auth/server/session", () => ({
  SessionRequiredError: class SessionRequiredError extends Error {
    readonly status = 401;

    constructor() {
      super("A valid session is required.");
    }
  },
  RegisteredAccountRequiredError: class RegisteredAccountRequiredError extends Error {
    readonly status = 403;

    constructor() {
      super("A registered account is required.");
    }
  },
  requireRegisteredSession: vi.fn(),
}));

vi.mock("@/features/journal/server/journal-completion-service", () => ({
  JournalCompletionConflictError: class JournalCompletionConflictError extends Error {},
  completeJournal: vi.fn(),
}));

vi.mock("@/features/journal/server/journal-service", () => ({
  JournalNotFoundError: class JournalNotFoundError extends Error {
    constructor() {
      super("Journal not found.");
    }
  },
}));

const JOURNAL_ID = "11111111-1111-1111-1111-111111111111";
const AUTH_USER_ID = "22222222-2222-2222-2222-222222222222";
const routeContext = { params: Promise.resolve({ id: JOURNAL_ID }) };
const completedSnapshot: JournalWorkflowSnapshot = {
  stage: "completed",
  journal: {
    id: JOURNAL_ID,
    journalDate: "2026-11-22",
    status: "completed",
    summary: "My edited summary.",
    moodRating: 4,
  },
  questions: [],
  currentQuestion: null,
  progress: { answeredCount: 5, totalQuestions: 5 },
};

function createRequest(body: unknown) {
  return new Request("http://localhost/api/journals/example/complete", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/journals/[id]/complete", () => {
  beforeEach(() => {
    vi.mocked(requireRegisteredSession).mockReset();
    vi.mocked(requireRegisteredSession).mockResolvedValue({
      user: { id: AUTH_USER_ID, isAnonymous: false },
    } as Awaited<ReturnType<typeof requireRegisteredSession>>);
    vi.mocked(completeJournal).mockResolvedValue(completedSnapshot);
  });

  it("returns the completed workflow snapshot", async () => {
    const response = await POST(
      createRequest({ summary: "My edited summary.", moodRating: 4 }),
      routeContext,
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual(completedSnapshot);
    expect(completeJournal).toHaveBeenCalledWith(AUTH_USER_ID, JOURNAL_ID, {
      summary: "My edited summary.",
      moodRating: 4,
    });
  });

  it("returns 400 for an empty summary or invalid mood", async () => {
    const response = await POST(
      createRequest({ summary: " ", moodRating: 8 }),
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
    expect(completeJournal).not.toHaveBeenCalled();
  });

  it("returns 400 for malformed JSON", async () => {
    const response = await POST(
      new Request("http://localhost/api/journals/example/complete", {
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
    vi.mocked(completeJournal).mockRejectedValue(new JournalNotFoundError());

    const response = await POST(
      createRequest({ summary: "My edited summary.", moodRating: 4 }),
      routeContext,
    );

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({
      error: { code: "JOURNAL_NOT_FOUND", message: "Journal not found." },
    });
  });

  it("returns 409 when the journal cannot be completed", async () => {
    vi.mocked(completeJournal).mockRejectedValue(
      new JournalCompletionConflictError("Review is not ready"),
    );

    const response = await POST(
      createRequest({ summary: "My edited summary.", moodRating: 4 }),
      routeContext,
    );

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toEqual({
      error: { code: "JOURNAL_CONFLICT", message: "Review is not ready" },
    });
  });

  it("rejects completion without a validated session", async () => {
    vi.mocked(requireRegisteredSession).mockRejectedValue(
      new SessionRequiredError(),
    );

    const response = await POST(
      createRequest({ summary: "My edited summary.", moodRating: 4 }),
      routeContext,
    );

    expect(response.status).toBe(401);
    expect(completeJournal).not.toHaveBeenCalled();
  });

  it("rejects permanent completion for an anonymous user", async () => {
    vi.mocked(requireRegisteredSession).mockRejectedValue(
      new RegisteredAccountRequiredError(),
    );

    const response = await POST(
      createRequest({ summary: "My edited summary.", moodRating: 4 }),
      routeContext,
    );

    expect(response.status).toBe(403);
    expect(completeJournal).not.toHaveBeenCalled();
  });
});
