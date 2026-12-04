import type { JournalQuestionNumber } from "@/features/journal/constants";
import type { QuestionVoiceService } from "./question-voice-service";
import {
  journalQuestionVoiceScope,
  sharedQuestionVoiceScope,
} from "./question-voice-service";

type VoiceQuestion = {
  text: string;
  scope: ReturnType<
    typeof sharedQuestionVoiceScope | typeof journalQuestionVoiceScope
  >;
};

function hasBlobCredentials() {
  return Boolean(
    process.env.BLOB_READ_WRITE_TOKEN ||
    (process.env.VERCEL_OIDC_TOKEN && process.env.BLOB_STORE_ID),
  );
}

export function questionVoiceScope(
  journalId: string,
  questionNumber: JournalQuestionNumber,
) {
  return questionNumber === 1 || questionNumber === 2 || questionNumber === 5
    ? sharedQuestionVoiceScope()
    : journalQuestionVoiceScope(journalId);
}

async function resolveService(service?: QuestionVoiceService) {
  if (service) return service;
  if (!process.env.GROQ_API_KEY || !hasBlobCredentials()) return null;
  const { createQuestionVoiceService } = await import(
    "./default-question-voice-service"
  );
  return createQuestionVoiceService();
}

async function prepareQuestions(
  questions: VoiceQuestion[],
  service?: QuestionVoiceService,
) {
  const resolvedService = await resolveService(service);
  if (!resolvedService) return { prepared: 0, failed: 0, skipped: true };

  const results = await Promise.allSettled(
    questions.map(({ text, scope }) => resolvedService.ensure(text, scope)),
  );
  const failed = results.filter(({ status }) => status === "rejected").length;
  if (failed > 0) {
    console.error(`Failed to prepare ${failed} journal question voice asset(s).`);
  }
  return {
    prepared: results.length - failed,
    failed,
    skipped: false,
  };
}

export function prepareSharedQuestionVoices(
  questionTexts: string[],
  service?: QuestionVoiceService,
) {
  const scope = sharedQuestionVoiceScope();
  return prepareQuestions(
    [...new Set(questionTexts.map((text) => text.trim()).filter(Boolean))].map(
      (text) => ({ text, scope }),
    ),
    service,
  );
}

export function prepareJournalQuestionVoice(
  journalId: string,
  questionText: string,
  service?: QuestionVoiceService,
) {
  return prepareQuestions(
    [
      {
        text: questionText,
        scope: journalQuestionVoiceScope(journalId),
      },
    ],
    service,
  );
}
