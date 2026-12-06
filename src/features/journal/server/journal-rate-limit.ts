export type JournalRateLimitOperation =
  "adaptive-answer" | "question-speech" | "question-voice" | "transcription";

type RateLimitPolicy = {
  windowMs: number;
  anonymousMax: number;
  registeredMax: number;
};

type RateLimitEntry = {
  count: number;
  resetAt: number;
};

export type JournalRateLimitDecision =
  { allowed: true } | { allowed: false; retryAfterSeconds: number };

const POLICIES: Record<JournalRateLimitOperation, RateLimitPolicy> = {
  "adaptive-answer": {
    windowMs: 60_000,
    anonymousMax: 12,
    registeredMax: 30,
  },
  "question-speech": {
    windowMs: 60_000,
    anonymousMax: 10,
    registeredMax: 30,
  },
  "question-voice": {
    windowMs: 60_000,
    anonymousMax: 10,
    registeredMax: 30,
  },
  transcription: {
    windowMs: 5 * 60_000,
    anonymousMax: 10,
    registeredMax: 30,
  },
};

export class FixedWindowRateLimiter {
  private readonly entries = new Map<string, RateLimitEntry>();

  consume(
    key: string,
    policy: { windowMs: number; max: number },
    now = Date.now(),
  ): JournalRateLimitDecision {
    const existing = this.entries.get(key);
    if (!existing || now >= existing.resetAt) {
      this.entries.set(key, { count: 1, resetAt: now + policy.windowMs });
      this.removeExpiredEntries(now);
      return { allowed: true };
    }

    if (existing.count >= policy.max) {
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

const journalRateLimiter = new FixedWindowRateLimiter();

export function consumeJournalRateLimit(input: {
  userId: string;
  isAnonymous: boolean;
  operation: JournalRateLimitOperation;
}) {
  const policy = POLICIES[input.operation];
  return journalRateLimiter.consume(`${input.operation}:${input.userId}`, {
    windowMs: policy.windowMs,
    max: input.isAnonymous ? policy.anonymousMax : policy.registeredMax,
  });
}

export function journalRateLimitResponse(
  decision: JournalRateLimitDecision,
  message: string,
) {
  if (decision.allowed) return null;

  return Response.json(
    { error: message },
    {
      status: 429,
      headers: { "Retry-After": decision.retryAfterSeconds.toString() },
    },
  );
}
