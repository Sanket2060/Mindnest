import { fetchQuestionSpeech } from "@/features/journal/speech-synthesis/question-speech-client";
import type {
  QuestionSpeechProvider,
  QuestionSpeechProviderCallbacks,
} from "@/features/journal/speech-synthesis/provider-types";

type AudioLike = Pick<
  HTMLAudioElement,
  "currentTime" | "onended" | "onerror" | "pause" | "play"
>;

type GroqOrpheusProviderDependencies = {
  fetchSpeech?: (
    text: string,
    signal?: AbortSignal,
    sourceUrl?: string,
  ) => Promise<Blob>;
  createAudio?: (url: string) => AudioLike;
  createObjectUrl?: (blob: Blob) => string;
  revokeObjectUrl?: (url: string) => void;
  isSupported?: () => boolean;
};

function isAbortError(error: unknown) {
  return error instanceof DOMException && error.name === "AbortError";
}

export class GroqOrpheusQuestionSpeechProvider
  implements QuestionSpeechProvider
{
  private audio: AudioLike | null = null;
  private audioUrl: string | null = null;
  private preparedText: string | null = null;
  private preparedSourceUrl: string | null = null;
  private request: AbortController | null = null;
  private generation = 0;

  constructor(
    private readonly callbacks: QuestionSpeechProviderCallbacks,
    private readonly dependencies: GroqOrpheusProviderDependencies = {},
  ) {}

  get isSupported() {
    return (
      this.dependencies.isSupported ??
      (() =>
        typeof Audio !== "undefined" &&
        typeof URL !== "undefined" &&
        typeof URL.createObjectURL === "function")
    )();
  }

  async prepare(text: string, sourceUrl?: string) {
    const normalizedText = text.trim();
    if (!normalizedText || !this.isSupported) return;

    if (
      this.audio &&
      this.preparedText === normalizedText &&
      this.preparedSourceUrl === (sourceUrl ?? null)
    ) {
      this.callbacks.onStatusChange("ready");
      return;
    }

    this.stop();
    this.releaseAudio();
    const generation = ++this.generation;
    const controller = new AbortController();
    this.request = controller;
    this.callbacks.onStatusChange("loading");

    try {
      const blob = await (
        this.dependencies.fetchSpeech ?? fetchQuestionSpeech
      )(normalizedText, controller.signal, sourceUrl);
      if (generation !== this.generation) return;

      const url = (
        this.dependencies.createObjectUrl ?? URL.createObjectURL
      )(blob);
      const audio = (this.dependencies.createAudio ?? ((src) => new Audio(src)))(
        url,
      );
      this.audio = audio;
      this.audioUrl = url;
      this.preparedText = normalizedText;
      this.preparedSourceUrl = sourceUrl ?? null;
      audio.onended = () => this.finish(audio);
      audio.onerror = () => {
        if (this.audio !== audio) return;
        this.releaseAudio();
        this.callbacks.onError(
          "The natural question voice could not be played. Please try again.",
        );
      };

      this.callbacks.onStatusChange("ready");
    } catch (error) {
      if (generation !== this.generation) return;
      if (isAbortError(error)) {
        this.callbacks.onStatusChange(this.audio ? "ready" : "idle");
        return;
      }
      this.releaseAudio();
      this.callbacks.onError(
        error instanceof Error
          ? error.message
          : "The natural question voice is unavailable right now.",
      );
    } finally {
      if (this.request === controller) this.request = null;
    }
  }

  async speak(text: string, sourceUrl?: string) {
    const normalizedText = text.trim();
    if (!normalizedText || !this.isSupported) return;

    if (
      !this.audio ||
      this.preparedText !== normalizedText ||
      this.preparedSourceUrl !== (sourceUrl ?? null)
    ) {
      await this.prepare(normalizedText, sourceUrl);
      return;
    }

    const audio = this.audio;
    try {
      // Invoke play before yielding so the browser can associate it with the
      // user's click and allow audio playback.
      const playback = audio.play();
      this.callbacks.onStatusChange("speaking");
      await playback;
    } catch (error) {
      if (this.audio !== audio) return;
      this.callbacks.onError(
        error instanceof DOMException && error.name === "NotAllowedError"
          ? "Tap Play question to start the voice."
          : "The natural question voice could not be played. Please try again.",
      );
    }
  }

  stop() {
    this.generation += 1;
    this.request?.abort();
    this.request = null;
    if (this.audio) {
      this.audio.pause();
      this.audio.currentTime = 0;
      this.callbacks.onStatusChange("ready");
    } else {
      this.callbacks.onStatusChange("idle");
    }
  }

  dispose() {
    this.generation += 1;
    this.request?.abort();
    this.request = null;
    this.releaseAudio();
    this.callbacks.onStatusChange("idle");
  }

  private finish(audio: AudioLike) {
    if (this.audio !== audio) return;
    audio.currentTime = 0;
    this.callbacks.onStatusChange("ready");
  }

  private releaseAudio() {
    if (this.audio) {
      this.audio.onended = null;
      this.audio.onerror = null;
      this.audio.pause();
      this.audio.currentTime = 0;
      this.audio = null;
    }
    if (this.audioUrl) {
      (this.dependencies.revokeObjectUrl ?? URL.revokeObjectURL)(this.audioUrl);
      this.audioUrl = null;
    }
    this.preparedText = null;
    this.preparedSourceUrl = null;
  }
}

export const createGroqOrpheusQuestionSpeechProvider = (
  callbacks: QuestionSpeechProviderCallbacks,
) => new GroqOrpheusQuestionSpeechProvider(callbacks);
