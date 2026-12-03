import { DEFAULT_GROQ_PROMPT } from "@/features/journal/speech-recognition/groq/constants";
import { createGroqWhisperProvider } from "@/features/journal/speech-recognition/providers/groq-whisper-provider";
import type { SpeechRecognitionProviderFactory } from "@/features/journal/speech-recognition/provider-types";

export const createJournalSpeechProvider: SpeechRecognitionProviderFactory =
  createGroqWhisperProvider({
    model: "whisper-large-v3-turbo",
    language: "auto",
    prompt: DEFAULT_GROQ_PROMPT,
  });
