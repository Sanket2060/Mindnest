import {
  RegisteredAccountRequiredError,
  requireRegisteredSession,
  SessionRequiredError,
} from "@/features/auth/server/session";
import { journalApiError } from "@/features/journal/server/journal-api-response";
import { getCompletedJournal } from "@/features/journal/server/journal-history-service";
import { JournalNotFoundError } from "@/features/journal/server/journal-service";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireRegisteredSession(request.headers);
    const { id } = await params;
    const journal = await getCompletedJournal(session.user.id, id);

    return Response.json(journal);
  } catch (error) {
    if (error instanceof SessionRequiredError) {
      return journalApiError("UNAUTHORIZED", error.message, error.status);
    }

    if (error instanceof RegisteredAccountRequiredError) {
      return journalApiError("UNAUTHORIZED", error.message, error.status);
    }

    if (error instanceof JournalNotFoundError) {
      return journalApiError("JOURNAL_NOT_FOUND", error.message, 404);
    }

    console.error("Failed to load completed journal:", error);
    return journalApiError("INTERNAL_ERROR", "Failed to load journal.", 500);
  }
}
