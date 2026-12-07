import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireAuthSession: vi.fn(),
  get: vi.fn(),
  delete: vi.fn(),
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
  ConversationNotFoundError: class ConversationNotFoundError extends Error {
    constructor() {
      super("Conversation not found.");
    }
  },
  ConversationOwnershipService: {
    get: mocks.get,
    delete: mocks.delete,
  },
}));

import {
  SessionRequiredError,
  type requireAuthSession,
} from "@/features/auth/server/session";
import { ConversationNotFoundError } from "@/features/chat/server/conversation-ownership-service";
import { DELETE, GET } from "./route";

const userId = "11111111-1111-1111-1111-111111111111";
const conversationId = "22222222-2222-2222-2222-222222222222";
const context = { params: Promise.resolve({ id: conversationId }) };

describe("/api/conversations/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireAuthSession.mockResolvedValue({
      user: { id: userId, isAnonymous: true },
      session: { id: "session-id" },
    } as Awaited<ReturnType<typeof requireAuthSession>>);
  });

  it("loads a conversation through the session user's ownership boundary", async () => {
    mocks.get.mockResolvedValue({
      id: conversationId,
      userId,
      title: "Private conversation",
      status: "active",
      messages: [],
    });

    const response = await GET(
      new Request(`http://localhost/api/conversations/${conversationId}`),
      context,
    );

    expect(response.status).toBe(200);
    expect(mocks.get).toHaveBeenCalledWith(userId, conversationId);
  });

  it.each([
    ["read", GET, "get"],
    ["delete", DELETE, "delete"],
  ] as const)(
    "returns 404 for a cross-user %s without revealing that the ID exists",
    async (_operation, handler, serviceMethod) => {
      mocks[serviceMethod].mockRejectedValue(new ConversationNotFoundError());

      const response = await handler(
        new Request(`http://localhost/api/conversations/${conversationId}`, {
          method: serviceMethod === "delete" ? "DELETE" : "GET",
        }),
        context,
      );

      expect(response.status).toBe(404);
      await expect(response.json()).resolves.toMatchObject({
        error: { code: "CONVERSATION_NOT_FOUND" },
      });
    },
  );

  it("deletes only through the session user's ownership boundary", async () => {
    mocks.delete.mockResolvedValue(undefined);

    const response = await DELETE(
      new Request(`http://localhost/api/conversations/${conversationId}`, {
        method: "DELETE",
      }),
      context,
    );

    expect(response.status).toBe(200);
    expect(mocks.delete).toHaveBeenCalledWith(userId, conversationId);
  });

  it("rejects unauthenticated access before resolving ownership", async () => {
    mocks.requireAuthSession.mockRejectedValue(new SessionRequiredError());

    const response = await GET(
      new Request(`http://localhost/api/conversations/${conversationId}`),
      context,
    );

    expect(response.status).toBe(401);
    expect(mocks.get).not.toHaveBeenCalled();
  });
});
