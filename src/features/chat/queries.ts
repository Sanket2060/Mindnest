import { queryOptions } from "@tanstack/react-query";
import { ConversationService } from "@/services/conversation";

export const getConversations = () => {
  return queryOptions({
    queryKey: ["conversations"],
    queryFn: () => ConversationService.getAll(),
  });
};

export const getConversation = (id: string | null) => {
  return queryOptions({
    queryKey: ["conversations", id],
    queryFn: () => ConversationService.getById(id!),
    enabled: !!id,
  });
};
