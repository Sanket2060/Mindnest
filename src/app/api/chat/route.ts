import { anthropic } from "@ai-sdk/anthropic";
import { generateText } from "ai";

export async function POST(req: Request) {
  try {
    const { message } = await req.json();
    const { text } = await generateText({
      model: anthropic("claude-haiku-4-5-20251001"),
      prompt:message,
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
