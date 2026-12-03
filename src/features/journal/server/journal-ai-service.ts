import { google } from "@ai-sdk/google";
import { generateText, Output } from "ai";
import { z } from "zod";
import type {
  GeneratedJournalReview,
  JournalWorkflowQuestion,
} from "@/features/journal/types";

const JOURNAL_MODEL = "gemini-3.1-flash-lite";

const followUpQuestionSchema = z.object({
  question: z.string().trim().min(1).max(500),
});

const journalReviewSchema = z.object({
  summary: z.string().trim().min(1).max(5_000),
  moodRating: z.union([
    z.literal(1),
    z.literal(2),
    z.literal(3),
    z.literal(4),
    z.literal(5),
  ]),
});

const FOLLOW_UP_QUESTION_INSTRUCTIONS = `You create one gentle follow-up question for a guided daily journal.

Use the person's earlier questions and answers as context. The new question should help them reflect more deeply without repeating what was already asked. Keep it concise, natural, non-judgmental, and easy to answer. Ask exactly one question. Do not provide advice, analysis, a diagnosis, or a summary.`;

const JOURNAL_REVIEW_INSTRUCTIONS = `Create an editable journal summary and suggest one overall mood rating from the person's five journal answers.

Faithfully summarize only what the person shared. Write a concise, warm summary in the first person so it can serve as their journal entry. Do not add facts, advice, diagnoses, interpretations, or unrelated information. Choose a mood rating from 1 (very sad) to 5 (very happy) based on the overall emotional tone, including mixed emotions when appropriate.`;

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

  async generateJournalReview(
    context: JournalWorkflowQuestion[],
  ): Promise<GeneratedJournalReview> {
    const { output } = await generateText({
      model: google(JOURNAL_MODEL),
      instructions: JOURNAL_REVIEW_INSTRUCTIONS,
      prompt: `Create the journal review from these five questions and answers:\n${JSON.stringify(context)}`,
      output: Output.object({
        schema: journalReviewSchema,
        name: "journal_review",
        description: "An editable journal summary and suggested mood rating.",
      }),
    });

    return output;
  },
};
