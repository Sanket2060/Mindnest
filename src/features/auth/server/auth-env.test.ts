import { describe, expect, it } from "vitest";

import { readAuthEnvironment } from "./auth-env";

const validEnvironment = {
  GOOGLE_CLIENT_ID: "google-client-id",
  GOOGLE_CLIENT_SECRET: "google-client-secret",
  BETTER_AUTH_SECRET: "a".repeat(32),
  BETTER_AUTH_URL: "http://localhost:3000",
};

describe("authentication environment", () => {
  it("returns validated server configuration", () => {
    expect(readAuthEnvironment(validEnvironment)).toEqual({
      googleClientId: "google-client-id",
      googleClientSecret: "google-client-secret",
      betterAuthSecret: "a".repeat(32),
      betterAuthUrl: "http://localhost:3000",
    });
  });

  it("reports all missing required variables without exposing values", () => {
    expect(() => readAuthEnvironment({})).toThrow(
      "Missing required authentication environment variables: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, BETTER_AUTH_SECRET, BETTER_AUTH_URL",
    );
  });

  it("rejects a weak Better Auth secret", () => {
    expect(() =>
      readAuthEnvironment({
        ...validEnvironment,
        BETTER_AUTH_SECRET: "too-short",
      }),
    ).toThrow("BETTER_AUTH_SECRET must be at least 32 characters long.");
  });

  it.each([
    "not-a-url",
    "ftp://example.com",
    "https://user:password@example.com",
    "https://example.com/api/auth",
    "https://example.com?preview=true",
    "https://example.com#fragment",
  ])("rejects invalid application origin %s", (betterAuthUrl) => {
    expect(() =>
      readAuthEnvironment({
        ...validEnvironment,
        BETTER_AUTH_URL: betterAuthUrl,
      }),
    ).toThrow(/BETTER_AUTH_URL/);
  });
});
