import {
  RegisteredAccountRequiredError,
  requireRegisteredSession,
  SessionRequiredError,
} from "@/features/auth/server/session";
import {
  completeJournal,
  JournalCompletionConflictError,
} from "@/features/journal/server/journal-completion-service";
import { JournalNotFoundError } from "@/features/journal/server/journal-service";
import { completeJournalSchema } from "@/features/journal/validation";
import { journalApiError } from "@/features/journal/server/journal-api-response";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireRegisteredSession(request.headers);
    const { id } = await params;
    const body = await request.json();
    const validation = completeJournalSchema.safeParse(body);

    if (!validation.success) {
      return journalApiError(
        "INVALID_REQUEST",
        "Invalid input.",
        400,
        validation.error.flatten(),
      );
    }

    const result = await completeJournal(session.user.id, id, validation.data);

    return Response.json(result);
  } catch (error) {
    if (error instanceof SessionRequiredError) {
      return journalApiError("UNAUTHORIZED", error.message, error.status);
    }

    if (error instanceof RegisteredAccountRequiredError) {
      return journalApiError("UNAUTHORIZED", error.message, error.status);
    }

    if (error instanceof SyntaxError) {
      return journalApiError("INVALID_REQUEST", "Invalid JSON body.", 400);
    }

    if (error instanceof JournalNotFoundError) {
      return journalApiError("JOURNAL_NOT_FOUND", error.message, 404);
    }

    if (error instanceof JournalCompletionConflictError) {
      return journalApiError("JOURNAL_CONFLICT", error.message, 409);
    }

    console.error("Failed to complete journal:", error);
    return journalApiError(
      "INTERNAL_ERROR",
      "Failed to complete journal.",
      500,
    );
  }
}
