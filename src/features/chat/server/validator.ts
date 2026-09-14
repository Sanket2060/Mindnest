import { chatRequestSchema } from "@/features/chat/validation";

export type ChatRequest = {
  conversationId: string;
  messages: { role: "user" | "assistant" | "system"; parts: { type: "text"; text: string }[] }[];
};

export function validateChatRequest(body: unknown) {
  return chatRequestSchema.safeParse(body);
}

export function extractUserMessage(messages: ChatRequest["messages"]): string | null {
  const lastUserMessage = [...messages].reverse().find((m) => m.role === "user");
  if (!lastUserMessage) return null;

  return lastUserMessage.parts
    .filter((p) => p.type === "text")
    .map((p) => p.text)
    .join("");
}
