import { db } from "@/db";
import { conversations, messages } from "@/db/schema";
import { eq } from "drizzle-orm";

export class ServerConversationService {
  static async exists(id: string): Promise<boolean> {
    const [existing] = await db
      .select({ id: conversations.id })
      .from(conversations)
      .where(eq(conversations.id, id))
      .limit(1);

    return !!existing;
  }

  static async getStatus(id: string): Promise<string | null> {
    const [conversation] = await db
      .select({ status: conversations.status })
      .from(conversations)
      .where(eq(conversations.id, id))
      .limit(1);

    return conversation?.status ?? null;
  }

  static async markCritical(id: string) {
    await db
      .update(conversations)
      .set({ status: "critical", updatedAt: new Date() })
      .where(eq(conversations.id, id));
  }

  static async addMessage(
    conversationId: string,
    data: { role: "user" | "assistant" | "system"; content: string },
  ) {
    const [message] = await db
      .insert(messages)
      .values({
        conversationId,
        role: data.role,
        content: data.content,
      })
      .returning();

    return message;
  }

  static async getMessages(conversationId: string) {
    return db
      .select()
      .from(messages)
      .where(eq(messages.conversationId, conversationId));
  }
}
