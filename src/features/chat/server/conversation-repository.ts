import { and, asc, desc, eq } from "drizzle-orm";

import { db } from "@/db";
import { conversations, messages } from "@/db/schema";
import type { ConversationRecord, MessageRecord } from "@/db/schema";

type NewMessage = Pick<MessageRecord, "role" | "content">;

export const ConversationRepository = {
  async createForUser(
    userId: string,
    title: string,
  ): Promise<ConversationRecord> {
    const [conversation] = await db
      .insert(conversations)
      .values({ userId, title })
      .returning();

    if (!conversation) {
      throw new Error("Conversation could not be created.");
    }

    return conversation;
  },

  listForUser(userId: string): Promise<ConversationRecord[]> {
    return db
      .select()
      .from(conversations)
      .where(eq(conversations.userId, userId))
      .orderBy(desc(conversations.updatedAt));
  },

  transferForUser(
    anonymousUserId: string,
    registeredUserId: string,
  ): Promise<Array<{ id: string }>> {
    return db
      .update(conversations)
      .set({ userId: registeredUserId })
      .where(eq(conversations.userId, anonymousUserId))
      .returning({ id: conversations.id });
  },

  async findByIdForUser(
    conversationId: string,
    userId: string,
  ): Promise<ConversationRecord | null> {
    const [conversation] = await db
      .select()
      .from(conversations)
      .where(
        and(
          eq(conversations.id, conversationId),
          eq(conversations.userId, userId),
        ),
      )
      .limit(1);

    return conversation ?? null;
  },

  getMessages(conversationId: string): Promise<MessageRecord[]> {
    return db
      .select()
      .from(messages)
      .where(eq(messages.conversationId, conversationId))
      .orderBy(asc(messages.createdAt));
  },

  async addMessageForUser(
    conversationId: string,
    userId: string,
    data: NewMessage,
  ): Promise<MessageRecord | null> {
    const ownedConversation = await this.findByIdForUser(
      conversationId,
      userId,
    );

    if (!ownedConversation) return null;

    const [message] = await db
      .insert(messages)
      .values({ conversationId, ...data })
      .returning();

    if (message) {
      await db
        .update(conversations)
        .set({ updatedAt: new Date() })
        .where(
          and(
            eq(conversations.id, conversationId),
            eq(conversations.userId, userId),
          ),
        );
    }

    return message ?? null;
  },

  async markCriticalForUser(
    conversationId: string,
    userId: string,
  ): Promise<boolean> {
    const [conversation] = await db
      .update(conversations)
      .set({ status: "critical", updatedAt: new Date() })
      .where(
        and(
          eq(conversations.id, conversationId),
          eq(conversations.userId, userId),
        ),
      )
      .returning({ id: conversations.id });

    return Boolean(conversation);
  },

  async deleteForUser(
    conversationId: string,
    userId: string,
  ): Promise<boolean> {
    const [conversation] = await db
      .delete(conversations)
      .where(
        and(
          eq(conversations.id, conversationId),
          eq(conversations.userId, userId),
        ),
      )
      .returning({ id: conversations.id });

    return Boolean(conversation);
  },
};
