import { requireAuthSession } from "@/features/auth/server/session";
import {
  conversationApiError,
  handleConversationApiError,
} from "@/features/chat/server/conversation-api-response";
import { ConversationOwnershipService } from "@/features/chat/server/conversation-ownership-service";
import { addMessageSchema } from "@/features/chat/validation";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireAuthSession(req.headers);
    const { id } = await params;
    const body = await req.json();
    const result = addMessageSchema.safeParse(body);

    if (!result.success) {
      return conversationApiError(
        "INVALID_REQUEST",
        "Invalid input.",
        400,
        result.error.flatten(),
      );
    }

    const message = await ConversationOwnershipService.addMessage(
      session.user.id,
      id,
      result.data,
    );

    return Response.json(message, { status: 201 });
  } catch (error) {
    return handleConversationApiError(error, "Failed to add message.");
  }
}
