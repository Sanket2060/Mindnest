"use client";

import { authClient } from "./auth-client";

export type JournalSessionIdentity = {
  userId: string;
  kind: "anonymous" | "registered";
  created: boolean;
};

export class JournalSessionInitializationError extends Error {
  readonly code = "JOURNAL_SESSION_INITIALIZATION_FAILED";

  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "JournalSessionInitializationError";
  }
}

let activeSessionRequest: Promise<JournalSessionIdentity> | null = null;

function toSessionIdentity(
  user: { id: string; isAnonymous?: boolean | null },
  created: boolean,
): JournalSessionIdentity {
  if (user.isAnonymous === true) {
    return { userId: user.id, kind: "anonymous", created };
  }

  if (user.isAnonymous === false) {
    return { userId: user.id, kind: "registered", created };
  }

  throw new JournalSessionInitializationError(
    "The journal session has invalid identity metadata.",
  );
}

async function createOrReuseJournalSession(): Promise<JournalSessionIdentity> {
  let currentSession: Awaited<ReturnType<typeof authClient.getSession>>;

  try {
    currentSession = await authClient.getSession();
  } catch (cause) {
    throw new JournalSessionInitializationError(
      "We couldn't check your journal session.",
      { cause },
    );
  }

  if (currentSession.error) {
    throw new JournalSessionInitializationError(
      "We couldn't check your journal session.",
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
    throw new JournalSessionInitializationError(
      "We couldn't create a private guest session.",
      { cause },
    );
  }

  if (anonymousSignIn.error || !anonymousSignIn.data?.user) {
    throw new JournalSessionInitializationError(
      "We couldn't create a private guest session.",
      { cause: anonymousSignIn.error },
    );
  }

  return toSessionIdentity(anonymousSignIn.data.user, true);
}

export function ensureJournalSession(): Promise<JournalSessionIdentity> {
  if (activeSessionRequest) return activeSessionRequest;

  const request = createOrReuseJournalSession().finally(() => {
    if (activeSessionRequest === request) {
      activeSessionRequest = null;
    }
  });

  activeSessionRequest = request;
  return request;
}
