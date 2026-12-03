import { z } from "zod";

export const submitJournalAnswerSchema = z.object({
  questionNumber: z.union([
    z.literal(1),
    z.literal(2),
    z.literal(3),
    z.literal(4),
    z.literal(5),
  ]),
  answerText: z
    .string()
    .trim()
    .min(1, "Answer cannot be empty.")
    .max(10_000, "Answer is too long."),
});

export type SubmitJournalAnswerInput = z.infer<
  typeof submitJournalAnswerSchema
>;

export const completeJournalSchema = z.object({
  summary: z
    .string()
    .trim()
    .min(1, "Summary cannot be empty.")
    .max(5_000, "Summary is too long."),
  moodRating: z.union([
    z.literal(1),
    z.literal(2),
    z.literal(3),
    z.literal(4),
    z.literal(5),
  ]),
});

export type CompleteJournalInput = z.infer<typeof completeJournalSchema>;
