import {
  DEFAULT_GROQ_PROMPT,
  isGroqTranscriptionModel,
} from "@/features/journal/speech-recognition/groq/constants";
import { createGroqWhisperProvider } from "@/features/journal/speech-recognition/providers/groq-whisper-provider";
import type { SpeechRecognitionProviderFactory } from "@/features/journal/speech-recognition/provider-types";

const configuredModel = process.env.NEXT_PUBLIC_JOURNAL_SPEECH_MODEL;

export const JOURNAL_SPEECH_MODEL = isGroqTranscriptionModel(configuredModel)
  ? configuredModel
  : "whisper-large-v3-turbo";

export const createJournalSpeechProvider: SpeechRecognitionProviderFactory =
  createGroqWhisperProvider({
    model: JOURNAL_SPEECH_MODEL,
    language: "auto",
    prompt: DEFAULT_GROQ_PROMPT,
  });
