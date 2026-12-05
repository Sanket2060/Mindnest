import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AudioCapture } from "@/features/journal/speech-recognition/audio/audio-capture";
import { GroqWhisperProvider } from "@/features/journal/speech-recognition/providers/groq-whisper-provider";
import type { SpeechRecognitionProviderCallbacks } from "@/features/journal/speech-recognition/provider-types";

const options = {
  model: "whisper-large-v3-turbo" as const,
  language: "auto" as const,
  prompt: "Romanized Nepali prompt",
};

function setup() {
  const capture = {
    start: vi.fn(async () => undefined),
    stop: vi.fn(
      async () => new Blob(["voice"], { type: "audio/webm" }),
    ),
    cancel: vi.fn(),
  } as unknown as AudioCapture;
  const callbacks: SpeechRecognitionProviderCallbacks = {
    onStatusChange: vi.fn(),
    onInterimTranscript: vi.fn(),
    onFinalTranscript: vi.fn(),
    onError: vi.fn(),
    onAudioLevel: vi.fn(),
    onRecordingDurationChange: vi.fn(),
  };
  const transcribe = vi.fn(async () => ({
    text: "Aaja office ma meeting thiyo.",
    language: "ne",
  }));
  const provider = new GroqWhisperProvider(callbacks, options, {
    createCapture: (onLevel) => {
      onLevel(0.4);
      return capture;
    },
    transcribe,
    isSupported: () => true,
    now: () => 1_000,
    setTimer: vi.fn(() => 7),
    clearTimer: vi.fn(),
  });
  return { callbacks, capture, provider, transcribe };
}

describe("GroqWhisperProvider", () => {
  beforeEach(() => vi.clearAllMocks());

  it("records once and transcribes after recording stops", async () => {
    const { callbacks, capture, provider, transcribe } = setup();

    await provider.start();
    await provider.stop();

    expect(capture.start).toHaveBeenCalledOnce();
    expect(capture.stop).toHaveBeenCalledOnce();
    expect(transcribe).toHaveBeenCalledWith(
      expect.any(Blob),
      options,
      expect.any(AbortSignal),
    );
    expect(callbacks.onStatusChange).toHaveBeenNthCalledWith(1, "recording");
    expect(callbacks.onStatusChange).toHaveBeenNthCalledWith(
      2,
      "transcribing",
    );
    expect(callbacks.onFinalTranscript).toHaveBeenCalledWith(
      "Aaja office ma meeting thiyo.",
    );
    expect(callbacks.onStatusChange).toHaveBeenLastCalledWith("idle");
    expect(callbacks.onAudioLevel).toHaveBeenCalledWith(0.4);
  });

  it("prevents duplicate stop requests", async () => {
    const { provider, transcribe } = setup();
    await provider.start();

    const firstStop = provider.stop();
    const secondStop = provider.stop();
    await Promise.all([firstStop, secondStop]);

    expect(transcribe).toHaveBeenCalledOnce();
  });

  it("ignores a transcription result after cancellation", async () => {
    const { callbacks, provider } = setup();
    let resolveTranscription!: (result: {
      text: string;
      language: string;
    }) => void;
    const transcribe = vi.fn(
      () =>
        new Promise<{ text: string; language: string }>((resolve) => {
          resolveTranscription = resolve;
        }),
    );
    const staleProvider = new GroqWhisperProvider(callbacks, options, {
      createCapture: () =>
        ({
          start: vi.fn(async () => undefined),
          stop: vi.fn(
            async () => new Blob(["voice"], { type: "audio/webm" }),
          ),
          cancel: vi.fn(),
        }) as unknown as AudioCapture,
      transcribe,
      isSupported: () => true,
      setTimer: () => 1,
      clearTimer: vi.fn(),
    });

    await staleProvider.start();
    const stopPromise = staleProvider.stop();
    await vi.waitFor(() => expect(transcribe).toHaveBeenCalledOnce());
    staleProvider.cancel();
    resolveTranscription({ text: "Stale words", language: "en" });
    await stopPromise;

    expect(callbacks.onFinalTranscript).not.toHaveBeenCalled();
    provider.dispose();
  });

  it("reports microphone and transcription errors", async () => {
    const { callbacks } = setup();
    const microphoneProvider = new GroqWhisperProvider(callbacks, options, {
      createCapture: () =>
        ({
          start: vi.fn(async () => {
            throw new DOMException("Denied", "NotAllowedError");
          }),
          cancel: vi.fn(),
        }) as unknown as AudioCapture,
      isSupported: () => true,
    });
    await microphoneProvider.start();
    expect(callbacks.onError).toHaveBeenCalledWith(
      expect.stringContaining("blocked"),
    );

    const { callbacks: requestCallbacks, provider, transcribe } = setup();
    transcribe.mockRejectedValueOnce(new Error("Rate limit reached."));
    await provider.start();
    await provider.stop();
    expect(requestCallbacks.onError).toHaveBeenCalledWith(
      "Rate limit reached.",
    );
  });
});
