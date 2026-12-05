import { afterEach, describe, expect, it, vi } from "vitest";
import {
  clearQuestionSpeechCache,
  fetchQuestionSpeech,
} from "./question-speech-client";

describe("fetchQuestionSpeech", () => {
  afterEach(() => {
    clearQuestionSpeechCache();
    vi.restoreAllMocks();
  });

  it("loads a persisted journal voice through its authorized route", async () => {
    const request = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(new Blob(["audio"])));
    const sourceUrl = "/api/journals/journal-1/questions/3/voice";

    await fetchQuestionSpeech("Question?", undefined, sourceUrl);
    await fetchQuestionSpeech("Question?", undefined, sourceUrl);

    expect(request).toHaveBeenCalledOnce();
    expect(request).toHaveBeenCalledWith(sourceUrl, {
      method: "GET",
      signal: undefined,
    });
  });

  it("retains the text-generation endpoint as a fallback", async () => {
    const request = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(new Blob(["audio"])));

    await fetchQuestionSpeech(" Question? ");

    expect(request).toHaveBeenCalledWith("/api/speech/question", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: "Question?" }),
      signal: undefined,
    });
  });
});
