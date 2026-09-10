import { generateText } from "ai";
import { google, type GoogleLanguageModelOptions } from "@ai-sdk/google";

const model = google("gemini-3.8-flash");

export async function POST(req: Request) {
  try {
    const { messages } = await req.json();
    console.log("Received messages:", messages);

    const { text } = await generateText({
      model: google("gemini-3.1-flash-lite"),
      instructions: "You are a helpful assistant. Please provide a concise and informative response to the user's query.",
      messages:messages
    });
    console.log("Generated text:", text);
    return Response.json({ response: text });
  } catch (error) {
    console.log(error);
    return Response.json(
      { error: "An error occurred while processing the request." },
      { status: 500 },
    );
  }
}
