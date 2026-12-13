import axios from "axios";
import type {
  JournalHistoryItem,
  JournalWorkflowSnapshot,
  JournalWorkflowStartResult,
} from "@/features/journal/types";
import type {
  CompleteJournalInput,
  SubmitJournalAnswerInput,
} from "@/features/journal/validation";
import { apiClient } from "@/lib/config/api-client";

export type JournalApiErrorCode =
  | "INVALID_REQUEST"
  | "USER_NOT_FOUND"
  | "JOURNAL_NOT_FOUND"
  | "JOURNAL_CONFLICT"
  | "DAILY_QUESTIONS_UNAVAILABLE"
  | "UNAUTHORIZED"
  | "RATE_LIMITED"
  | "INTERNAL_ERROR";

const JOURNAL_API_ERROR_CODES = new Set<JournalApiErrorCode>([
  "INVALID_REQUEST",
  "USER_NOT_FOUND",
  "JOURNAL_NOT_FOUND",
  "JOURNAL_CONFLICT",
  "DAILY_QUESTIONS_UNAVAILABLE",
  "UNAUTHORIZED",
  "RATE_LIMITED",
  "INTERNAL_ERROR",
]);

type JournalApiErrorResponse = {
  error: {
    code: JournalApiErrorCode;
    message: string;
    details?: unknown;
  };
};

export class JournalApiError extends Error {
  readonly code: JournalApiErrorCode;
  readonly status: number | null;
  readonly details?: unknown;

  constructor(
    message: string,
    options: {
      code: JournalApiErrorCode;
      status?: number;
      details?: unknown;
      cause?: unknown;
    },
  ) {
    super(message, { cause: options.cause });
    this.name = "JournalApiError";
    this.code = options.code;
    this.status = options.status ?? null;
    this.details = options.details;
  }
}

function isJournalApiErrorResponse(
  value: unknown,
): value is JournalApiErrorResponse {
  if (typeof value !== "object" || value === null || !("error" in value)) {
    return false;
  }

  const error = value.error;
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string" &&
    JOURNAL_API_ERROR_CODES.has(error.code as JournalApiErrorCode) &&
    "message" in error &&
    typeof error.message === "string"
  );
}

export function toJournalApiError(error: unknown): JournalApiError {
  if (error instanceof JournalApiError) {
    return error;
  }

  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    const data: unknown = error.response?.data;

    if (isJournalApiErrorResponse(data)) {
      return new JournalApiError(data.error.message, {
        code: data.error.code,
        status,
        details: data.error.details,
        cause: error,
      });
    }
  }

  return new JournalApiError(
    "We couldn't reach the journal service. Please try again.",
    {
      code: "INTERNAL_ERROR",
      cause: error,
    },
  );
}

async function journalRequest<T>(request: () => Promise<{ data: T }>) {
  try {
    const { data } = await request();
    return data;
  } catch (error) {
    throw toJournalApiError(error);
  }
}

export class JournalService {
  private static readonly BASE_PATH = "/api/journals";

  static startOrResume() {
    return journalRequest<JournalWorkflowStartResult>(() =>
      apiClient.post(`${this.BASE_PATH}/start`),
    );
  }

  static submitAnswer(journalId: string, input: SubmitJournalAnswerInput) {
    return journalRequest<JournalWorkflowSnapshot>(() =>
      apiClient.post(`${this.BASE_PATH}/${journalId}/answers`, input),
    );
  }

  static reviseAnswer(journalId: string, input: SubmitJournalAnswerInput) {
    return journalRequest<JournalWorkflowSnapshot>(() =>
      apiClient.patch(`${this.BASE_PATH}/${journalId}/answers`, input),
    );
  }

  static complete(journalId: string, input: CompleteJournalInput) {
    return journalRequest<JournalWorkflowSnapshot>(() =>
      apiClient.post(`${this.BASE_PATH}/${journalId}/complete`, input),
    );
  }

  static prepareAccountSave(journalId: string, input: CompleteJournalInput) {
    return journalRequest<{ journalId: string; prepared: true }>(() =>
      apiClient.post(`${this.BASE_PATH}/${journalId}/account-save`, input),
    );
  }

  static listHistory() {
    return journalRequest<{ history: JournalHistoryItem[] }>(() =>
      apiClient.get(`${this.BASE_PATH}/history`),
    );
  }

  static getCompleted(journalId: string) {
    return journalRequest<JournalWorkflowSnapshot>(() =>
      apiClient.get(`${this.BASE_PATH}/${journalId}`),
    );
  }
}
