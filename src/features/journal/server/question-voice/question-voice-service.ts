import { createHash } from "node:crypto";
import type {
  QuestionVoiceAssetRepository,
  QuestionVoiceGenerator,
  QuestionVoiceIdentity,
  QuestionVoiceScope,
  QuestionVoiceStorage,
} from "./types";

const activeGenerations = new Map<string, Promise<QuestionVoiceIdentity & {
  blobUrl: string;
  blobPathname: string;
}>>();

function textHash(text: string) {
  return createHash("sha256").update(text).digest("hex");
}

function safePathPart(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9._-]+/g, "-");
}

export class QuestionVoiceService {
  constructor(
    private readonly generator: QuestionVoiceGenerator,
    private readonly storage: QuestionVoiceStorage,
    private readonly repository: QuestionVoiceAssetRepository,
  ) {}

  async ensure(text: string, scope: QuestionVoiceScope) {
    const normalizedText = text.trim();
    if (!normalizedText) throw new Error("Question text is required.");

    const identity: QuestionVoiceIdentity = {
      ...this.generator.descriptor,
      scope: scope.type,
      scopeId: scope.id,
      textHash: textHash(normalizedText),
    };
    const cacheKey = JSON.stringify(identity);
    const existing = await this.repository.find(identity);
    if (existing) return existing;

    const active = activeGenerations.get(cacheKey);
    if (active) return active;

    const generation = this.generateAndStore(normalizedText, identity).finally(
      () => activeGenerations.delete(cacheKey),
    );
    activeGenerations.set(cacheKey, generation);
    return generation;
  }

  async read(text: string, scope: QuestionVoiceScope) {
    const asset = await this.ensure(text, scope);
    return this.storage.get(asset.blobUrl);
  }

  private async generateAndStore(
    text: string,
    identity: QuestionVoiceIdentity,
  ) {
    const body = await this.generator.generate(text);
    const descriptor = this.generator.descriptor;
    const pathname = [
      "journal-voices",
      identity.scope,
      safePathPart(identity.scopeId),
      `${identity.textHash}-${safePathPart(descriptor.provider)}-${safePathPart(descriptor.model)}-${safePathPart(descriptor.voice)}.${safePathPart(descriptor.format)}`,
    ].join("/");
    const blob = await this.storage.put({
      pathname,
      body,
      contentType: descriptor.contentType,
    });
    return this.repository.save({
      ...identity,
      blobUrl: blob.url,
      blobPathname: blob.pathname,
    });
  }
}

export const sharedQuestionVoiceScope = (): QuestionVoiceScope => ({
  type: "shared",
  id: "global",
});

export const journalQuestionVoiceScope = (
  journalId: string,
): QuestionVoiceScope => ({ type: "journal", id: journalId });
