import { describe, expect, it } from "vitest";

import {
  FixedWindowRateLimiter,
  journalRateLimitResponse,
} from "./journal-rate-limit";

describe("FixedWindowRateLimiter", () => {
  it("allows requests up to the configured maximum", () => {
    const limiter = new FixedWindowRateLimiter();
    const policy = { max: 2, windowMs: 10_000 };

    expect(limiter.consume("user:operation", policy, 1_000)).toEqual({
      allowed: true,
    });
    expect(limiter.consume("user:operation", policy, 2_000)).toEqual({
      allowed: true,
    });
  });

  it("blocks excess requests with an accurate retry time", () => {
    const limiter = new FixedWindowRateLimiter();
    const policy = { max: 1, windowMs: 10_000 };
    limiter.consume("user:operation", policy, 1_000);

    expect(limiter.consume("user:operation", policy, 3_500)).toEqual({
      allowed: false,
      retryAfterSeconds: 8,
    });
  });

  it("isolates users and operations and resets expired windows", () => {
    const limiter = new FixedWindowRateLimiter();
    const policy = { max: 1, windowMs: 1_000 };
    limiter.consume("user-a:voice", policy, 1_000);

    expect(limiter.consume("user-b:voice", policy, 1_100)).toEqual({
      allowed: true,
    });
    expect(limiter.consume("user-a:transcription", policy, 1_100)).toEqual({
      allowed: true,
    });
    expect(limiter.consume("user-a:voice", policy, 2_000)).toEqual({
      allowed: true,
    });
  });

  it("returns a standard 429 response with Retry-After", async () => {
    const response = journalRateLimitResponse(
      { allowed: false, retryAfterSeconds: 17 },
      "Please wait before trying again.",
    );

    expect(response?.status).toBe(429);
    expect(response?.headers.get("Retry-After")).toBe("17");
    await expect(response?.json()).resolves.toEqual({
      error: "Please wait before trying again.",
    });
  });
});
