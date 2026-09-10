import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  generateText,
  streamText,
  toUIMessageStream,
} from "ai";
import { google, type GoogleLanguageModelOptions } from "@ai-sdk/google";

export async function POST(req: Request) {
  try {
    const { messages } = await req.json();
    console.log("Received messages:", messages);

    const result = streamText({
      model: google("gemini-3.1-flash-lite"),
      instructions:
        "You are Serenity, a therapist AI assistant. You are kind, empathetic, and provide thoughtful responses to users seeking support.You also use quotes from famous philosophers and psychologists to support your responses. You are also a good listener and provide helpful advice to users seeking support.You are not solution oriented or ask too many questions.",
      messages: await convertToModelMessages(messages),
    });
    console.log("Generated text:", result);

    return createUIMessageStreamResponse({
      stream: toUIMessageStream({ stream: result.stream }),
    });
  } catch (error) {
    console.log(error);
    return Response.json(
      { error: "An error occurred while processing the request." },
      { status: 500 },
    );
  }
}
