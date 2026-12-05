import { beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("@/db", () => ({ db: {} }));

let authOptions: typeof import("./auth").authOptions;

beforeAll(async () => {
  ({ authOptions } = await import("./auth"));
});

describe("Better Auth configuration", () => {
  it("enables Google as the only social provider", () => {
    expect(Object.keys(authOptions.socialProviders)).toEqual(["google"]);
    expect(authOptions.emailAndPassword.enabled).toBe(false);
  });

  it("generates UUIDs compatible with the existing users table", () => {
    expect(authOptions.advanced.database.generateId).toBe("uuid");
  });
});
