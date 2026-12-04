import type { QuestionSpeechProviderFactory } from "@/features/journal/speech-synthesis/provider-types";
import { createGroqOrpheusQuestionSpeechProvider } from "@/features/journal/speech-synthesis/providers/groq-orpheus-provider";

export const createJournalQuestionSpeechProvider: QuestionSpeechProviderFactory =
  createGroqOrpheusQuestionSpeechProvider;
