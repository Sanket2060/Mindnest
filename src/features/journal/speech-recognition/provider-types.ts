export type SpeechRecognitionStatus =
  | "idle"
  | "recording"
  | "transcribing"
  | "error";

export type SpeechRecognitionProviderCallbacks = {
  onStatusChange: (status: SpeechRecognitionStatus) => void;
  onInterimTranscript: (transcript: string) => void;
  onFinalTranscript: (transcript: string) => void;
  onError: (message: string) => void;
  onAudioLevel?: (level: number) => void;
  onRecordingDurationChange?: (durationMs: number) => void;
};

export interface SpeechRecognitionProvider {
  readonly isSupported: boolean;
  start(): Promise<void>;
  stop(): Promise<void>;
  cancel(): void;
  dispose(): void;
}

export type SpeechRecognitionProviderFactory = (
  callbacks: SpeechRecognitionProviderCallbacks,
) => SpeechRecognitionProvider;
