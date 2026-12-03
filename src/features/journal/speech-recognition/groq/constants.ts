export const GROQ_TRANSCRIPTION_MODELS = [
  {
    id: "whisper-large-v3",
    label: "Whisper Large V3",
    description: "Best accuracy for multilingual transcription.",
  },
  {
    id: "whisper-large-v3-turbo",
    label: "Whisper Large V3 Turbo",
    description:
      "Faster and more cost-efficient, with a small accuracy trade-off.",
  },
] as const;

export const DEFAULT_GROQ_PROMPT =
  "Ke cha sathiharu? Aaja mero din ramailo bhayo. Aaja office ma meeting thiyo. Kasto chaldai cha jiwan?";

export const GROQ_TRANSCRIPTION_ROUTE = "/api/transcriptions/groq";
export const GROQ_MAX_AUDIO_BYTES = 25 * 1024 * 1024;

export type GroqTranscriptionModel =
  (typeof GROQ_TRANSCRIPTION_MODELS)[number]["id"];

export function isGroqTranscriptionModel(
  value: unknown,
): value is GroqTranscriptionModel {
  return GROQ_TRANSCRIPTION_MODELS.some((model) => model.id === value);
}
