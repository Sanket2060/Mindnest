import { beforeEach, describe, expect, it, vi } from "vitest";
import { google } from "@ai-sdk/google";
import { generateText } from "ai";
import { JournalAiService } from "./journal-ai-service";

vi.mock("@ai-sdk/google", () => ({
  google: vi.fn(),
}));

vi.mock("ai", async (importOriginal) => {
  const actual = await importOriginal<typeof import("ai")>();

  return {
    ...actual,
    generateText: vi.fn(),
  };
});

describe("JournalAiService", () => {
  beforeEach(() => {
    vi.mocked(google).mockReturnValue(
      "mock-model" as unknown as ReturnType<typeof google>,
    );
    vi.mocked(generateText).mockResolvedValue({
      output: { question: "What made that moment meaningful to you?" },
    } as Awaited<ReturnType<typeof generateText>>);
  });

  it("generates one structured follow-up question with the journal model", async () => {
    const context = [
      {
        number: 1 as const,
        questionText: "How was your day?",
        answerText: "It was peaceful.",
      },
      {
        number: 2 as const,
        questionText: "What stood out?",
        answerText: "A conversation with a friend.",
      },
    ];

    const question = await JournalAiService.generateFollowUpQuestion(context);

    expect(google).toHaveBeenCalledWith("gemini-3.1-flash-lite");
    expect(generateText).toHaveBeenCalledWith(
      expect.objectContaining({
        model: "mock-model",
        instructions: expect.stringContaining("exactly one question"),
        prompt: expect.stringContaining("A conversation with a friend."),
        output: expect.any(Object),
      }),
    );
    expect(question).toBe("What made that moment meaningful to you?");
  });
});
