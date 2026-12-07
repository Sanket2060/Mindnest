import { InsufficientJournalQuestionsError } from "@/features/journal/server/daily-question-service";
import {
  requireAuthSession,
  SessionRequiredError,
} from "@/features/auth/server/session";
import {
  JournalUserNotFoundError,
  startOrResumeJournal,
} from "@/features/journal/server/journal-service";
import { journalApiError } from "@/features/journal/server/journal-api-response";

export async function POST(request: Request) {
  try {
    const session = await requireAuthSession(request.headers);
    const result = await startOrResumeJournal(session.user.id);

    return Response.json(result, { status: result.resumed ? 200 : 201 });
  } catch (error) {
    if (error instanceof SessionRequiredError) {
      return journalApiError("UNAUTHORIZED", error.message, error.status);
    }

    if (error instanceof JournalUserNotFoundError) {
      return journalApiError("USER_NOT_FOUND", error.message, 404);
    }

    if (error instanceof InsufficientJournalQuestionsError) {
      console.error("Daily journal questions are unavailable:", error.message);
      return journalApiError(
        "DAILY_QUESTIONS_UNAVAILABLE",
        "Today's journal is temporarily unavailable. Please try again later.",
        503,
      );
    }

    console.error("Failed to start or resume journal:", error);
    return journalApiError(
      "INTERNAL_ERROR",
      "Failed to start or resume journal.",
      500,
    );
  }
}
