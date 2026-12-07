import { requireAuthSession } from "@/features/auth/server/session";
import { handleConversationApiError } from "@/features/chat/server/conversation-api-response";
import { ConversationOwnershipService } from "@/features/chat/server/conversation-ownership-service";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireAuthSession(request.headers);
    const { id } = await params;
    const conversation = await ConversationOwnershipService.get(
      session.user.id,
      id,
    );

    return Response.json(conversation);
  } catch (error) {
    return handleConversationApiError(error, "Failed to fetch conversation.");
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireAuthSession(request.headers);
    const { id } = await params;
    await ConversationOwnershipService.delete(session.user.id, id);

    return Response.json({ success: true });
  } catch (error) {
    return handleConversationApiError(error, "Failed to delete conversation.");
  }
}
