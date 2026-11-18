import type { SubmitJournalAnswerInput } from "@/features/journal/validation";
import type { JournalWorkflowSnapshot } from "@/features/journal/types";
import {
  getJournalWorkflowSnapshot,
  JournalNotFoundError,
} from "./journal-service";
import { JournalAiService } from "./journal-ai-service";
import { JournalRepository } from "./journal-repository";

export class JournalWorkflowConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "JournalWorkflowConflictError";
  }
}

async function ensureThirdQuestion(journalId: string) {
  const existingQ3 = await JournalRepository.getAnswer(journalId, 3);

  if (existingQ3) {
    return existingQ3;
  }

  const answers = await JournalRepository.getAnswers(journalId);
  const context = answers
    .filter(
      (answer) =>
        (answer.questionNumber === 1 || answer.questionNumber === 2) &&
        Boolean(answer.answerText?.trim()),
    )
    .map((answer) => ({
      number: answer.questionNumber as 1 | 2,
      questionText: answer.questionText,
      answerText: answer.answerText,
    }));

  if (context.length !== 2) {
    throw new JournalWorkflowConflictError(
      "Q1 and Q2 must be answered before generating Q3.",
    );
  }

  const questionText = await JournalAiService.generateFollowUpQuestion(context);

  return JournalRepository.addGeneratedQuestionIfMissing(
    journalId,
    3,
    questionText,
  );
}

export async function submitJournalAnswer(
  userId: string,
  journalId: string,
  input: SubmitJournalAnswerInput,
): Promise<JournalWorkflowSnapshot> {
  const journal = await JournalRepository.findByIdForUser(journalId, userId);

  if (!journal) {
    throw new JournalNotFoundError();
  }

  if (journal.status === "completed") {
    throw new JournalWorkflowConflictError(
      "A completed journal cannot accept new answers.",
    );
  }
  if (input.questionNumber !== 1 && input.questionNumber !== 2) {
    throw new JournalWorkflowConflictError(
      "This question is not available yet.",
    );
  }

  const question = await JournalRepository.getAnswer(
    journalId,
    input.questionNumber,
  );

  if (!question) {
    throw new JournalWorkflowConflictError(
      `Q${input.questionNumber} is not available for this journal.`,
    );
  }

  if (input.questionNumber === 2) {
    const q1 = await JournalRepository.getAnswer(journalId, 1);

    if (!q1?.answerText?.trim()) {
      throw new JournalWorkflowConflictError("Q1 must be answered before Q2.");
    }
  }

  if (question.answerText !== null) {
    if (question.answerText === input.answerText) {
      if (input.questionNumber === 2) {
        await ensureThirdQuestion(journalId);
      }

      return getJournalWorkflowSnapshot(userId, journalId);
    }

    throw new JournalWorkflowConflictError(
      `Q${input.questionNumber} is already answered and cannot be changed after advancing.`,
    );
  }

  const saved = await JournalRepository.saveAnswerIfUnanswered(
    journalId,
    input.questionNumber,
    input.answerText,
  );

  if (!saved) {
    const concurrentAnswer = await JournalRepository.getAnswer(
      journalId,
      input.questionNumber,
    );

    if (concurrentAnswer?.answerText !== input.answerText) {
      throw new JournalWorkflowConflictError(
        `Q${input.questionNumber} was answered by another request.`,
      );
    }
  }

  if (input.questionNumber === 2) {
    await ensureThirdQuestion(journalId);
  }

  return getJournalWorkflowSnapshot(userId, journalId);
}
