import { db } from "@/db";
import { conversations, messages } from "@/db/schema";
import { eq } from "drizzle-orm";
import { addMessageSchema } from "@/features/chat/validation";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;

    const [existing] = await db
      .select({ id: conversations.id })
      .from(conversations)
      .where(eq(conversations.id, id))
      .limit(1);

    if (!existing) {
      return Response.json(
        { error: "Conversation not found" },
        { status: 404 },
      );
    }

    const body = await req.json();
    const result = addMessageSchema.safeParse(body);

    if (!result.success) {
      return Response.json(
        { error: "Invalid input", details: result.error.flatten() },
        { status: 400 },
      );
    }

    const [message] = await db
      .insert(messages)
      .values({
        conversationId: id,
        role: result.data.role,
        content: result.data.content,
      })
      .returning();

    return Response.json(message);
  } catch (error) {
    console.error("Failed to add message:", error);
    return Response.json(
      { error: "Failed to add message" },
      { status: 500 },
    );
  }
}
