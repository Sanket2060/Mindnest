export type QuestionSpeechStatus =
  | "idle"
  | "loading"
  | "ready"
  | "speaking"
  | "error";

export type QuestionSpeechProviderCallbacks = {
  onStatusChange: (status: QuestionSpeechStatus) => void;
  onError: (message: string) => void;
};

export interface QuestionSpeechProvider {
  readonly isSupported: boolean;
  prepare(text: string, sourceUrl?: string): Promise<void>;
  speak(text: string, sourceUrl?: string): Promise<void>;
  stop(): void;
  dispose(): void;
}

export type QuestionSpeechProviderFactory = (
  callbacks: QuestionSpeechProviderCallbacks,
) => QuestionSpeechProvider;
