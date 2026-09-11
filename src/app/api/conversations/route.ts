import { db } from "@/db";
import { conversations } from "@/db/schema";
import { desc } from "drizzle-orm";
import { createConversationSchema } from "@/features/chat/validation";

export async function GET() {
  try {
    const allConversations = await db
      .select()
      .from(conversations)
      .orderBy(desc(conversations.createdAt));

    return Response.json(allConversations);
  } catch (error) {
    console.error("Failed to fetch conversations:", error);
    return Response.json(
      { error: "Failed to fetch conversations" },
      { status: 500 },
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const result = createConversationSchema.safeParse(body);

    if (!result.success) {
      return Response.json(
        { error: "Invalid input", details: result.error.flatten() },
        { status: 400 },
      );
    }

    const [conversation] = await db
      .insert(conversations)
      .values({
        title: result.data.title || "New conversation",
        userId: "00000000-0000-0000-0000-000000000000",
      })
      .returning();

    return Response.json(conversation);
  } catch (error) {
    console.error("Failed to create conversation:", error);
    return Response.json(
      { error: "Failed to create conversation" },
      { status: 500 },
    );
  }
}
