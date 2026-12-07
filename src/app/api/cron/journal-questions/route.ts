import { timingSafeEqual } from "node:crypto";
import {
  InsufficientJournalQuestionsError,
  selectTodayJournalQuestions,
} from "@/features/journal/server/daily-question-service";
import { journalApiError } from "@/features/journal/server/journal-api-response";
import { FINAL_JOURNAL_QUESTION } from "@/features/journal/constants";
import { prepareSharedQuestionVoices } from "@/features/journal/server/question-voice/journal-question-voice";

export const runtime = "nodejs"; //this endpoint will run on nodejs runtime
export const dynamic = "force-dynamic"; //this endpoint will recalculate the value everytime the user hits the endpoint, so it should be dynamic

function isAuthorized(request: Request, secret: string) {
  //check for the authentication
  const authorization = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  const authorizationBuffer = Buffer.from(authorization); //convert string to bytes for comparison using [timingSafeEqual](https://nodejs.org/api/crypto.html#cryptotimingsafeequalab) to avoid timing attacks
  const expectedBuffer = Buffer.from(expected);

  return (
    authorizationBuffer.length === expectedBuffer.length &&
    timingSafeEqual(authorizationBuffer, expectedBuffer) //avoids timeing attacks by comparing the two buffers in constant time, preventing attackers from inferring information based on response times
  );
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;

  if (!secret) {
    console.error("CRON_SECRET is not configured.");
    return journalApiError(
      "INTERNAL_ERROR",
      "The scheduled journal service is unavailable.",
      500,
    );
  }

  if (!isAuthorized(request, secret)) {
    return journalApiError("UNAUTHORIZED", "Unauthorized.", 401);
  }

  try {
    const result = await selectTodayJournalQuestions();
    await prepareSharedQuestionVoices([
      ...result.questions.map(({ question }) => question),
      FINAL_JOURNAL_QUESTION,
    ]);
    return Response.json(result);
  } catch (error) {
    if (error instanceof InsufficientJournalQuestionsError) {
      console.error("Daily journal questions are unavailable:", error.message);
      return journalApiError(
        "DAILY_QUESTIONS_UNAVAILABLE",
        "Today's journal is temporarily unavailable. Please try again later.",
        503,
      );
    }

    console.error("Failed to select today's journal questions:", error);
    return journalApiError(
      "INTERNAL_ERROR",
      "Failed to select today's journal questions.",
      500,
    );
  }
}
