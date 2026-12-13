import {
  requireAuthSession,
  SessionRequiredError,
} from "@/features/auth/server/session";
import { JournalNotFoundError } from "@/features/journal/server/journal-service";
import { consumeJournalRateLimit } from "@/features/journal/server/journal-rate-limit";
import {
  JournalWorkflowConflictError,
  reviseJournalAnswer,
  submitJournalAnswer,
} from "@/features/journal/server/journal-workflow-service";
import { submitJournalAnswerSchema } from "@/features/journal/validation";
import { journalApiError } from "@/features/journal/server/journal-api-response";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireAuthSession(request.headers);
    const rateLimit = consumeJournalRateLimit({
      userId: session.user.id,
      isAnonymous: session.user.isAnonymous,
      operation: "adaptive-answer",
    });
    if (!rateLimit.allowed) {
      return Response.json(
        {
          error: {
            code: "RATE_LIMITED",
            message: "Please wait before submitting another reflection.",
          },
        },
        {
          status: 429,
          headers: {
            "Retry-After": rateLimit.retryAfterSeconds.toString(),
          },
        },
      );
    }
    const { id } = await params;
    const body = await request.json();
    const validation = submitJournalAnswerSchema.safeParse(body);

    if (!validation.success) {
      return journalApiError(
        "INVALID_REQUEST",
        "Invalid input.",
        400,
        validation.error.flatten(),
      );
    }

    const result = await submitJournalAnswer(
      session.user.id,
      id,
      validation.data,
    );

    return Response.json(result);
  } catch (error) {
    if (error instanceof SessionRequiredError) {
      return journalApiError("UNAUTHORIZED", error.message, error.status);
    }

    if (error instanceof SyntaxError) {
      return journalApiError("INVALID_REQUEST", "Invalid JSON body.", 400);
    }

    if (error instanceof JournalNotFoundError) {
      return journalApiError("JOURNAL_NOT_FOUND", error.message, 404);
    }

    if (error instanceof JournalWorkflowConflictError) {
      return journalApiError("JOURNAL_CONFLICT", error.message, 409);
    }

    console.error("Failed to submit journal answer:", error);
    return journalApiError(
      "INTERNAL_ERROR",
      "Failed to submit journal answer.",
      500,
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireAuthSession(request.headers);
    const rateLimit = consumeJournalRateLimit({
      userId: session.user.id,
      isAnonymous: session.user.isAnonymous,
      operation: "adaptive-answer",
    });
    if (!rateLimit.allowed) {
      return Response.json(
        {
          error: {
            code: "RATE_LIMITED",
            message: "Please wait before editing another reflection.",
          },
        },
        {
          status: 429,
          headers: { "Retry-After": rateLimit.retryAfterSeconds.toString() },
        },
      );
    }
    const { id } = await params;
    const validation = submitJournalAnswerSchema.safeParse(
      await request.json(),
    );
    if (!validation.success) {
      return journalApiError(
        "INVALID_REQUEST",
        "Invalid input.",
        400,
        validation.error.flatten(),
      );
    }
    return Response.json(
      await reviseJournalAnswer(session.user.id, id, validation.data),
    );
  } catch (error) {
    if (error instanceof SessionRequiredError)
      return journalApiError("UNAUTHORIZED", error.message, error.status);
    if (error instanceof SyntaxError)
      return journalApiError("INVALID_REQUEST", "Invalid JSON body.", 400);
    if (error instanceof JournalNotFoundError)
      return journalApiError("JOURNAL_NOT_FOUND", error.message, 404);
    if (error instanceof JournalWorkflowConflictError)
      return journalApiError("JOURNAL_CONFLICT", error.message, 409);
    console.error("Failed to revise journal answer:", error);
    return journalApiError(
      "INTERNAL_ERROR",
      "Failed to revise journal answer.",
      500,
    );
  }
}
