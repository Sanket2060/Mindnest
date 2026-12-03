import { describe, expect, it } from "vitest";
import { isWhisperTrialAvailable } from "@/features/journal/speech-recognition/trial-availability";

describe("isWhisperTrialAvailable", () => {
  it("allows local development and Vercel previews", () => {
    expect(
      isWhisperTrialAvailable({ nodeEnv: "development" }),
    ).toBe(true);
    expect(
      isWhisperTrialAvailable({
        nodeEnv: "production",
        vercelEnv: "preview",
      }),
    ).toBe(true);
  });

  it("keeps the trial unavailable on the production deployment", () => {
    expect(
      isWhisperTrialAvailable({
        nodeEnv: "production",
        vercelEnv: "production",
      }),
    ).toBe(false);
  });
});

