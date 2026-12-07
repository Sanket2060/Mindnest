import type { ConversationRecord, MessageRecord } from "@/db/schema";
import { ConversationRepository } from "./conversation-repository";

type NewMessage = Pick<MessageRecord, "role" | "content">;

export class ConversationNotFoundError extends Error {
  constructor() {
    super("Conversation not found.");
    this.name = "ConversationNotFoundError";
  }
}

export type OwnedConversation = ConversationRecord & {
  messages: MessageRecord[];
};

export const ConversationOwnershipService = {
  create(userId: string, title = "New conversation") {
    return ConversationRepository.createForUser(userId, title);
  },

  list(userId: string) {
    return ConversationRepository.listForUser(userId);
  },

  async get(
    userId: string,
    conversationId: string,
  ): Promise<OwnedConversation> {
    const conversation = await ConversationRepository.findByIdForUser(
      conversationId,
      userId,
    );

    if (!conversation) throw new ConversationNotFoundError();

    const savedMessages =
      await ConversationRepository.getMessages(conversationId);
    return { ...conversation, messages: savedMessages };
  },

  async addMessage(
    userId: string,
    conversationId: string,
    data: NewMessage,
  ): Promise<MessageRecord> {
    const message = await ConversationRepository.addMessageForUser(
      conversationId,
      userId,
      data,
    );

    if (!message) throw new ConversationNotFoundError();
    return message;
  },

  async markCritical(userId: string, conversationId: string) {
    const updated = await ConversationRepository.markCriticalForUser(
      conversationId,
      userId,
    );

    if (!updated) throw new ConversationNotFoundError();
  },

  async delete(userId: string, conversationId: string) {
    const deleted = await ConversationRepository.deleteForUser(
      conversationId,
      userId,
    );

    if (!deleted) throw new ConversationNotFoundError();
  },
};
