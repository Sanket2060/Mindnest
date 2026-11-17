import { InsufficientJournalQuestionsError } from "@/features/journal/server/daily-question-service";
import { TEMPORARY_CURRENT_USER_ID } from "@/features/journal/constants";
import {
  JournalUserNotFoundError,
  startOrResumeJournal,
} from "@/features/journal/server/journal-service";

export async function POST() {
  try {
    const result = await startOrResumeJournal(TEMPORARY_CURRENT_USER_ID);

    return Response.json(result, { status: result.resumed ? 200 : 201 });
  } catch (error) {
    if (error instanceof JournalUserNotFoundError) {
      return Response.json({ error: error.message }, { status: 404 });
    }

    if (error instanceof InsufficientJournalQuestionsError) {
      return Response.json({ error: error.message }, { status: 503 });
    }

    console.error("Failed to start or resume journal:", error);
    return Response.json(
      { error: "Failed to start or resume journal." },
      { status: 500 },
    );
  }
}
