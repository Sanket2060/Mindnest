export type JournalApiErrorCode =
  | "INVALID_REQUEST"
  | "USER_NOT_FOUND"
  | "JOURNAL_NOT_FOUND"
  | "JOURNAL_CONFLICT"
  | "DAILY_QUESTIONS_UNAVAILABLE"
  | "UNAUTHORIZED"
  | "RATE_LIMITED"
  | "CRON_NOT_CONFIGURED"
  | "INTERNAL_ERROR";

export function journalApiError(
  code: JournalApiErrorCode,
  message: string,
  status: number,
  details?: unknown,
) {
  return Response.json(
    {
      error: {
        code,
        message,
        ...(details === undefined ? {} : { details }),
      },
    },
    { status },
  );
}
