import {
  AudioCapture,
  getMicrophoneErrorMessage,
  isAudioCaptureSupported,
} from "@/features/journal/speech-recognition/audio/audio-capture";
import {
  transcribeWithGroq,
  type GroqTranscriptionOptions,
  type GroqTranscriptionResult,
} from "@/features/journal/speech-recognition/groq/groq-transcription-client";
import type {
  SpeechRecognitionProvider,
  SpeechRecognitionProviderCallbacks,
} from "@/features/journal/speech-recognition/provider-types";

type GroqWhisperProviderDependencies = {
  createCapture?: (onLevel: (level: number) => void) => AudioCapture;
  transcribe?: (
    audio: Blob,
    options: GroqTranscriptionOptions,
    signal?: AbortSignal,
  ) => Promise<GroqTranscriptionResult>;
  isSupported?: () => boolean;
  now?: () => number;
  setTimer?: (callback: () => void, delayMs: number) => number;
  clearTimer?: (timer: number) => void;
};

function isAbortError(error: unknown) {
  return error instanceof DOMException && error.name === "AbortError";
}

export class GroqWhisperProvider implements SpeechRecognitionProvider {
  private capture: AudioCapture | null = null;
  private abortController: AbortController | null = null;
  private recordingStartedAt: number | null = null;
  private recordingTimer: number | null = null;
  private stopPromise: Promise<void> | null = null;
  private generation = 0;

  constructor(
    private readonly callbacks: SpeechRecognitionProviderCallbacks,
    private readonly options: GroqTranscriptionOptions,
    private readonly dependencies: GroqWhisperProviderDependencies = {},
  ) {}

  get isSupported() {
    return (this.dependencies.isSupported ?? isAudioCaptureSupported)();
  }

  async start() {
    if (this.capture || this.stopPromise) return;

    const generation = ++this.generation;
    const capture = (
      this.dependencies.createCapture ??
      ((onLevel) => new AudioCapture({ onLevel }))
    )((level) => this.callbacks.onAudioLevel?.(level));
    this.capture = capture;

    try {
      await capture.start();
      if (generation !== this.generation) {
        capture.cancel();
        return;
      }

      this.recordingStartedAt = this.now();
      this.callbacks.onRecordingDurationChange?.(0);
      this.callbacks.onStatusChange("recording");
      this.recordingTimer = this.setTimer(() => {
        if (this.recordingStartedAt !== null) {
          this.callbacks.onRecordingDurationChange?.(
            this.now() - this.recordingStartedAt,
          );
        }
      }, 100);
    } catch (error) {
      if (this.capture === capture) this.capture = null;
      capture.cancel();
      this.callbacks.onError(getMicrophoneErrorMessage(error));
    }
  }

  async stop() {
    if (this.stopPromise) return this.stopPromise;
    const capture = this.capture;
    if (!capture) return;

    const generation = this.generation;
    this.capture = null;
    this.finishRecordingTimer();
    this.callbacks.onStatusChange("transcribing");
    const abortController = new AbortController();
    this.abortController = abortController;

    const request = capture
      .stop()
      .then((audio) =>
        (this.dependencies.transcribe ?? transcribeWithGroq)(
          audio,
          this.options,
          abortController.signal,
        ),
      )
      .then((result) => {
        if (generation !== this.generation) return;
        if (result.text) this.callbacks.onFinalTranscript(result.text);
        this.callbacks.onStatusChange("idle");
      })
      .catch((error: unknown) => {
        if (generation !== this.generation || isAbortError(error)) return;
        this.callbacks.onError(
          error instanceof Error
            ? error.message
            : "We couldn't transcribe this recording. Please try again.",
        );
      })
      .finally(() => {
        if (this.abortController === abortController) {
          this.abortController = null;
        }
        if (this.stopPromise === request) this.stopPromise = null;
      });

    this.stopPromise = request;
    return request;
  }

  cancel() {
    this.generation += 1;
    this.capture?.cancel();
    this.capture = null;
    this.abortController?.abort();
    this.abortController = null;
    this.stopPromise = null;
    this.finishRecordingTimer();
    this.callbacks.onAudioLevel?.(0);
    this.callbacks.onStatusChange("idle");
  }

  dispose() {
    this.cancel();
  }

  private now() {
    return (this.dependencies.now ?? (() => performance.now()))();
  }

  private setTimer(callback: () => void, delayMs: number) {
    return (
      this.dependencies.setTimer ??
      ((timerCallback, delay) => window.setInterval(timerCallback, delay))
    )(callback, delayMs);
  }

  private finishRecordingTimer() {
    if (this.recordingStartedAt !== null) {
      this.callbacks.onRecordingDurationChange?.(
        this.now() - this.recordingStartedAt,
      );
      this.recordingStartedAt = null;
    }
    if (this.recordingTimer !== null) {
      (
        this.dependencies.clearTimer ??
        ((timer) => window.clearInterval(timer))
      )(this.recordingTimer);
      this.recordingTimer = null;
    }
  }
}

export function createGroqWhisperProvider(
  options: GroqTranscriptionOptions,
) {
  return (callbacks: SpeechRecognitionProviderCallbacks) =>
    new GroqWhisperProvider(callbacks, options);
}
