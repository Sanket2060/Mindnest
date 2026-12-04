import type {
  QuestionVoiceDescriptor,
  QuestionVoiceGenerator,
} from "./types";

const GROQ_SPEECH_URL = "https://api.groq.com/openai/v1/audio/speech";
const DEFAULT_MODEL = "canopylabs/orpheus-v1-english";
const DEFAULT_VOICE = "autumn";
const GROQ_TTS_VOICES = new Set([
  "autumn",
  "diana",
  "hannah",
  "austin",
  "daniel",
  "troy",
]);

export class QuestionVoiceGenerationError extends Error {
  constructor(
    message: string,
    readonly code:
      | "not_configured"
      | "model_terms_required"
      | "rate_limited"
      | "provider_error",
  ) {
    super(message);
    this.name = "QuestionVoiceGenerationError";
  }
}

function groqErrorCode(payload: unknown) {
  if (!payload || typeof payload !== "object" || !("error" in payload)) {
    return null;
  }
  const error = payload.error;
  if (!error || typeof error !== "object" || !("code" in error)) return null;
  return typeof error.code === "string" ? error.code : null;
}

function selectedVoice() {
  const configured = process.env.GROQ_TTS_VOICE?.toLowerCase();
  return configured && GROQ_TTS_VOICES.has(configured)
    ? configured
    : DEFAULT_VOICE;
}

export class GroqQuestionVoiceGenerator implements QuestionVoiceGenerator {
  readonly descriptor: QuestionVoiceDescriptor;

  constructor(
    private readonly apiKey = process.env.GROQ_API_KEY,
    private readonly request: typeof fetch = fetch,
  ) {
    this.descriptor = {
      provider: "groq",
      model: process.env.GROQ_TTS_MODEL || DEFAULT_MODEL,
      voice: selectedVoice(),
      format: "wav",
      contentType: "audio/wav",
    };
  }

  async generate(text: string, signal?: AbortSignal) {
    if (!this.apiKey) {
      throw new QuestionVoiceGenerationError(
        "Natural question audio is not configured.",
        "not_configured",
      );
    }

    const response = await this.request(GROQ_SPEECH_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: this.descriptor.model,
        voice: this.descriptor.voice,
        input: text,
        response_format: this.descriptor.format,
      }),
      cache: "no-store",
      signal,
    });

    if (!response.ok) {
      const payload: unknown = await response.json().catch(() => null);
      if (groqErrorCode(payload) === "model_terms_required") {
        throw new QuestionVoiceGenerationError(
          "Natural voice needs one-time activation in the Groq console.",
          "model_terms_required",
        );
      }
      if (response.status === 429) {
        throw new QuestionVoiceGenerationError(
          "Natural voice is busy right now. Please try again shortly.",
          "rate_limited",
        );
      }
      throw new QuestionVoiceGenerationError(
        "The natural question voice is unavailable right now.",
        "provider_error",
      );
    }

    return response.arrayBuffer();
  }
}
