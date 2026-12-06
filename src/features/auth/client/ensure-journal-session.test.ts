// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  signInAnonymous: vi.fn(),
}));

vi.mock("./auth-client", () => ({
  authClient: {
    getSession: mocks.getSession,
    signIn: { anonymous: mocks.signInAnonymous },
  },
}));

import {
  ensureJournalSession,
  JournalSessionInitializationError,
} from "./ensure-journal-session";

function sessionResult(isAnonymous: boolean) {
  return {
    data: {
      session: { id: "session-id" },
      user: {
        id: isAnonymous ? "anonymous-user-id" : "registered-user-id",
        isAnonymous,
      },
    },
    error: null,
  };
}

describe("ensureJournalSession", () => {
  beforeEach(() => {
    mocks.getSession.mockReset();
    mocks.signInAnonymous.mockReset();
  });

  it.each([
    [true, "anonymous", "anonymous-user-id"],
    [false, "registered", "registered-user-id"],
  ] as const)(
    "reuses an existing session when isAnonymous is %s",
    async (isAnonymous, kind, userId) => {
      mocks.getSession.mockResolvedValue(sessionResult(isAnonymous));

      await expect(ensureJournalSession()).resolves.toEqual({
        userId,
        kind,
        created: false,
      });
      expect(mocks.signInAnonymous).not.toHaveBeenCalled();
    },
  );

  it("creates an anonymous session only when no session exists", async () => {
    mocks.getSession.mockResolvedValue({ data: null, error: null });
    mocks.signInAnonymous.mockResolvedValue({
      data: {
        token: "not-used-by-the-journal",
        user: { id: "new-anonymous-user", isAnonymous: true },
      },
      error: null,
    });

    await expect(ensureJournalSession()).resolves.toEqual({
      userId: "new-anonymous-user",
      kind: "anonymous",
      created: true,
    });
  });

  it("shares one initialization across concurrent callers", async () => {
    let resolveSessionCheck:
      ((value: { data: null; error: null }) => void) | undefined;
    mocks.getSession.mockReturnValue(
      new Promise((resolve) => {
        resolveSessionCheck = resolve;
      }),
    );
    mocks.signInAnonymous.mockResolvedValue({
      data: {
        user: { id: "one-anonymous-user", isAnonymous: true },
      },
      error: null,
    });

    const first = ensureJournalSession();
    const second = ensureJournalSession();
    expect(first).toBe(second);
    expect(mocks.getSession).toHaveBeenCalledOnce();

    resolveSessionCheck?.({ data: null, error: null });
    await expect(Promise.all([first, second])).resolves.toEqual([
      {
        userId: "one-anonymous-user",
        kind: "anonymous",
        created: true,
      },
      {
        userId: "one-anonymous-user",
        kind: "anonymous",
        created: true,
      },
    ]);
    expect(mocks.signInAnonymous).toHaveBeenCalledOnce();
  });

  it("does not create a guest when checking the current session fails", async () => {
    mocks.getSession.mockResolvedValue({
      data: null,
      error: { message: "Session service unavailable" },
    });

    await expect(ensureJournalSession()).rejects.toBeInstanceOf(
      JournalSessionInitializationError,
    );
    expect(mocks.signInAnonymous).not.toHaveBeenCalled();
  });

  it("reports anonymous session creation failures", async () => {
    mocks.getSession.mockResolvedValue({ data: null, error: null });
    mocks.signInAnonymous.mockResolvedValue({
      data: null,
      error: { message: "Anonymous sign-in unavailable" },
    });

    await expect(ensureJournalSession()).rejects.toMatchObject({
      name: "JournalSessionInitializationError",
      code: "JOURNAL_SESSION_INITIALIZATION_FAILED",
      message: "We couldn't create a private guest session.",
    });
  });

  it("allows a clean retry after initialization fails", async () => {
    mocks.getSession
      .mockRejectedValueOnce(new Error("Temporary network failure"))
      .mockResolvedValueOnce(sessionResult(false));

    await expect(ensureJournalSession()).rejects.toBeInstanceOf(
      JournalSessionInitializationError,
    );
    await expect(ensureJournalSession()).resolves.toMatchObject({
      kind: "registered",
      created: false,
    });
    expect(mocks.getSession).toHaveBeenCalledTimes(2);
  });

  it("fails closed when a session lacks anonymous identity metadata", async () => {
    mocks.getSession.mockResolvedValue({
      data: { user: { id: "ambiguous-user" }, session: { id: "session-id" } },
      error: null,
    });

    await expect(ensureJournalSession()).rejects.toBeInstanceOf(
      JournalSessionInitializationError,
    );
    expect(mocks.signInAnonymous).not.toHaveBeenCalled();
  });
});
