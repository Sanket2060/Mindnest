import { describe, expect, it, vi } from "vitest";
import { QuestionVoiceService } from "./question-voice-service";
import {
  prepareJournalQuestionVoice,
  prepareSharedQuestionVoices,
  questionVoiceScope,
} from "./journal-question-voice";

function service() {
  return {
    ensure: vi.fn(async () => ({ blobUrl: "private-url" })),
  } as unknown as QuestionVoiceService;
}

describe("journal question voice orchestration", () => {
  it("uses shared scope for reusable questions", () => {
    expect(questionVoiceScope("journal-1", 1)).toEqual({
      type: "shared",
      id: "global",
    });
    expect(questionVoiceScope("journal-1", 5)).toEqual({
      type: "shared",
      id: "global",
    });
  });

  it("uses journal scope for personalized questions", () => {
    expect(questionVoiceScope("journal-1", 3)).toEqual({
      type: "journal",
      id: "journal-1",
    });
  });

  it("deduplicates shared question text", async () => {
    const voiceService = service();
    const result = await prepareSharedQuestionVoices(
      ["Question?", "Question?"],
      voiceService,
    );

    expect(result).toEqual({ prepared: 1, failed: 0, skipped: false });
    expect(voiceService.ensure).toHaveBeenCalledOnce();
  });

  it("isolates personalized audio to its journal", async () => {
    const voiceService = service();
    await prepareJournalQuestionVoice(
      "journal-1",
      "What made that meaningful?",
      voiceService,
    );

    expect(voiceService.ensure).toHaveBeenCalledWith(
      "What made that meaningful?",
      { type: "journal", id: "journal-1" },
    );
  });
});
