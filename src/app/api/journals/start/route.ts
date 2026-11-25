import { InsufficientJournalQuestionsError } from "@/features/journal/server/daily-question-service";
import { TEMPORARY_CURRENT_USER_ID } from "@/features/journal/constants";
import {
  JournalUserNotFoundError,
  startOrResumeJournal,
} from "@/features/journal/server/journal-service";
import { journalApiError } from "@/features/journal/server/journal-api-response";

export async function POST() {
  try {
    const result = await startOrResumeJournal(TEMPORARY_CURRENT_USER_ID);

    return Response.json(result, { status: result.resumed ? 200 : 201 });
  } catch (error) {
    if (error instanceof JournalUserNotFoundError) {
      return journalApiError("USER_NOT_FOUND", error.message, 404);
    }

    if (error instanceof InsufficientJournalQuestionsError) {
      return journalApiError("DAILY_QUESTIONS_UNAVAILABLE", error.message, 503);
    }

    console.error("Failed to start or resume journal:", error);
    return journalApiError(
      "INTERNAL_ERROR",
      "Failed to start or resume journal.",
      500,
    );
  }
}
