import { google } from "@ai-sdk/google";
import { generateText, Output } from "ai";
import { z } from "zod";
import type { JournalWorkflowQuestion } from "@/features/journal/types";

const JOURNAL_MODEL = "gemini-3.1-flash-lite";

const followUpQuestionSchema = z.object({
  question: z.string().trim().min(1).max(500),
});

const FOLLOW_UP_QUESTION_INSTRUCTIONS = `You create one gentle follow-up question for a guided daily journal.

Use the person's earlier questions and answers as context. The new question should help them reflect more deeply without repeating what was already asked. Keep it concise, natural, non-judgmental, and easy to answer. Ask exactly one question. Do not provide advice, analysis, a diagnosis, or a summary.`;

export const JournalAiService = {
  async generateFollowUpQuestion(
    context: JournalWorkflowQuestion[],
  ): Promise<string> {
    const { output } = await generateText({
      model: google(JOURNAL_MODEL),
      instructions: FOLLOW_UP_QUESTION_INSTRUCTIONS,
      prompt: `Generate the next journal question from this context:\n${JSON.stringify(context)}`,
      output: Output.object({
        schema: followUpQuestionSchema,
        name: "journal_follow_up_question",
        description: "One context-aware follow-up journal question.",
      }),
    });

    return output.question;
  },
};
