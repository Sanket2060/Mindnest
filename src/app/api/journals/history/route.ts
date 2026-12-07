import {
  RegisteredAccountRequiredError,
  requireRegisteredSession,
  SessionRequiredError,
} from "@/features/auth/server/session";
import { journalApiError } from "@/features/journal/server/journal-api-response";
import { listJournalHistory } from "@/features/journal/server/journal-history-service";

export async function GET(request: Request) {
  try {
    const session = await requireRegisteredSession(request.headers);
    const history = await listJournalHistory(session.user.id);

    return Response.json({ history });
  } catch (error) {
    if (error instanceof SessionRequiredError) {
      return journalApiError("UNAUTHORIZED", error.message, error.status);
    }

    if (error instanceof RegisteredAccountRequiredError) {
      return journalApiError("UNAUTHORIZED", error.message, error.status);
    }

    console.error("Failed to load journal history:", error);
    return journalApiError("INTERNAL_ERROR", "Failed to load history.", 500);
  }
}
