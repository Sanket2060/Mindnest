const GROQ_SPEECH_URL = "https://api.groq.com/openai/v1/audio/speech";
const GROQ_TTS_MODEL = "canopylabs/orpheus-v1-english";
const GROQ_TTS_VOICES = new Set([
  "autumn",
  "diana",
  "hannah",
  "austin",
  "daniel",
  "troy",
]);
const MAX_QUESTION_LENGTH = 200;

function errorResponse(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

function getGroqErrorCode(payload: unknown) {
  if (!payload || typeof payload !== "object" || !("error" in payload)) {
    return null;
  }
  const error = payload.error;
  if (!error || typeof error !== "object" || !("code" in error)) return null;
  return typeof error.code === "string" ? error.code : null;
}

function selectedVoice() {
  const configuredVoice = process.env.GROQ_TTS_VOICE?.toLowerCase();
  return configuredVoice && GROQ_TTS_VOICES.has(configuredVoice)
    ? configuredVoice
    : "autumn";
}

export async function POST(request: Request) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return errorResponse("Natural question audio is not configured.", 503);
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return errorResponse("The question audio request is invalid.", 400);
  }

  const text =
    payload && typeof payload === "object" && "text" in payload
      ? payload.text
      : null;
  if (typeof text !== "string" || !text.trim()) {
    return errorResponse("Question text is required.", 400);
  }
  if (text.trim().length > MAX_QUESTION_LENGTH) {
    return errorResponse("Question text must be 200 characters or fewer.", 400);
  }

  try {
    const response = await fetch(GROQ_SPEECH_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: GROQ_TTS_MODEL,
        voice: selectedVoice(),
        input: text.trim(),
        response_format: "wav",
      }),
      cache: "no-store",
      signal: request.signal,
    });

    if (!response.ok) {
      const payload: unknown = await response.json().catch(() => null);
      if (getGroqErrorCode(payload) === "model_terms_required") {
        return errorResponse(
          "Natural voice needs one-time activation in the Groq console.",
          503,
        );
      }
      console.error("Groq question speech failed:", response.status);
      return errorResponse(
        "The natural question voice is unavailable right now.",
        response.status === 429 ? 429 : 502,
      );
    }

    return new Response(await response.arrayBuffer(), {
      status: 200,
      headers: {
        "Content-Type": "audio/wav",
        "Cache-Control": "private, max-age=86400",
      },
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      return errorResponse("Question audio was cancelled.", 499);
    }
    console.error("Groq question speech request failed:", error);
    return errorResponse(
      "The natural question voice is unavailable right now.",
      502,
    );
  }
}
