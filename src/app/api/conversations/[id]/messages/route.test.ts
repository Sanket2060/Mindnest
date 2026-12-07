import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireAuthSession: vi.fn(),
  addMessage: vi.fn(),
}));

vi.mock("@/features/auth/server/session", () => ({
  requireAuthSession: mocks.requireAuthSession,
  SessionRequiredError: class SessionRequiredError extends Error {
    readonly status = 401;
  },
}));

vi.mock("@/features/chat/server/conversation-ownership-service", () => ({
  ConversationNotFoundError: class ConversationNotFoundError extends Error {
    constructor() {
      super("Conversation not found.");
    }
  },
  ConversationOwnershipService: { addMessage: mocks.addMessage },
}));

import { type requireAuthSession } from "@/features/auth/server/session";
import { ConversationNotFoundError } from "@/features/chat/server/conversation-ownership-service";
import { POST } from "./route";

const userId = "11111111-1111-1111-1111-111111111111";
const conversationId = "22222222-2222-2222-2222-222222222222";
const context = { params: Promise.resolve({ id: conversationId }) };

function request(content = "A private thought") {
  return new Request(
    `http://localhost/api/conversations/${conversationId}/messages`,
    {
      method: "POST",
      body: JSON.stringify({ role: "user", content }),
      headers: { "Content-Type": "application/json" },
    },
  );
}

describe("/api/conversations/[id]/messages", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireAuthSession.mockResolvedValue({
      user: { id: userId, isAnonymous: true },
      session: { id: "session-id" },
    } as Awaited<ReturnType<typeof requireAuthSession>>);
  });

  it("adds a message through the session user's ownership boundary", async () => {
    mocks.addMessage.mockResolvedValue({ id: "message-id" });

    const response = await POST(request(), context);

    expect(response.status).toBe(201);
    expect(mocks.addMessage).toHaveBeenCalledWith(userId, conversationId, {
      role: "user",
      content: "A private thought",
    });
  });

  it("returns 404 when the conversation belongs to another user", async () => {
    mocks.addMessage.mockRejectedValue(new ConversationNotFoundError());

    const response = await POST(request(), context);

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "CONVERSATION_NOT_FOUND" },
    });
  });

  it("rejects invalid messages before writing them", async () => {
    const response = await POST(request(""), context);

    expect(response.status).toBe(400);
    expect(mocks.addMessage).not.toHaveBeenCalled();
  });
});
