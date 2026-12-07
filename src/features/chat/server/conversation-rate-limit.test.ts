import { describe, expect, it } from "vitest";

import {
  ConversationAiRateLimiter,
  conversationRateLimitResponse,
} from "./conversation-rate-limit";

describe("ConversationAiRateLimiter", () => {
  it("applies the stricter eight-request guest limit", () => {
    const limiter = new ConversationAiRateLimiter();

    for (let request = 0; request < 8; request += 1) {
      expect(
        limiter.consume(
          { userId: "anonymous-user", isAnonymous: true },
          1_000 + request,
        ),
      ).toEqual({ allowed: true });
    }

    expect(
      limiter.consume({ userId: "anonymous-user", isAnonymous: true }, 10_000),
    ).toEqual({ allowed: false, retryAfterSeconds: 51 });
  });

  it("allows registered users up to thirty requests per minute", () => {
    const limiter = new ConversationAiRateLimiter();

    for (let request = 0; request < 30; request += 1) {
      expect(
        limiter.consume(
          { userId: "registered-user", isAnonymous: false },
          1_000 + request,
        ),
      ).toEqual({ allowed: true });
    }

    expect(
      limiter.consume(
        { userId: "registered-user", isAnonymous: false },
        30_000,
      ),
    ).toEqual({ allowed: false, retryAfterSeconds: 31 });
  });

  it("isolates users and resets an expired window", () => {
    const limiter = new ConversationAiRateLimiter();

    for (let request = 0; request < 8; request += 1) {
      limiter.consume({ userId: "anonymous-user-a", isAnonymous: true }, 1_000);
    }

    expect(
      limiter.consume(
        { userId: "anonymous-user-b", isAnonymous: true },
        10_000,
      ),
    ).toEqual({ allowed: true });
    expect(
      limiter.consume(
        { userId: "anonymous-user-a", isAnonymous: true },
        61_000,
      ),
    ).toEqual({ allowed: true });
  });

  it("returns a structured 429 response with Retry-After", async () => {
    const response = conversationRateLimitResponse({
      allowed: false,
      retryAfterSeconds: 23,
    });

    expect(response?.status).toBe(429);
    expect(response?.headers.get("Retry-After")).toBe("23");
    await expect(response?.json()).resolves.toEqual({
      error: {
        code: "RATE_LIMITED",
        message: "Please wait a moment before sending another message.",
      },
    });
  });
});
