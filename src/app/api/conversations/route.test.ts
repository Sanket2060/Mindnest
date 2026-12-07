import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireAuthSession: vi.fn(),
  create: vi.fn(),
  list: vi.fn(),
}));

vi.mock("@/features/auth/server/session", () => ({
  requireAuthSession: mocks.requireAuthSession,
  SessionRequiredError: class SessionRequiredError extends Error {
    readonly status = 401;
    constructor() {
      super("A valid session is required.");
    }
  },
}));

vi.mock("@/features/chat/server/conversation-ownership-service", () => ({
  ConversationNotFoundError: class ConversationNotFoundError extends Error {},
  ConversationOwnershipService: {
    create: mocks.create,
    list: mocks.list,
  },
}));

import {
  SessionRequiredError,
  type requireAuthSession,
} from "@/features/auth/server/session";
import { GET, POST } from "./route";

const userId = "11111111-1111-1111-1111-111111111111";
const conversation = {
  id: "22222222-2222-2222-2222-222222222222",
  userId,
  title: "A private conversation",
  status: "active" as const,
  createdAt: new Date("2026-12-07T00:00:00Z"),
  updatedAt: new Date("2026-12-07T00:00:00Z"),
};

function session(isAnonymous: boolean) {
  return {
    user: { id: userId, isAnonymous },
    session: { id: "session-id" },
  } as Awaited<ReturnType<typeof requireAuthSession>>;
}

describe("/api/conversations", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireAuthSession.mockResolvedValue(session(true));
  });

  it.each([true, false])(
    "lists only the %s session user's conversations",
    async (isAnonymous) => {
      mocks.requireAuthSession.mockResolvedValue(session(isAnonymous));
      mocks.list.mockResolvedValue([conversation]);

      const response = await GET(
        new Request("http://localhost/api/conversations"),
      );

      expect(response.status).toBe(200);
      expect(mocks.list).toHaveBeenCalledWith(userId);
      await expect(response.json()).resolves.toEqual([
        expect.objectContaining({ id: conversation.id, userId }),
      ]);
    },
  );

  it("creates a conversation for the validated session user", async () => {
    mocks.create.mockResolvedValue(conversation);

    const response = await POST(
      new Request("http://localhost/api/conversations", {
        method: "POST",
        body: JSON.stringify({ title: conversation.title }),
        headers: { "Content-Type": "application/json" },
      }),
    );

    expect(response.status).toBe(201);
    expect(mocks.create).toHaveBeenCalledWith(userId, conversation.title);
  });

  it("rejects requests without a valid session before querying data", async () => {
    mocks.requireAuthSession.mockRejectedValue(new SessionRequiredError());

    const response = await GET(
      new Request("http://localhost/api/conversations"),
    );

    expect(response.status).toBe(401);
    expect(mocks.list).not.toHaveBeenCalled();
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "UNAUTHORIZED" },
    });
  });

  it("does not create a conversation from invalid input", async () => {
    const response = await POST(
      new Request("http://localhost/api/conversations", {
        method: "POST",
        body: JSON.stringify({ title: "" }),
        headers: { "Content-Type": "application/json" },
      }),
    );

    expect(response.status).toBe(400);
    expect(mocks.create).not.toHaveBeenCalled();
  });
});
