import { GroqQuestionVoiceGenerator } from "./groq-question-voice-generator";
import { questionVoiceAssetRepository } from "./question-voice-repository";
import { QuestionVoiceService } from "./question-voice-service";
import { VercelBlobQuestionVoiceStorage } from "./vercel-blob-question-voice-storage";

export function createQuestionVoiceService() {
  return new QuestionVoiceService(
    new GroqQuestionVoiceGenerator(),
    new VercelBlobQuestionVoiceStorage(),
    questionVoiceAssetRepository,
  );
}
