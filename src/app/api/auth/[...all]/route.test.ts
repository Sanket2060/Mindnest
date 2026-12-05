import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("@/db", () => ({
  db: {
    insert: () => ({
      values: (values: unknown) => ({
        returning: async () => [values],
      }),
    }),
  },
}));

let POST: typeof import("./route").POST;

beforeAll(async () => {
  vi.stubEnv("GOOGLE_CLIENT_ID", "google-client-id");
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "google-client-secret");
  vi.stubEnv("BETTER_AUTH_SECRET", "a".repeat(32));
  vi.stubEnv("BETTER_AUTH_URL", "http://localhost:3000");
  ({ POST } = await import("./route"));
});

afterAll(() => {
  vi.unstubAllEnvs();
});

describe("Better Auth API route", () => {
  it("creates a Google authorization URL with the expected callback and scopes", async () => {
    const response = await POST(
      new Request("http://localhost:3000/api/auth/sign-in/social", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          provider: "google",
          callbackURL: "/journal",
        }),
      }),
    );
    const body = (await response.json()) as { url: string };
    const authorizationUrl = new URL(body.url);

    expect(response.status).toBe(200);
    expect(authorizationUrl.origin).toBe("https://accounts.google.com");
    expect(authorizationUrl.searchParams.get("redirect_uri")).toBe(
      "http://localhost:3000/api/auth/callback/google",
    );
    expect(
      new Set(authorizationUrl.searchParams.get("scope")?.split(" ")),
    ).toEqual(new Set(["openid", "email", "profile"]));
    expect(authorizationUrl.searchParams.get("include_granted_scopes")).toBe(
      null,
    );
  });
});
