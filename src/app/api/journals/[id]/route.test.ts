import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  RegisteredAccountRequiredError,
  requireRegisteredSession,
} from "@/features/auth/server/session";
import { getCompletedJournal } from "@/features/journal/server/journal-history-service";
import { JournalNotFoundError } from "@/features/journal/server/journal-service";
import { GET } from "./route";

vi.mock("@/features/auth/server/session", () => ({
  SessionRequiredError: class SessionRequiredError extends Error {
    readonly status = 401;
  },
  RegisteredAccountRequiredError: class RegisteredAccountRequiredError extends Error {
    readonly status = 403;
    constructor() {
      super("A registered account is required.");
    }
  },
  requireRegisteredSession: vi.fn(),
}));

vi.mock("@/features/journal/server/journal-history-service", () => ({
  getCompletedJournal: vi.fn(),
}));

vi.mock("@/features/journal/server/journal-service", () => ({
  JournalNotFoundError: class JournalNotFoundError extends Error {
    constructor() {
      super("Journal not found.");
    }
  },
}));

const JOURNAL_ID = "11111111-1111-1111-1111-111111111111";
const request = new Request(`http://localhost/api/journals/${JOURNAL_ID}`);
const context = { params: Promise.resolve({ id: JOURNAL_ID }) };

describe("GET /api/journals/[id]", () => {
  beforeEach(() => {
    vi.mocked(requireRegisteredSession).mockReset();
    vi.mocked(getCompletedJournal).mockReset();
    vi.mocked(requireRegisteredSession).mockResolvedValue({
      user: { id: "registered-user", isAnonymous: false },
    } as Awaited<ReturnType<typeof requireRegisteredSession>>);
  });

  it("loads an owned completed journal", async () => {
    vi.mocked(getCompletedJournal).mockResolvedValue({
      stage: "completed",
      journal: {
        id: JOURNAL_ID,
        journalDate: "2026-12-06",
        status: "completed",
        summary: "Saved summary.",
        moodRating: 4,
      },
      questions: [],
      currentQuestion: null,
      progress: { answeredCount: 5, totalQuestions: 5 },
    });

    const response = await GET(request, context);

    expect(response.status).toBe(200);
    expect(getCompletedJournal).toHaveBeenCalledWith(
      "registered-user",
      JOURNAL_ID,
    );
  });

  it("returns 404 for a journal outside the user's history", async () => {
    vi.mocked(getCompletedJournal).mockRejectedValue(
      new JournalNotFoundError(),
    );

    const response = await GET(request, context);

    expect(response.status).toBe(404);
  });

  it("rejects anonymous history access", async () => {
    vi.mocked(requireRegisteredSession).mockRejectedValue(
      new RegisteredAccountRequiredError(),
    );

    const response = await GET(request, context);

    expect(response.status).toBe(403);
    expect(getCompletedJournal).not.toHaveBeenCalled();
  });
});
