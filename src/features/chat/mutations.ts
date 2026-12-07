import { mutationOptions } from "@tanstack/react-query";
import { ensureAppSession } from "@/features/auth/client/ensure-app-session";
import { ConversationService } from "@/services/conversation";

export const createConversation = () => {
  return mutationOptions({
    mutationKey: ["conversations", "create"],
    mutationFn: async (title?: string) => {
      await ensureAppSession();
      return ConversationService.create(title);
    },
  });
};

export const deleteConversation = () => {
  return mutationOptions({
    mutationKey: ["conversations", "delete"],
    mutationFn: (id: string) => ConversationService.delete(id),
  });
};

export const addMessage = () => {
  return mutationOptions({
    mutationKey: ["messages", "add"],
    mutationFn: ({
      conversationId,
      role,
      content,
    }: {
      conversationId: string;
      role: "user" | "assistant" | "system";
      content: string;
    }) => ConversationService.addMessage(conversationId, { role, content }),
  });
};
