"use client";

import { authClient } from "./auth-client";

export type SessionIdentity = {
  userId: string;
  kind: "anonymous" | "registered";
  created: boolean;
};

export class SessionInitializationError extends Error {
  readonly code = "SESSION_INITIALIZATION_FAILED";

  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "SessionInitializationError";
  }
}

let activeSessionRequest: Promise<SessionIdentity> | null = null;

function toSessionIdentity(
  user: { id: string; isAnonymous?: boolean | null },
  created: boolean,
): SessionIdentity {
  if (user.isAnonymous === true) {
    return { userId: user.id, kind: "anonymous", created };
  }

  if (user.isAnonymous === false) {
    return { userId: user.id, kind: "registered", created };
  }

  throw new SessionInitializationError(
    "The session has invalid identity metadata.",
  );
}

async function createOrReuseSession(): Promise<SessionIdentity> {
  let currentSession: Awaited<ReturnType<typeof authClient.getSession>>;

  try {
    currentSession = await authClient.getSession();
  } catch (cause) {
    throw new SessionInitializationError(
      "We couldn't check your private session.",
      { cause },
    );
  }

  if (currentSession.error) {
    throw new SessionInitializationError(
      "We couldn't check your private session.",
      { cause: currentSession.error },
    );
  }

  if (currentSession.data) {
    return toSessionIdentity(currentSession.data.user, false);
  }

  let anonymousSignIn: Awaited<ReturnType<typeof authClient.signIn.anonymous>>;

  try {
    anonymousSignIn = await authClient.signIn.anonymous();
  } catch (cause) {
    throw new SessionInitializationError(
      "We couldn't create a private guest session.",
      { cause },
    );
  }

  if (anonymousSignIn.error || !anonymousSignIn.data?.user) {
    throw new SessionInitializationError(
      "We couldn't create a private guest session.",
      { cause: anonymousSignIn.error },
    );
  }

  return toSessionIdentity(anonymousSignIn.data.user, true);
}

export function ensureAppSession(): Promise<SessionIdentity> {
  if (activeSessionRequest) return activeSessionRequest;

  const request = createOrReuseSession().finally(() => {
    if (activeSessionRequest === request) {
      activeSessionRequest = null;
    }
  });

  activeSessionRequest = request;
  return request;
}
