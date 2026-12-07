import { SessionRequiredError } from "@/features/auth/server/session";
import { ConversationNotFoundError } from "./conversation-ownership-service";

type ConversationApiErrorCode =
  | "UNAUTHORIZED"
  | "CONVERSATION_NOT_FOUND"
  | "INVALID_REQUEST"
  | "INTERNAL_ERROR";

export function conversationApiError(
  code: ConversationApiErrorCode,
  message: string,
  status: number,
  details?: unknown,
) {
  return Response.json(
    { error: { code, message, ...(details === undefined ? {} : { details }) } },
    { status },
  );
}

export function handleConversationApiError(
  error: unknown,
  fallbackMessage: string,
) {
  if (error instanceof SessionRequiredError) {
    return conversationApiError("UNAUTHORIZED", error.message, error.status);
  }

  if (error instanceof ConversationNotFoundError) {
    return conversationApiError("CONVERSATION_NOT_FOUND", error.message, 404);
  }

  if (error instanceof SyntaxError) {
    return conversationApiError("INVALID_REQUEST", "Invalid JSON body.", 400);
  }

  console.error(fallbackMessage, error);
  return conversationApiError("INTERNAL_ERROR", fallbackMessage, 500);
}
