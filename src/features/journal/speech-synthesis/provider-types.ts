export type QuestionSpeechStatus =
  | "idle"
  | "loading"
  | "speaking"
  | "error";

export type QuestionSpeechProviderCallbacks = {
  onStatusChange: (status: QuestionSpeechStatus) => void;
  onError: (message: string) => void;
};

export interface QuestionSpeechProvider {
  readonly isSupported: boolean;
  speak(text: string): Promise<void>;
  stop(): void;
  dispose(): void;
}

export type QuestionSpeechProviderFactory = (
  callbacks: QuestionSpeechProviderCallbacks,
) => QuestionSpeechProvider;
