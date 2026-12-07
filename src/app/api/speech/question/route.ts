import {
  GroqQuestionVoiceGenerator,
  QuestionVoiceGenerationError,
} from "@/features/journal/server/question-voice/groq-question-voice-generator";

const MAX_QUESTION_LENGTH = 500;

function errorResponse(message: string, status: number) {
  return Response.json({ error: message }, { status });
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
      operation: "question-speech",
    }),
    "Please wait before generating more question audio.",
  );
  if (limited) return limited;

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
    return errorResponse("Question text must be 500 characters or fewer.", 400);
  }

  try {
    const audio = await new GroqQuestionVoiceGenerator().generate(
      text.trim(),
      request.signal,
    );
    return new Response(audio, {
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
    if (error instanceof QuestionVoiceGenerationError) {
      console.error("Question voice generation failed:", {
        code: error.code,
        message: error.message,
      });
      return errorResponse(
        error.code === "rate_limited"
          ? "Natural voice is busy right now. Please try again shortly."
          : "The natural question voice is unavailable right now.",
        error.code === "rate_limited" ? 429 : 503,
      );
    }
    console.error("Groq question speech request failed:", error);
    return errorResponse(
      "The natural question voice is unavailable right now.",
      502,
    );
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
