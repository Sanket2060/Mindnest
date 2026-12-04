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
  fetchSpeech?: (text: string, signal?: AbortSignal) => Promise<Blob>;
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

  async speak(text: string) {
    const normalizedText = text.trim();
    if (!normalizedText || !this.isSupported) return;

    this.stop();
    const generation = ++this.generation;
    const controller = new AbortController();
    this.request = controller;
    this.callbacks.onStatusChange("loading");

    try {
      const blob = await (
        this.dependencies.fetchSpeech ?? fetchQuestionSpeech
      )(normalizedText, controller.signal);
      if (generation !== this.generation) return;

      const url = (
        this.dependencies.createObjectUrl ?? URL.createObjectURL
      )(blob);
      const audio = (this.dependencies.createAudio ?? ((src) => new Audio(src)))(
        url,
      );
      this.audio = audio;
      this.audioUrl = url;
      audio.onended = () => this.finish(audio, "idle");
      audio.onerror = () => {
        if (this.audio !== audio) return;
        this.releaseAudio();
        this.callbacks.onError(
          "The natural question voice could not be played. Please try again.",
        );
      };

      await audio.play();
      if (generation !== this.generation) return;
      this.callbacks.onStatusChange("speaking");
    } catch (error) {
      if (generation !== this.generation || isAbortError(error)) return;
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

  stop() {
    this.generation += 1;
    this.request?.abort();
    this.request = null;
    this.releaseAudio();
    this.callbacks.onStatusChange("idle");
  }

  dispose() {
    this.stop();
  }

  private finish(audio: AudioLike, status: "idle") {
    if (this.audio !== audio) return;
    this.releaseAudio();
    this.callbacks.onStatusChange(status);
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
  }
}

export const createGroqOrpheusQuestionSpeechProvider = (
  callbacks: QuestionSpeechProviderCallbacks,
) => new GroqOrpheusQuestionSpeechProvider(callbacks);
