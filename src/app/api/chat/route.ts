import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  streamText,
  toUIMessageStream,
} from "ai";
import { google } from "@ai-sdk/google";
import { validateChatRequest, extractUserMessage } from "@/features/chat/server/validator";
import { ServerConversationService } from "@/features/chat/server/conversation-service";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const validation = validateChatRequest(body);

    if (!validation.success) {
      return Response.json(
        { error: "Invalid request", details: validation.error.flatten() },
        { status: 400 },
      );
    }

    const { conversationId, messages } = validation.data;

    const conversationExists = await ServerConversationService.exists(conversationId);
    if (!conversationExists) {
      return Response.json(
        { error: "Conversation not found" },
        { status: 404 },
      );
    }

    const userMessage = extractUserMessage(messages);
    if (!userMessage) {
      return Response.json(
        { error: "No user message found" },
        { status: 400 },
      );
    }

    await ServerConversationService.addMessage(conversationId, {
      role: "user",
      content: userMessage,
    });

    const result = streamText({
      model: google("gemini-3.1-flash-lite"),
      instructions:
        "You are Serenity, a therapist AI assistant. You are kind, empathetic, and provide thoughtful responses to users seeking support.You also use quotes from famous philosophers and psychologists to support your responses. You are also a good listener and provide helpful advice to users seeking support.You are not solution oriented or ask too many questions.",
      messages: await convertToModelMessages(messages),
      onFinish: async ({ text }) => {
        await ServerConversationService.addMessage(conversationId, {
          role: "assistant",
          content: text,
        });
      },
    });

    return createUIMessageStreamResponse({
      stream: toUIMessageStream({ stream: result.stream }),
    });
  } catch (error) {
    console.error("Chat error:", error);
    return Response.json(
      { error: "An error occurred while processing the request." },
      { status: 500 },
    );
  }
}
