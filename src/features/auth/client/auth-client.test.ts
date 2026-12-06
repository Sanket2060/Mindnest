import { describe, expect, it } from "vitest";

import { authClient, signIn, signOut, useSession } from "./auth-client";

describe("Better Auth client", () => {
  it("exposes the installed React client authentication methods", () => {
    expect(authClient.signIn.social).toBeTypeOf("function");
    expect(authClient.signIn.anonymous).toBeTypeOf("function");
    expect(signIn.social).toBeTypeOf("function");
    expect(signIn.anonymous).toBeTypeOf("function");
    expect(signOut).toBeTypeOf("function");
    expect(useSession).toBeTypeOf("function");
  });
});
