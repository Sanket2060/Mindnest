import { describe, expect, it, vi } from "vitest";
import {
  GroqQuestionVoiceGenerator,
  QuestionVoiceGenerationError,
} from "./groq-question-voice-generator";

describe("GroqQuestionVoiceGenerator", () => {
  it("generates WAV audio with the configured model and voice", async () => {
    let requestOptions: RequestInit | undefined;
    const request = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      requestOptions = init;
      return new Response(new Uint8Array([1, 2, 3]), {
        headers: { "Content-Type": "audio/wav" },
      });
    });
    const generator = new GroqQuestionVoiceGenerator(
      "server-secret",
      request as typeof fetch,
    );

    const audio = await generator.generate("How are you?");

    expect(audio.byteLength).toBe(3);
    expect(request).toHaveBeenCalledWith(
      "https://api.groq.com/openai/v1/audio/speech",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: "Bearer server-secret",
        }),
      }),
    );
    const body = JSON.parse(requestOptions?.body as string);
    expect(body).toMatchObject({
      input: "How are you?",
      response_format: "wav",
    });
  });

  it("maps the Groq model activation error", async () => {
    const request = vi.fn(async () =>
      Response.json(
        { error: { code: "model_terms_required" } },
        { status: 400 },
      ),
    );
    const generator = new GroqQuestionVoiceGenerator(
      "server-secret",
      request as typeof fetch,
    );

    await expect(generator.generate("Question?")).rejects.toMatchObject<
      Partial<QuestionVoiceGenerationError>
    >({ code: "model_terms_required" });
  });
});
