import { describe, expect, it, vi } from "vitest";
import { GroqOrpheusQuestionSpeechProvider } from "@/features/journal/speech-synthesis/providers/groq-orpheus-provider";
import type { QuestionSpeechProviderCallbacks } from "@/features/journal/speech-synthesis/provider-types";

function setup() {
  const callbacks: QuestionSpeechProviderCallbacks = {
    onStatusChange: vi.fn(),
    onError: vi.fn(),
  };
  const audio = {
    currentTime: 0,
    onended: null as (() => void) | null,
    onerror: null as (() => void) | null,
    pause: vi.fn(),
    play: vi.fn(async () => undefined),
  };
  const fetchSpeech = vi.fn(
    async () => new Blob(["wav audio"], { type: "audio/wav" }),
  );
  const revokeObjectUrl = vi.fn();
  const provider = new GroqOrpheusQuestionSpeechProvider(callbacks, {
    fetchSpeech,
    createAudio: () => audio,
    createObjectUrl: () => "blob:question",
    revokeObjectUrl,
    isSupported: () => true,
  });
  return { audio, callbacks, fetchSpeech, provider, revokeObjectUrl };
}

describe("GroqOrpheusQuestionSpeechProvider", () => {
  it("prepares audio without autoplay and plays it on demand", async () => {
    const { audio, callbacks, fetchSpeech, provider } = setup();

    await provider.prepare("How are you feeling today?");

    expect(audio.play).not.toHaveBeenCalled();
    expect(callbacks.onStatusChange).toHaveBeenLastCalledWith("ready");

    await provider.speak("How are you feeling today?");

    expect(fetchSpeech).toHaveBeenCalledWith(
      "How are you feeling today?",
      expect.any(AbortSignal),
      undefined,
    );
    expect(audio.play).toHaveBeenCalledOnce();
    expect(callbacks.onStatusChange).toHaveBeenCalledWith("loading");
    expect(callbacks.onStatusChange).toHaveBeenLastCalledWith("speaking");
  });

  it("stops playback and releases the object URL", async () => {
    const { audio, callbacks, provider, revokeObjectUrl } = setup();
    await provider.prepare("Question?");
    await provider.speak("Question?");

    provider.stop();

    expect(audio.pause).toHaveBeenCalledOnce();
    expect(audio.currentTime).toBe(0);
    expect(revokeObjectUrl).not.toHaveBeenCalled();
    expect(callbacks.onStatusChange).toHaveBeenLastCalledWith("ready");

    provider.dispose();
    expect(revokeObjectUrl).toHaveBeenCalledWith("blob:question");
  });

  it("returns to idle when playback ends", async () => {
    const { audio, callbacks, provider } = setup();
    await provider.prepare("Question?");
    await provider.speak("Question?");

    audio.onended?.();

    expect(callbacks.onStatusChange).toHaveBeenLastCalledWith("ready");
  });

  it("returns to idle when a request is aborted", async () => {
    const callbacks: QuestionSpeechProviderCallbacks = {
      onStatusChange: vi.fn(),
      onError: vi.fn(),
    };
    const provider = new GroqOrpheusQuestionSpeechProvider(callbacks, {
      fetchSpeech: vi.fn(async () => {
        throw new DOMException("Aborted", "AbortError");
      }),
      isSupported: () => true,
    });

    await provider.prepare("Question?");

    expect(callbacks.onError).not.toHaveBeenCalled();
    expect(callbacks.onStatusChange).toHaveBeenLastCalledWith("idle");
  });

  it("reports request and playback errors", async () => {
    const { callbacks, provider } = setup();
    const failingProvider = new GroqOrpheusQuestionSpeechProvider(callbacks, {
      fetchSpeech: vi.fn(async () => {
        throw new Error("Rate limit reached.");
      }),
      isSupported: () => true,
    });

    await failingProvider.prepare("Question?");

    expect(callbacks.onError).toHaveBeenCalledWith("Rate limit reached.");
    provider.dispose();
  });
});
