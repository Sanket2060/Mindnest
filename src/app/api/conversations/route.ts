import { requireAuthSession } from "@/features/auth/server/session";
import {
  conversationApiError,
  handleConversationApiError,
} from "@/features/chat/server/conversation-api-response";
import { ConversationOwnershipService } from "@/features/chat/server/conversation-ownership-service";
import { createConversationSchema } from "@/features/chat/validation";

export async function GET(request: Request) {
  try {
    const session = await requireAuthSession(request.headers);
    const allConversations = await ConversationOwnershipService.list(
      session.user.id,
    );

    return Response.json(allConversations);
  } catch (error) {
    return handleConversationApiError(error, "Failed to fetch conversations.");
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireAuthSession(request.headers);
    const body = await request.json();
    const result = createConversationSchema.safeParse(body);

    if (!result.success) {
      return conversationApiError(
        "INVALID_REQUEST",
        "Invalid input.",
        400,
        result.error.flatten(),
      );
    }

    const conversation = await ConversationOwnershipService.create(
      session.user.id,
      result.data.title,
    );

    return Response.json(conversation, { status: 201 });
  } catch (error) {
    return handleConversationApiError(error, "Failed to create conversation.");
  }
}
