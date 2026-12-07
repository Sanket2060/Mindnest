import {
  requireAuthSession,
  SessionRequiredError,
} from "@/features/auth/server/session";
import { isJournalQuestionNumber } from "@/features/journal/constants";
import {
  consumeJournalRateLimit,
  journalRateLimitResponse,
} from "@/features/journal/server/journal-rate-limit";
import { JournalRepository } from "@/features/journal/server/journal-repository";
import { createQuestionVoiceService } from "@/features/journal/server/question-voice/default-question-voice-service";
import { QuestionVoiceGenerationError } from "@/features/journal/server/question-voice/groq-question-voice-generator";
import { questionVoiceScope } from "@/features/journal/server/question-voice/journal-question-voice";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function errorResponse(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string; number: string }> },
) {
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
      operation: "question-voice",
    }),
    "Please wait before requesting more question audio.",
  );
  if (limited) return limited;

  const { id, number: numberValue } = await params;
  const number = Number(numberValue);
  if (!isJournalQuestionNumber(number)) {
    return errorResponse("Journal question not found.", 404);
  }

  const journal = await JournalRepository.findByIdForUser(id, session.user.id);
  if (!journal) return errorResponse("Journal not found.", 404);

  const question = await JournalRepository.getAnswer(id, number);
  if (!question) return errorResponse("Journal question not found.", 404);

  try {
    const voice = await createQuestionVoiceService().read(
      question.questionText,
      questionVoiceScope(id, number),
    );
    if (!voice) {
      return errorResponse("The question voice is unavailable right now.", 503);
    }

    return new Response(voice.stream, {
      headers: {
        "Content-Type": voice.contentType,
        "Cache-Control": "private, max-age=86400",
        ETag: voice.etag,
      },
    });
  } catch (error) {
    if (error instanceof QuestionVoiceGenerationError) {
      const status = error.code === "rate_limited" ? 429 : 503;
      console.error("Journal question voice generation failed:", {
        code: error.code,
        message: error.message,
      });
      return errorResponse(
        error.code === "rate_limited"
          ? "Question voice is busy right now. Please try again shortly."
          : "The question voice is unavailable right now.",
        status,
      );
    }
    console.error("Failed to load journal question voice:", error);
    return errorResponse("The question voice is unavailable right now.", 503);
  }
}
