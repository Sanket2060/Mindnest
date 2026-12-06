import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  requireAuthSession,
  SessionRequiredError,
} from "@/features/auth/server/session";
import {
  JournalAccountSaveConflictError,
  prepareJournalForAccountSave,
} from "@/features/journal/server/journal-account-save-service";
import { JournalNotFoundError } from "@/features/journal/server/journal-service";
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

vi.mock("@/features/journal/server/journal-account-save-service", () => ({
  JournalAccountSaveConflictError:
    class JournalAccountSaveConflictError extends Error {},
  prepareJournalForAccountSave: vi.fn(),
}));

vi.mock("@/features/journal/server/journal-service", () => ({
  JournalNotFoundError: class JournalNotFoundError extends Error {
    constructor() {
      super("Journal not found.");
    }
  },
}));

const JOURNAL_ID = "11111111-1111-1111-1111-111111111111";
const USER_ID = "22222222-2222-2222-2222-222222222222";
const routeContext = { params: Promise.resolve({ id: JOURNAL_ID }) };
const validInput = { summary: "My edited summary.", moodRating: 4 };

function createRequest(body: unknown) {
  return new Request(
    `http://localhost/api/journals/${JOURNAL_ID}/account-save`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    },
  );
}

describe("POST /api/journals/[id]/account-save", () => {
  beforeEach(() => {
    vi.mocked(requireAuthSession).mockReset();
    vi.mocked(requireAuthSession).mockResolvedValue({
      user: { id: USER_ID, isAnonymous: true },
    } as Awaited<ReturnType<typeof requireAuthSession>>);
    vi.mocked(prepareJournalForAccountSave).mockReset();
    vi.mocked(prepareJournalForAccountSave).mockResolvedValue({
      journalId: JOURNAL_ID,
      prepared: true,
    });
  });

  it("prepares an anonymously owned journal for account linking", async () => {
    const response = await POST(createRequest(validInput), routeContext);

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      journalId: JOURNAL_ID,
      prepared: true,
    });
    expect(prepareJournalForAccountSave).toHaveBeenCalledWith(
      USER_ID,
      JOURNAL_ID,
      validInput,
    );
  });

  it("rejects a registered session because it should use normal completion", async () => {
    vi.mocked(requireAuthSession).mockResolvedValue({
      user: { id: USER_ID, isAnonymous: false },
    } as Awaited<ReturnType<typeof requireAuthSession>>);

    const response = await POST(createRequest(validInput), routeContext);

    expect(response.status).toBe(409);
    expect(prepareJournalForAccountSave).not.toHaveBeenCalled();
  });

  it("rejects requests without a valid session", async () => {
    vi.mocked(requireAuthSession).mockRejectedValue(
      new SessionRequiredError(),
    );

    const response = await POST(createRequest(validInput), routeContext);

    expect(response.status).toBe(401);
    expect(prepareJournalForAccountSave).not.toHaveBeenCalled();
  });

  it("rejects invalid review input", async () => {
    const response = await POST(
      createRequest({ summary: " ", moodRating: 8 }),
      routeContext,
    );

    expect(response.status).toBe(400);
    expect(prepareJournalForAccountSave).not.toHaveBeenCalled();
  });

  it("does not expose another user's journal", async () => {
    vi.mocked(prepareJournalForAccountSave).mockRejectedValue(
      new JournalNotFoundError(),
    );

    const response = await POST(createRequest(validInput), routeContext);

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({
      error: { code: "JOURNAL_NOT_FOUND", message: "Journal not found." },
    });
  });

  it("reports a concurrent workflow change", async () => {
    vi.mocked(prepareJournalForAccountSave).mockRejectedValue(
      new JournalAccountSaveConflictError("Journal changed."),
    );

    const response = await POST(createRequest(validInput), routeContext);

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toEqual({
      error: { code: "JOURNAL_CONFLICT", message: "Journal changed." },
    });
  });
});
