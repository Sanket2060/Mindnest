import {
  requireAuthSession,
  SessionRequiredError,
} from "@/features/auth/server/session";
import { journalApiError } from "@/features/journal/server/journal-api-response";
import {
  JournalAccountSaveConflictError,
  prepareJournalForAccountSave,
} from "@/features/journal/server/journal-account-save-service";
import { JournalNotFoundError } from "@/features/journal/server/journal-service";
import { completeJournalSchema } from "@/features/journal/validation";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireAuthSession(request.headers);

    if (session.user.isAnonymous !== true) {
      return journalApiError(
        "JOURNAL_CONFLICT",
        "This journal already has a registered account session.",
        409,
      );
    }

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

    const result = await prepareJournalForAccountSave(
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

    if (error instanceof JournalAccountSaveConflictError) {
      return journalApiError("JOURNAL_CONFLICT", error.message, 409);
    }

    console.error("Failed to prepare journal account save:", error);
    return journalApiError(
      "INTERNAL_ERROR",
      "Failed to prepare journal for account saving.",
      500,
    );
  }
}
