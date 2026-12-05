import type {
  SpeechRecognitionProvider,
  SpeechRecognitionProviderCallbacks,
} from "@/features/journal/speech-recognition/provider-types";

type SpeechRecognitionResultLike = {
  isFinal: boolean;
  0: { transcript: string };
};

type SpeechRecognitionEventLike = {
  resultIndex?: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
};

type SpeechRecognitionErrorEventLike = {
  error?: string;
};

type SpeechRecognitionLike = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  abort?: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

function getConstructor() {
  if (typeof window === "undefined") return undefined;
  return window.SpeechRecognition ?? window.webkitSpeechRecognition;
}

function getErrorMessage(error?: string) {
  return error === "not-allowed" || error === "service-not-allowed"
    ? "Microphone access was blocked. Allow microphone permission or type your reflection instead."
    : "We couldn't hear you clearly. Check your microphone and try again.";
}

export class WebSpeechProvider implements SpeechRecognitionProvider {
  private recognition: SpeechRecognitionLike | null = null;

  constructor(
    private readonly callbacks: SpeechRecognitionProviderCallbacks,
  ) {}

  get isSupported() {
    return Boolean(getConstructor());
  }

  async start() {
    if (this.recognition) return;

    const Recognition = getConstructor();
    if (!Recognition) {
      this.callbacks.onError(
        "Voice input is not available in this browser. You can type your reflection instead.",
      );
      return;
    }

    const recognition = new Recognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event) => {
      let interimTranscript = "";
      const startIndex = event.resultIndex ?? 0;

      for (let index = startIndex; index < event.results.length; index += 1) {
        const transcript = event.results[index][0].transcript.trim();
        if (!transcript) continue;

        if (event.results[index].isFinal) {
          this.callbacks.onFinalTranscript(transcript);
        } else {
          interimTranscript = [interimTranscript, transcript]
            .filter(Boolean)
            .join(" ");
        }
      }

      this.callbacks.onInterimTranscript(interimTranscript);
    };

    recognition.onend = () => {
      if (this.recognition !== recognition) return;
      this.recognition = null;
      this.callbacks.onInterimTranscript("");
      this.callbacks.onStatusChange("idle");
    };

    recognition.onerror = (event) => {
      if (this.recognition === recognition) this.recognition = null;
      this.callbacks.onInterimTranscript("");
      this.callbacks.onError(getErrorMessage(event.error));
    };

    this.recognition = recognition;
    try {
      recognition.start();
      this.callbacks.onStatusChange("recording");
    } catch {
      this.detach(recognition);
      this.recognition = null;
      this.callbacks.onError(
        "We couldn't start the microphone. Please try again.",
      );
    }
  }

  async stop() {
    const recognition = this.recognition;
    if (!recognition) return;
    this.detach(recognition);
    this.recognition = null;
    recognition.stop();
    this.callbacks.onInterimTranscript("");
    this.callbacks.onStatusChange("idle");
  }

  cancel() {
    const recognition = this.recognition;
    if (!recognition) return;
    this.detach(recognition);
    this.recognition = null;
    if (recognition.abort) recognition.abort();
    else recognition.stop();
    this.callbacks.onInterimTranscript("");
    this.callbacks.onStatusChange("idle");
  }

  dispose() {
    this.cancel();
  }

  private detach(recognition: SpeechRecognitionLike) {
    recognition.onresult = null;
    recognition.onend = null;
    recognition.onerror = null;
  }
}

export const createWebSpeechProvider = (
  callbacks: SpeechRecognitionProviderCallbacks,
) => new WebSpeechProvider(callbacks);
