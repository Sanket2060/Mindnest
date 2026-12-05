import { beforeEach, describe, expect, it, vi } from "vitest";
import { JournalRepository } from "@/features/journal/server/journal-repository";
import { createQuestionVoiceService } from "@/features/journal/server/question-voice/default-question-voice-service";
import { GET } from "./route";

const read = vi.fn();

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

describe("GET journal question voice", () => {
  beforeEach(() => {
    vi.clearAllMocks();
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
    const response = await GET(
      new Request("http://localhost"),
      context("99"),
    );

    expect(response.status).toBe(404);
    expect(JournalRepository.findByIdForUser).not.toHaveBeenCalled();
  });
});
