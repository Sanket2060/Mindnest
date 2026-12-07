type ConversationRateLimitEntry = {
  count: number;
  resetAt: number;
};

export type ConversationRateLimitDecision =
  { allowed: true } | { allowed: false; retryAfterSeconds: number };

const WINDOW_MS = 60_000;
const ANONYMOUS_MAX = 8;
const REGISTERED_MAX = 30;

export class ConversationAiRateLimiter {
  private readonly entries = new Map<string, ConversationRateLimitEntry>();

  consume(
    input: { userId: string; isAnonymous: boolean },
    now = Date.now(),
  ): ConversationRateLimitDecision {
    const existing = this.entries.get(input.userId);
    const max = input.isAnonymous ? ANONYMOUS_MAX : REGISTERED_MAX;

    if (!existing || now >= existing.resetAt) {
      this.entries.set(input.userId, {
        count: 1,
        resetAt: now + WINDOW_MS,
      });
      this.removeExpiredEntries(now);
      return { allowed: true };
    }

    if (existing.count >= max) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(
          1,
          Math.ceil((existing.resetAt - now) / 1_000),
        ),
      };
    }

    existing.count += 1;
    return { allowed: true };
  }

  private removeExpiredEntries(now: number) {
    if (this.entries.size < 1_000) return;

    for (const [key, entry] of this.entries) {
      if (now >= entry.resetAt) this.entries.delete(key);
    }
  }
}

const conversationAiRateLimiter = new ConversationAiRateLimiter();

export function consumeConversationAiRateLimit(input: {
  userId: string;
  isAnonymous: boolean;
}) {
  return conversationAiRateLimiter.consume(input);
}

export function conversationRateLimitResponse(
  decision: ConversationRateLimitDecision,
) {
  if (decision.allowed) return null;

  return Response.json(
    {
      error: {
        code: "RATE_LIMITED",
        message: "Please wait a moment before sending another message.",
      },
    },
    {
      status: 429,
      headers: { "Retry-After": decision.retryAfterSeconds.toString() },
    },
  );
}
