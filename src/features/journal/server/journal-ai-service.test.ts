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

  it("generates a structured journal summary and mood rating", async () => {
    vi.mocked(generateText).mockResolvedValue({
      output: {
        summary: "Today I felt peaceful after talking with a friend.",
        moodRating: 4,
      },
    } as Awaited<ReturnType<typeof generateText>>);

    const review = await JournalAiService.generateJournalReview([
      {
        number: 1,
        questionText: "How was your day?",
        answerText: "It was peaceful.",
      },
      {
        number: 2,
        questionText: "What stood out?",
        answerText: "A conversation with a friend.",
      },
      {
        number: 3,
        questionText: "How did that affect you?",
        answerText: "I felt supported.",
      },
      {
        number: 4,
        questionText: "What will you remember?",
        answerText: "Their kindness.",
      },
      {
        number: 5,
        questionText: "Anything else?",
        answerText: "No, that captures it.",
      },
    ]);

    expect(generateText).toHaveBeenCalledWith(
      expect.objectContaining({
        instructions: expect.stringContaining("first person"),
        prompt: expect.stringContaining("I felt supported."),
        output: expect.any(Object),
      }),
    );
    expect(review).toEqual({
      summary: "Today I felt peaceful after talking with a friend.",
      moodRating: 4,
    });
  });
});
