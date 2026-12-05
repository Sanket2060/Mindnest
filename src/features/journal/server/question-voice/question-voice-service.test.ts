import { describe, expect, it, vi } from "vitest";
import { QuestionVoiceService } from "./question-voice-service";
import type {
  QuestionVoiceAssetRepository,
  QuestionVoiceGenerator,
  QuestionVoiceStorage,
  StoredQuestionVoice,
} from "./types";

function setup() {
  const assets = new Map<string, StoredQuestionVoice>();
  const key = (value: { scope: string; scopeId: string; textHash: string }) =>
    `${value.scope}:${value.scopeId}:${value.textHash}`;
  const generator: QuestionVoiceGenerator = {
    descriptor: {
      provider: "test-provider",
      model: "test-model",
      voice: "test-voice",
      format: "wav",
      contentType: "audio/wav",
    },
    generate: vi.fn(async () => new TextEncoder().encode("audio").buffer),
  };
  const storage: QuestionVoiceStorage = {
    put: vi.fn(async ({ pathname }) => ({
      url: `https://private.example/${pathname}`,
      pathname,
    })),
    get: vi.fn(async () => ({
      stream: new ReadableStream(),
      contentType: "audio/wav",
      etag: "etag-1",
    })),
  };
  const repository: QuestionVoiceAssetRepository = {
    find: vi.fn(async (identity) => assets.get(key(identity)) ?? null),
    save: vi.fn(async (asset) => {
      assets.set(key(asset), asset);
      return asset;
    }),
  };
  return {
    generator,
    repository,
    service: new QuestionVoiceService(generator, storage, repository),
    storage,
  };
}

describe("QuestionVoiceService", () => {
  it("generates, stores, and reuses a cached question voice", async () => {
    const { generator, repository, service, storage } = setup();
    const scope = { type: "shared" as const, id: "global" };

    const first = await service.ensure("How are you?", scope);
    const second = await service.ensure("How are you?", scope);

    expect(second).toEqual(first);
    expect(generator.generate).toHaveBeenCalledOnce();
    expect(storage.put).toHaveBeenCalledOnce();
    expect(repository.save).toHaveBeenCalledOnce();
    expect(first.blobPathname).toContain("journal-voices/shared/global/");
  });

  it("deduplicates concurrent generation requests", async () => {
    const { generator, service, storage } = setup();
    const scope = { type: "journal" as const, id: "journal-1" };

    await Promise.all([
      service.ensure("A personal question?", scope),
      service.ensure("A personal question?", scope),
    ]);

    expect(generator.generate).toHaveBeenCalledOnce();
    expect(storage.put).toHaveBeenCalledOnce();
  });

  it("keeps identical text isolated between journal scopes", async () => {
    const { generator, service } = setup();

    await service.ensure("What helped today?", {
      type: "journal",
      id: "journal-1",
    });
    await service.ensure("What helped today?", {
      type: "journal",
      id: "journal-2",
    });

    expect(generator.generate).toHaveBeenCalledTimes(2);
  });
});
