import { afterEach, describe, expect, it, vi } from "vitest";
import { transcribeWithGroq } from "./groq-transcription-client";

const baseOptions = {
  model: "whisper-large-v3-turbo" as const,
  language: "auto" as const,
};

describe("transcribeWithGroq", () => {
  afterEach(() => vi.restoreAllMocks());

  it("omits an empty prompt from journal transcription requests", async () => {
    const request = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json({ text: "Aaja ramailo bhayo.", language: "ne" }),
    );

    await transcribeWithGroq(
      new Blob(["audio"], { type: "audio/webm" }),
      { ...baseOptions, prompt: "" },
    );

    const body = request.mock.calls[0][1]?.body as FormData;
    expect(body.has("prompt")).toBe(false);
  });

  it("preserves an explicit prompt supplied by the trial page", async () => {
    const request = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json({ text: "Aaja ramailo bhayo.", language: "ne" }),
    );

    await transcribeWithGroq(
      new Blob(["audio"], { type: "audio/webm" }),
      { ...baseOptions, prompt: "  Romanized Nepali vocabulary  " },
    );

    const body = request.mock.calls[0][1]?.body as FormData;
    expect(body.get("prompt")).toBe("Romanized Nepali vocabulary");
  });
});
