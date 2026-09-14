import { apiClient } from "@/lib/config/api-client";
import type { Conversation, ConversationWithMessages } from "@/features/chat/types";

export class ConversationService {
  private static readonly BASE_PATH = "/api/conversations";

  static async getAll() {
    const { data } = await apiClient.get<Conversation[]>(this.BASE_PATH);
    return data;
  }

  static async getById(id: string) {
    const { data } = await apiClient.get<ConversationWithMessages>(
      `${this.BASE_PATH}/${id}`,
    );
    return data;
  }

  static async create(title?: string) {
    const { data } = await apiClient.post<Conversation>(this.BASE_PATH, {
      title,
    });
    return data;
  }

  static async delete(id: string) {
    const { data } = await apiClient.delete<{ success: boolean }>(
      `${this.BASE_PATH}/${id}`,
    );
    return data;
  }

  static async addMessage(
    conversationId: string,
    payload: { role: "user" | "assistant" | "system"; content: string },
  ) {
    const { data } = await apiClient.post(
      `${this.BASE_PATH}/${conversationId}/messages`,
      payload,
    );
    return data;
  }
}
