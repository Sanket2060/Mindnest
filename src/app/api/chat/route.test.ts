import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireAuthSession: vi.fn(),
  get: vi.fn(),
  addMessage: vi.fn(),
  markCritical: vi.fn(),
  streamText: vi.fn(),
  convertToModelMessages: vi.fn(),
  consumeRateLimit: vi.fn(),
  rateLimitResponse: vi.fn(),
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
    addMessage: mocks.addMessage,
    markCritical: mocks.markCritical,
  },
}));

vi.mock("@/features/chat/server/conversation-rate-limit", () => ({
  consumeConversationAiRateLimit: mocks.consumeRateLimit,
  conversationRateLimitResponse: mocks.rateLimitResponse,
}));

vi.mock("@ai-sdk/google", () => ({ google: vi.fn(() => "test-model") }));

vi.mock("ai", () => ({
  convertToModelMessages: mocks.convertToModelMessages,
  streamText: mocks.streamText,
  toUIMessageStream: vi.fn(() => "ui-stream"),
  createUIMessageStreamResponse: vi.fn(() => new Response("stream")),
}));

import {
  SessionRequiredError,
  type requireAuthSession,
} from "@/features/auth/server/session";
import { ConversationNotFoundError } from "@/features/chat/server/conversation-ownership-service";
import { POST } from "./route";

const userId = "11111111-1111-1111-1111-111111111111";
const conversationId = "22222222-2222-4222-8222-222222222222";

function chatRequest() {
  return new Request("http://localhost/api/chat", {
    method: "POST",
    body: JSON.stringify({
      conversationId,
      messages: [
        {
          role: "user",
          parts: [{ type: "text", text: "I want to talk about my day." }],
        },
      ],
    }),
    headers: { "Content-Type": "application/json" },
  });
}

describe("/api/chat", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireAuthSession.mockResolvedValue({
      user: { id: userId, isAnonymous: true },
      session: { id: "session-id" },
    } as Awaited<ReturnType<typeof requireAuthSession>>);
    mocks.convertToModelMessages.mockResolvedValue([]);
    mocks.addMessage.mockResolvedValue({ id: "message-id" });
    mocks.streamText.mockReturnValue({ stream: "model-stream" });
    mocks.consumeRateLimit.mockReturnValue({ allowed: true });
    mocks.rateLimitResponse.mockReturnValue(null);
  });

  it("rejects unauthenticated requests before reading conversation data", async () => {
    mocks.requireAuthSession.mockRejectedValue(new SessionRequiredError());

    const response = await POST(chatRequest());

    expect(response.status).toBe(401);
    expect(mocks.get).not.toHaveBeenCalled();
    expect(mocks.streamText).not.toHaveBeenCalled();
  });

  it("returns 404 for another user's conversation without invoking the model", async () => {
    mocks.get.mockRejectedValue(new ConversationNotFoundError());

    const response = await POST(chatRequest());

    expect(response.status).toBe(404);
    expect(mocks.get).toHaveBeenCalledWith(userId, conversationId);
    expect(mocks.consumeRateLimit).not.toHaveBeenCalled();
    expect(mocks.addMessage).not.toHaveBeenCalled();
    expect(mocks.streamText).not.toHaveBeenCalled();
  });

  it("keeps blocked conversations blocked without invoking the model", async () => {
    mocks.get.mockResolvedValue({ status: "critical", messages: [] });

    const response = await POST(chatRequest());

    expect(response.status).toBe(403);
    expect(mocks.consumeRateLimit).not.toHaveBeenCalled();
    expect(mocks.addMessage).not.toHaveBeenCalled();
    expect(mocks.streamText).not.toHaveBeenCalled();
  });

  it("rate limits by validated session identity before saving or invoking the model", async () => {
    mocks.get.mockResolvedValue({ status: "active", messages: [] });
    mocks.consumeRateLimit.mockReturnValue({
      allowed: false,
      retryAfterSeconds: 19,
    });
    mocks.rateLimitResponse.mockReturnValue(
      Response.json(
        { error: { code: "RATE_LIMITED" } },
        { status: 429, headers: { "Retry-After": "19" } },
      ),
    );

    const response = await POST(chatRequest());

    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("19");
    expect(mocks.consumeRateLimit).toHaveBeenCalledWith({
      userId,
      isAnonymous: true,
    });
    expect(mocks.addMessage).not.toHaveBeenCalled();
    expect(mocks.streamText).not.toHaveBeenCalled();
  });

  it("uses the validated session user for every conversation mutation", async () => {
    mocks.get.mockResolvedValue({ status: "active", messages: [] });

    const response = await POST(chatRequest());

    expect(response.status).toBe(200);
    expect(mocks.addMessage).toHaveBeenCalledWith(userId, conversationId, {
      role: "user",
      content: "I want to talk about my day.",
    });

    const streamOptions = mocks.streamText.mock.calls[0]?.[0];
    await streamOptions.onFinish({
      text: "Thank you for sharing.",
      toolCalls: [],
    });
    expect(mocks.addMessage).toHaveBeenLastCalledWith(userId, conversationId, {
      role: "assistant",
      content: "Thank you for sharing.",
    });

    await streamOptions.tools.block_conversation.execute({
      reason: "Immediate safety concern",
    });
    expect(mocks.markCritical).toHaveBeenCalledWith(userId, conversationId);
  });

  it("selects the registered-user rate limit from validated session metadata", async () => {
    mocks.requireAuthSession.mockResolvedValue({
      user: { id: userId, isAnonymous: false },
      session: { id: "session-id" },
    } as Awaited<ReturnType<typeof requireAuthSession>>);
    mocks.get.mockResolvedValue({ status: "active", messages: [] });

    await POST(chatRequest());

    expect(mocks.consumeRateLimit).toHaveBeenCalledWith({
      userId,
      isAnonymous: false,
    });
  });
});
