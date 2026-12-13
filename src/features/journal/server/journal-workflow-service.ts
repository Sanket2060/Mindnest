import {
  FINAL_JOURNAL_QUESTION,
  isJournalMoodRating,
  isJournalQuestionNumber,
} from "@/features/journal/constants";
import type { JournalWorkflowSnapshot } from "@/features/journal/types";
import type { SubmitJournalAnswerInput } from "@/features/journal/validation";
import {
  getJournalWorkflowSnapshot,
  JournalNotFoundError,
} from "./journal-service";
import { JournalAiService } from "./journal-ai-service";
import { JournalRepository } from "./journal-repository";
import { prepareJournalQuestionVoice } from "./question-voice/journal-question-voice";

export class JournalWorkflowConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "JournalWorkflowConflictError";
  }
}

type GeneratedQuestionNumber = 3 | 4;

function getGeneratedQuestionNumber(
  answeredQuestionNumber: number,
): GeneratedQuestionNumber | null {
  if (answeredQuestionNumber === 2) return 3;
  if (answeredQuestionNumber === 3) return 4;
  return null;
}

//checks all the previous questions have been answered before allowing the user to answer the current question
async function requirePreviousAnswers(
  journalId: string,
  questionNumber: 1 | 2 | 3 | 4 | 5,
) {
  if (questionNumber === 1) return;

  const answers = await JournalRepository.getAnswers(journalId);

  for (
    let requiredNumber = 1;
    requiredNumber < questionNumber;
    requiredNumber++
  ) {
    const requiredAnswer = answers.find(
      (answer) => answer.questionNumber === requiredNumber,
    );

    if (!requiredAnswer?.answerText?.trim()) {
      throw new JournalWorkflowConflictError(
        `Q${requiredNumber} must be answered before Q${questionNumber}.`,
      );
    }
  }
}

// Ensures that a generated question exists for the given journal and question number.if not it generates the question and saves it to the database.
async function ensureGeneratedQuestion(
  journalId: string,
  questionNumber: GeneratedQuestionNumber,
) {
  const existingQuestion = await JournalRepository.getAnswer(
    journalId,
    questionNumber,
  );

  if (existingQuestion) {
    return existingQuestion;
  }

  const answers = await JournalRepository.getAnswers(journalId);
  const context = answers.flatMap((answer) =>
    answer.questionNumber < questionNumber &&
    isJournalQuestionNumber(answer.questionNumber) &&
    answer.answerText?.trim()
      ? [
          {
            number: answer.questionNumber,
            questionText: answer.questionText,
            answerText: answer.answerText,
          },
        ]
      : [],
  );

  if (context.length !== questionNumber - 1) {
    throw new JournalWorkflowConflictError(
      `Q1 through Q${questionNumber - 1} must be answered before generating Q${questionNumber}.`,
    );
  }

  const questionText = await JournalAiService.generateFollowUpQuestion(context);
  const question = await JournalRepository.addQuestionIfMissing(
    journalId,
    questionNumber,
    questionText,
  );
  await prepareJournalQuestionVoice(journalId, question.questionText);
  return question;
}

async function ensureClosingQuestion(journalId: string) {
  const existingQuestion = await JournalRepository.getAnswer(journalId, 5);

  if (existingQuestion) {
    return existingQuestion;
  }

  return JournalRepository.addQuestionIfMissing(
    journalId,
    5,
    FINAL_JOURNAL_QUESTION,
  );
}

async function ensureJournalReview(userId: string, journalId: string) {
  const journal = await JournalRepository.findByIdForUser(journalId, userId);

  if (!journal) {
    throw new JournalNotFoundError();
  }

  if (
    journal.summary?.trim() &&
    journal.moodRating !== null &&
    isJournalMoodRating(journal.moodRating)
  ) {
    return journal;
  }

  const answers = await JournalRepository.getAnswers(journalId);
  const context = answers.flatMap((answer) =>
    isJournalQuestionNumber(answer.questionNumber) && answer.answerText?.trim()
      ? [
          {
            number: answer.questionNumber,
            questionText: answer.questionText,
            answerText: answer.answerText,
          },
        ]
      : [],
  );

  if (context.length !== 5) {
    throw new JournalWorkflowConflictError(
      "All five questions must be answered before generating the journal review.",
    );
  }

  const review = await JournalAiService.generateJournalReview(context);

  return JournalRepository.saveReviewIfMissing(
    journalId,
    review.summary,
    review.moodRating,
  );
}

async function ensureNextQuestionAfterAnswer(
  userId: string,
  journalId: string,
  answeredQuestionNumber: 1 | 2 | 3 | 4 | 5,
) {
  const generatedQuestionNumber = getGeneratedQuestionNumber(
    answeredQuestionNumber,
  );

  if (generatedQuestionNumber) {
    return ensureGeneratedQuestion(journalId, generatedQuestionNumber);
  }

  if (answeredQuestionNumber === 4) {
    return ensureClosingQuestion(journalId);
  }

  if (answeredQuestionNumber === 5) {
    return ensureJournalReview(userId, journalId);
  }
}

//answer sent by user handler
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
  if (
    input.questionNumber !== 1 &&
    input.questionNumber !== 2 &&
    input.questionNumber !== 3 &&
    input.questionNumber !== 4 &&
    input.questionNumber !== 5
  ) {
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

  if (input.questionNumber > 1) {
    await requirePreviousAnswers(journalId, input.questionNumber);
  }

  if (question.answerText !== null) {
    if (question.answerText === input.answerText) {
      await ensureNextQuestionAfterAnswer(
        userId,
        journalId,
        input.questionNumber,
      );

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

  await ensureNextQuestionAfterAnswer(userId, journalId, input.questionNumber);

  return getJournalWorkflowSnapshot(userId, journalId);
}

export async function reviseJournalAnswer(
  userId: string,
  journalId: string,
  input: SubmitJournalAnswerInput,
): Promise<JournalWorkflowSnapshot> {
  const journal = await JournalRepository.findByIdForUser(journalId, userId);
  if (!journal) throw new JournalNotFoundError();
  if (journal.status !== "in_progress" || !journal.summary) {
    throw new JournalWorkflowConflictError(
      "Answers can only be revised during the final review.",
    );
  }

  const answers = await JournalRepository.getAnswers(journalId);
  const current = answers.find(
    (answer) => answer.questionNumber === input.questionNumber,
  );
  if (!current?.answerText) {
    throw new JournalWorkflowConflictError(
      "This answer is not available to edit.",
    );
  }
  if (current.answerText === input.answerText) {
    return getJournalWorkflowSnapshot(userId, journalId);
  }

  const context = answers.flatMap((answer) =>
    isJournalQuestionNumber(answer.questionNumber)
      ? [
          {
            number: answer.questionNumber,
            questionText: answer.questionText,
            answerText:
              answer.questionNumber === input.questionNumber
                ? input.answerText
                : answer.answerText,
          },
        ]
      : [],
  );
  if (
    context.length !== 5 ||
    context.some((answer) => !answer.answerText?.trim())
  ) {
    throw new JournalWorkflowConflictError(
      "Finish all five answers before editing.",
    );
  }

  const review = await JournalAiService.generateJournalReview(
    context as Array<{
      number: 1 | 2 | 3 | 4 | 5;
      questionText: string;
      answerText: string;
    }>,
  );
  const revised = await JournalRepository.reviseAnswer(
    journalId,
    input.questionNumber,
    input.answerText,
  );
  if (!revised)
    throw new JournalWorkflowConflictError("This answer could not be revised.");
  const saved = await JournalRepository.replaceReview(
    journalId,
    userId,
    review.summary,
    review.moodRating,
  );
  if (!saved)
    throw new JournalWorkflowConflictError(
      "This journal can no longer be edited.",
    );
  return getJournalWorkflowSnapshot(userId, journalId);
}
