import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  requireAuthSession,
  SessionRequiredError,
} from "@/features/auth/server/session";
import { JournalRepository } from "@/features/journal/server/journal-repository";
import { consumeJournalRateLimit } from "@/features/journal/server/journal-rate-limit";
import { createQuestionVoiceService } from "@/features/journal/server/question-voice/default-question-voice-service";
import { GET } from "./route";

const read = vi.fn();

vi.mock("@/features/auth/server/session", () => ({
  SessionRequiredError: class SessionRequiredError extends Error {
    readonly status = 401;

    constructor() {
      super("A valid session is required.");
    }
  },
  requireAuthSession: vi.fn(),
}));

vi.mock(
  "@/features/journal/server/journal-rate-limit",
  async (importOriginal) => {
    const original =
      await importOriginal<
        typeof import("@/features/journal/server/journal-rate-limit")
      >();
    return { ...original, consumeJournalRateLimit: vi.fn() };
  },
);

vi.mock("@/features/journal/server/journal-repository", () => ({
  JournalRepository: {
    findByIdForUser: vi.fn(),
    getAnswer: vi.fn(),
  },
}));

vi.mock(
  "@/features/journal/server/question-voice/default-question-voice-service",
  () => ({
    createQuestionVoiceService: vi.fn(() => ({ read })),
  }),
);

const context = (number = "3") => ({
  params: Promise.resolve({ id: "journal-1", number }),
});
const AUTH_USER_ID = "22222222-2222-2222-2222-222222222222";

describe("GET journal question voice", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(requireAuthSession).mockResolvedValue({
      user: { id: AUTH_USER_ID, isAnonymous: true },
    } as Awaited<ReturnType<typeof requireAuthSession>>);
    vi.mocked(consumeJournalRateLimit).mockReturnValue({ allowed: true });
    vi.mocked(JournalRepository.findByIdForUser).mockResolvedValue({
      id: "journal-1",
    } as never);
    vi.mocked(JournalRepository.getAnswer).mockResolvedValue({
      questionText: "What made that meaningful?",
    } as never);
    read.mockResolvedValue({
      stream: new Blob(["audio"]).stream(),
      contentType: "audio/wav",
      etag: "voice-etag",
    });
  });

  it("streams a private cached voice for an owned question", async () => {
    const response = await GET(new Request("http://localhost"), context());

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("audio/wav");
    expect(response.headers.get("etag")).toBe("voice-etag");
    expect(JournalRepository.findByIdForUser).toHaveBeenCalledWith(
      "journal-1",
      AUTH_USER_ID,
    );
    expect(createQuestionVoiceService).toHaveBeenCalledOnce();
    expect(read).toHaveBeenCalledWith("What made that meaningful?", {
      type: "journal",
      id: "journal-1",
    });
  });

  it("uses the shared cache for a reusable opening question", async () => {
    await GET(new Request("http://localhost"), context("1"));

    expect(read).toHaveBeenCalledWith("What made that meaningful?", {
      type: "shared",
      id: "global",
    });
  });

  it("does not reveal questions from another journal", async () => {
    vi.mocked(JournalRepository.findByIdForUser).mockResolvedValue(null);

    const response = await GET(new Request("http://localhost"), context());

    expect(response.status).toBe(404);
    expect(read).not.toHaveBeenCalled();
  });

  it("rejects an invalid question number", async () => {
    const response = await GET(new Request("http://localhost"), context("99"));

    expect(response.status).toBe(404);
    expect(JournalRepository.findByIdForUser).not.toHaveBeenCalled();
  });

  it("rejects requests without a validated session", async () => {
    vi.mocked(requireAuthSession).mockRejectedValue(new SessionRequiredError());

    const response = await GET(new Request("http://localhost"), context());

    expect(response.status).toBe(401);
    expect(JournalRepository.findByIdForUser).not.toHaveBeenCalled();
  });

  it("rate limits voice generation before reading the journal", async () => {
    vi.mocked(consumeJournalRateLimit).mockReturnValue({
      allowed: false,
      retryAfterSeconds: 12,
    });

    const response = await GET(new Request("http://localhost"), context());

    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("12");
    expect(JournalRepository.findByIdForUser).not.toHaveBeenCalled();
  });
});
