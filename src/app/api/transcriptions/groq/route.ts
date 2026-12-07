import {
  GROQ_MAX_AUDIO_BYTES,
  isGroqTranscriptionModel,
} from "@/features/journal/speech-recognition/groq/constants";

const GROQ_TRANSCRIPTION_URL =
  "https://api.groq.com/openai/v1/audio/transcriptions";
const SUPPORTED_LANGUAGES = new Set(["auto", "ne", "en"]);
const SUPPORTED_AUDIO_TYPES = new Set([
  "audio/flac",
  "audio/m4a",
  "audio/mp4",
  "audio/mpeg",
  "audio/ogg",
  "audio/wav",
  "audio/webm",
  "video/mp4",
]);

function errorResponse(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

const TRANSCRIPTION_UNAVAILABLE_MESSAGE =
  "Transcription is temporarily unavailable. Please try again later.";

function getGroqError(payload: unknown) {
  if (!payload || typeof payload !== "object") return null;
  const error = "error" in payload ? payload.error : null;
  if (typeof error === "string") return error;
  if (error && typeof error === "object" && "message" in error) {
    return typeof error.message === "string" ? error.message : null;
  }
  return null;
}

export async function POST(request: Request) {
  let session: Awaited<ReturnType<typeof requireAuthSession>>;
  try {
    session = await requireAuthSession(request.headers);
  } catch (error) {
    if (error instanceof SessionRequiredError) {
      return errorResponse(error.message, error.status);
    }
    return errorResponse("The journal session could not be verified.", 503);
  }

  const limited = journalRateLimitResponse(
    consumeJournalRateLimit({
      userId: session.user.id,
      isAnonymous: session.user.isAnonymous,
      operation: "transcription",
    }),
    "Please wait before transcribing another recording.",
  );
  if (limited) return limited;

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    console.error("Groq transcription is not configured: GROQ_API_KEY is missing.");
    return errorResponse(TRANSCRIPTION_UNAVAILABLE_MESSAGE, 503);
  }

  let input: FormData;
  try {
    input = await request.formData();
  } catch {
    return errorResponse("The transcription request is invalid.", 400);
  }

  const file = input.get("file");
  const model = input.get("model");
  const language = input.get("language") ?? "auto";
  const prompt = input.get("prompt") ?? "";

  if (!(file instanceof File) || file.size === 0) {
    return errorResponse("Choose a non-empty audio file.", 400);
  }
  if (file.size > GROQ_MAX_AUDIO_BYTES) {
    return errorResponse(
      "Audio files must be 25 MB or smaller for this test.",
      413,
    );
  }
  const audioType = file.type.toLowerCase().split(";", 1)[0];
  if (audioType && !SUPPORTED_AUDIO_TYPES.has(audioType)) {
    return errorResponse("Choose a supported audio recording.", 415);
  }
  if (!isGroqTranscriptionModel(model)) {
    return errorResponse("Choose a supported Groq Whisper model.", 400);
  }
  if (typeof language !== "string" || !SUPPORTED_LANGUAGES.has(language)) {
    return errorResponse("Choose a supported transcription language.", 400);
  }
  if (typeof prompt !== "string" || prompt.length > 1_000) {
    return errorResponse(
      "The optional prompt must be 1,000 characters or fewer.",
      400,
    );
  }

  const body = new FormData();
  body.append("file", file, file.name);
  body.append("model", model);
  body.append("temperature", "0");
  body.append("response_format", "verbose_json");
  if (language !== "auto") body.append("language", language);
  if (prompt.trim()) body.append("prompt", prompt.trim());

  try {
    const response = await fetch(GROQ_TRANSCRIPTION_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body,
      cache: "no-store",
    });
    const payload: unknown = await response.json().catch(() => null);

    if (!response.ok) {
      console.error("Groq transcription request was rejected:", {
        status: response.status,
        providerMessage: getGroqError(payload),
      });
      if (response.status === 429) {
        return errorResponse(
          "Transcription is busy right now. Please try again shortly.",
          429,
        );
      }
      if (response.status >= 400 && response.status < 500) {
        return errorResponse(
          "This audio could not be transcribed. Try another recording.",
          400,
        );
      }
      return errorResponse(TRANSCRIPTION_UNAVAILABLE_MESSAGE, 502);
    }

    if (!payload || typeof payload !== "object" || !("text" in payload)) {
      return errorResponse(
        TRANSCRIPTION_UNAVAILABLE_MESSAGE,
        502,
      );
    }

    return Response.json({
      text: typeof payload.text === "string" ? payload.text : "",
      language:
        "language" in payload && typeof payload.language === "string"
          ? payload.language
          : null,
    });
  } catch (error) {
    console.error("Groq transcription request failed:", error);
    return errorResponse(TRANSCRIPTION_UNAVAILABLE_MESSAGE, 502);
  }
}
import {
  requireAuthSession,
  SessionRequiredError,
} from "@/features/auth/server/session";
import {
  consumeJournalRateLimit,
  journalRateLimitResponse,
} from "@/features/journal/server/journal-rate-limit";
