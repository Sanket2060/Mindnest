import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ getSession: vi.fn() }));

vi.mock("./auth", () => ({
  auth: { api: { getSession: mocks.getSession } },
}));

import {
  getAuthSessionState,
  InvalidSessionIdentityError,
  RegisteredAccountRequiredError,
  requireAuthSession,
  requireRegisteredSession,
  SessionRequiredError,
  type AuthSession,
} from "./session";

const requestHeaders = new Headers({
  cookie: "better-auth.session_token=test",
});

function createSession(isAnonymous: boolean): AuthSession {
  return {
    session: {
      id: "11111111-1111-1111-1111-111111111111",
      token: "server-validated-token",
      userId: "22222222-2222-2222-2222-222222222222",
      expiresAt: new Date("2030-01-01T00:00:00.000Z"),
      createdAt: new Date("2026-12-06T00:00:00.000Z"),
      updatedAt: new Date("2026-12-06T00:00:00.000Z"),
      ipAddress: null,
      userAgent: null,
    },
    user: {
      id: "22222222-2222-2222-2222-222222222222",
      name: isAnonymous ? "Anonymous" : "Journal User",
      email: isAnonymous
        ? "guest@anonymous.placeholder.invalid"
        : "journal-user@example.com",
      emailVerified: !isAnonymous,
      isAnonymous,
      image: null,
      createdAt: new Date("2026-12-06T00:00:00.000Z"),
      updatedAt: new Date("2026-12-06T00:00:00.000Z"),
    },
  };
}

describe("server authentication sessions", () => {
  beforeEach(() => {
    mocks.getSession.mockReset();
  });

  it("returns unauthenticated when Better Auth finds no valid session", async () => {
    mocks.getSession.mockResolvedValue(null);

    await expect(getAuthSessionState(requestHeaders)).resolves.toEqual({
      kind: "unauthenticated",
    });
    expect(mocks.getSession).toHaveBeenCalledWith({ headers: requestHeaders });
  });

  it("classifies a validated anonymous session", async () => {
    const session = createSession(true);
    mocks.getSession.mockResolvedValue(session);

    await expect(getAuthSessionState(requestHeaders)).resolves.toEqual({
      kind: "anonymous",
      session,
    });
  });

  it("classifies a validated registered session", async () => {
    const session = createSession(false);
    mocks.getSession.mockResolvedValue(session);

    await expect(getAuthSessionState(requestHeaders)).resolves.toEqual({
      kind: "registered",
      session,
    });
  });

  it("allows anonymous and registered users through valid-session authorization", async () => {
    const anonymousSession = createSession(true);
    mocks.getSession.mockResolvedValueOnce(anonymousSession);
    await expect(requireAuthSession(requestHeaders)).resolves.toBe(
      anonymousSession,
    );

    const registeredSession = createSession(false);
    mocks.getSession.mockResolvedValueOnce(registeredSession);
    await expect(requireAuthSession(requestHeaders)).resolves.toBe(
      registeredSession,
    );
  });

  it("rejects missing or expired sessions", async () => {
    mocks.getSession.mockResolvedValue(null);

    await expect(requireAuthSession(requestHeaders)).rejects.toBeInstanceOf(
      SessionRequiredError,
    );
  });

  it("requires a registered account for permanent operations", async () => {
    mocks.getSession.mockResolvedValue(createSession(true));

    await expect(
      requireRegisteredSession(requestHeaders),
    ).rejects.toBeInstanceOf(RegisteredAccountRequiredError);
  });

  it("returns a registered session for registered-only operations", async () => {
    const session = createSession(false);
    mocks.getSession.mockResolvedValue(session);

    await expect(requireRegisteredSession(requestHeaders)).resolves.toBe(
      session,
    );
  });

  it("fails closed when identity metadata is missing", async () => {
    const session = createSession(false);
    mocks.getSession.mockResolvedValue({
      ...session,
      user: { ...session.user, isAnonymous: undefined },
    });

    await expect(getAuthSessionState(requestHeaders)).rejects.toBeInstanceOf(
      InvalidSessionIdentityError,
    );
  });

  it("does not hide Better Auth validation failures", async () => {
    const validationFailure = new Error("Session database unavailable");
    mocks.getSession.mockRejectedValue(validationFailure);

    await expect(getAuthSessionState(requestHeaders)).rejects.toBe(
      validationFailure,
    );
  });
});
