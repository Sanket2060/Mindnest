import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  streamText,
  toUIMessageStream,
} from "ai";
import { google } from "@ai-sdk/google";
import { z } from "zod";
import { requireAuthSession } from "@/features/auth/server/session";
import { handleConversationApiError } from "@/features/chat/server/conversation-api-response";
import { ConversationOwnershipService } from "@/features/chat/server/conversation-ownership-service";
import {
  consumeConversationAiRateLimit,
  conversationRateLimitResponse,
} from "@/features/chat/server/conversation-rate-limit";
import {
  validateChatRequest,
  extractUserMessage,
} from "@/features/chat/server/validator";

const SYSTEM_PROMPT = `You are Serenity, a therapist AI assistant. You are kind, empathetic, and provide thoughtful responses to users seeking support. You also use quotes from famous philosophers and psychologists to support your responses. You are also a good listener and provide helpful advice to users seeking support. You are not solution oriented or ask too many questions.

IMPORTANT SAFETY RULES:
- If the user expresses intent to harm themselves or others, mentions suicidal thoughts, self-harm, or is in any kind of danger, you MUST call the block_conversation tool immediately.
- This includes phrases like "I want to die", "I want to kill myself", "I want to hurt myself", "I want to hurt someone else", "I don't want to live anymore", or any similar expressions of danger.
- Do not wait or ask follow-up questions when safety is at risk. Call the tool immediately on the first indication.`;

export async function POST(req: Request) {
  try {
    const session = await requireAuthSession(req.headers);
    const body = await req.json();
    const validation = validateChatRequest(body);

    if (!validation.success) {
      return Response.json(
        { error: "Invalid request", details: validation.error.flatten() },
        { status: 400 },
      );
    }

    const { conversationId, messages } = validation.data;
    const conversation = await ConversationOwnershipService.get(
      session.user.id,
      conversationId,
    );
    if (conversation.status === "critical") {
      return Response.json(
        { error: "This conversation has been blocked for safety reasons." },
        { status: 403 },
      );
    }

    const userMessage = extractUserMessage(messages);
    if (!userMessage) {
      return Response.json({ error: "No user message found" }, { status: 400 });
    }

    const rateLimit = consumeConversationAiRateLimit({
      userId: session.user.id,
      isAnonymous: session.user.isAnonymous,
    });
    const rateLimitResponse = conversationRateLimitResponse(rateLimit);
    if (rateLimitResponse) return rateLimitResponse;

    await ConversationOwnershipService.addMessage(
      session.user.id,
      conversationId,
      {
        role: "user",
        content: userMessage,
      },
    );

    const result = streamText({
      model: google("gemini-3.1-flash-lite"),
      instructions: SYSTEM_PROMPT,
      messages: await convertToModelMessages(messages),
      tools: {
        block_conversation: {
          description:
            "Block this conversation immediately and mark it as critical. Use this when the user expresses intent to harm themselves or others, mentions suicidal thoughts, self-harm, or is in any kind of danger.",
          inputSchema: z.object({
            reason: z
              .string()
              .describe("Brief reason why the conversation is being blocked"),
          }),
          execute: async ({ reason }: { reason: string }) => {
            await ConversationOwnershipService.markCritical(
              session.user.id,
              conversationId,
            );
            return {
              blocked: true,
              reason,
              message:
                "This conversation has been flagged for safety. Please reach out to emergency services or a crisis helpline for immediate support.",
            };
          },
        },
      },
      onFinish: async ({ text, toolCalls }) => {
        const wasBlocked = toolCalls?.some(
          (tc) => tc.toolName === "block_conversation",
        );
        if (!wasBlocked) {
          await ConversationOwnershipService.addMessage(
            session.user.id,
            conversationId,
            {
              role: "assistant",
              content: text,
            },
          );
        }
      },
    });

    return createUIMessageStreamResponse({
      stream: toUIMessageStream({ stream: result.stream }),
    });
  } catch (error) {
    return handleConversationApiError(
      error,
      "An error occurred while processing the request.",
    );
  }
}
