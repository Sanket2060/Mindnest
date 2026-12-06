import { auth } from "./auth";

export type AuthSession = typeof auth.$Infer.Session;
export type AnonymousAuthSession = AuthSession & {
  user: AuthSession["user"] & { isAnonymous: true };
};
export type RegisteredAuthSession = AuthSession & {
  user: AuthSession["user"] & { isAnonymous: false };
};

export type AuthSessionState =
  | { kind: "unauthenticated" }
  | { kind: "anonymous"; session: AnonymousAuthSession }
  | { kind: "registered"; session: RegisteredAuthSession };

export class SessionRequiredError extends Error {
  readonly code = "SESSION_REQUIRED";
  readonly status = 401;

  constructor() {
    super("A valid session is required.");
    this.name = "SessionRequiredError";
  }
}

export class RegisteredAccountRequiredError extends Error {
  readonly code = "REGISTERED_ACCOUNT_REQUIRED";
  readonly status = 403;

  constructor() {
    super("A registered account is required.");
    this.name = "RegisteredAccountRequiredError";
  }
}

export class InvalidSessionIdentityError extends Error {
  readonly code = "INVALID_SESSION_IDENTITY";
  readonly status = 500;

  constructor() {
    super("The authenticated session has invalid identity metadata.");
    this.name = "InvalidSessionIdentityError";
  }
}

export async function getAuthSessionState(
  requestHeaders: Headers,
): Promise<AuthSessionState> {
  const session = await auth.api.getSession({ headers: requestHeaders });

  if (!session) {
    return { kind: "unauthenticated" };
  }

  if (session.user.isAnonymous === true) {
    return { kind: "anonymous", session: session as AnonymousAuthSession };
  }

  if (session.user.isAnonymous === false) {
    return { kind: "registered", session: session as RegisteredAuthSession };
  }

  throw new InvalidSessionIdentityError();
}

export async function requireAuthSession(
  requestHeaders: Headers,
): Promise<AnonymousAuthSession | RegisteredAuthSession> {
  const state = await getAuthSessionState(requestHeaders);

  if (state.kind === "unauthenticated") {
    throw new SessionRequiredError();
  }

  return state.session;
}

export async function requireRegisteredSession(
  requestHeaders: Headers,
): Promise<RegisteredAuthSession> {
  const state = await getAuthSessionState(requestHeaders);

  if (state.kind === "unauthenticated") {
    throw new SessionRequiredError();
  }

  if (state.kind === "anonymous") {
    throw new RegisteredAccountRequiredError();
  }

  return state.session;
}
