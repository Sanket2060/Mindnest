import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  transferPendingAnonymousJournals: vi.fn(),
  transferAnonymousConversations: vi.fn(),
}));

vi.mock("@/db", () => ({ db: {} }));
vi.mock(
  "@/features/chat/server/conversation-ownership-transfer-service",
  () => ({
    transferAnonymousConversations: mocks.transferAnonymousConversations,
  }),
);
vi.mock("@/features/journal/server/journal-ownership-transfer-service", () => ({
  transferPendingAnonymousJournals: mocks.transferPendingAnonymousJournals,
}));

let authOptions: typeof import("./auth").authOptions;

beforeAll(async () => {
  vi.stubEnv("GOOGLE_CLIENT_ID", "google-client-id");
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "google-client-secret");
  vi.stubEnv("BETTER_AUTH_SECRET", "a".repeat(32));
  vi.stubEnv("BETTER_AUTH_URL", "http://localhost:3000");
  ({ authOptions } = await import("./auth"));
});

afterAll(() => {
  vi.unstubAllEnvs();
});

describe("Better Auth configuration", () => {
  it("enables Google as the only social provider", () => {
    expect(Object.keys(authOptions.socialProviders)).toEqual(["google"]);
    expect(authOptions.emailAndPassword.enabled).toBe(false);
  });

  it("generates UUIDs compatible with the existing users table", () => {
    expect(authOptions.advanced.database.generateId).toBe("uuid");
    expect(authOptions.advanced.database.validateSchema).toBe(true);
  });

  it("uses the configured application origin and only basic identity scopes", () => {
    expect(authOptions.baseURL).toBe("http://localhost:3000");
    expect(authOptions.socialProviders.google).toMatchObject({
      disableDefaultScope: true,
      includeGrantedScopes: false,
      scope: ["openid", "email", "profile"],
    });
  });

  it("enables anonymous sessions without allowing automatic guest deletion", () => {
    const anonymousPlugin = authOptions.plugins.find(
      (plugin) => plugin.id === "anonymous",
    );

    expect(anonymousPlugin).toBeDefined();
    expect(anonymousPlugin?.options).toMatchObject({
      disableDeleteAnonymousUser: true,
    });
  });

  it("transfers guest-owned data using server-trusted linked users", async () => {
    const anonymousPlugin = authOptions.plugins.find(
      (plugin) => plugin.id === "anonymous",
    );
    const onLinkAccount = anonymousPlugin?.options?.onLinkAccount;
    mocks.transferPendingAnonymousJournals.mockResolvedValue({
      transferredCount: 1,
    });
    mocks.transferAnonymousConversations.mockResolvedValue({
      transferredCount: 2,
    });

    expect(onLinkAccount).toBeTypeOf("function");
    await onLinkAccount?.({
      anonymousUser: {
        user: { id: "anonymous-user" },
        session: {},
      },
      newUser: {
        user: { id: "registered-user" },
        session: {},
      },
      ctx: {},
    } as never);

    expect(mocks.transferPendingAnonymousJournals).toHaveBeenCalledWith(
      "anonymous-user",
      "registered-user",
    );
    expect(mocks.transferAnonymousConversations).toHaveBeenCalledWith(
      "anonymous-user",
      "registered-user",
    );
  });

  it("rate limits anonymous account creation", () => {
    expect(authOptions.rateLimit).toMatchObject({
      enabled: true,
      storage: "memory",
      customRules: {
        "/sign-in/anonymous": { window: 60, max: 5 },
      },
    });
  });
});
