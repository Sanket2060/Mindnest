export type QuestionVoiceScope = {
  type: "shared" | "journal";
  id: string;
};

export type QuestionVoiceDescriptor = {
  provider: string;
  model: string;
  voice: string;
  format: string;
  contentType: string;
};

export type QuestionVoiceIdentity = QuestionVoiceDescriptor & {
  scope: QuestionVoiceScope["type"];
  scopeId: string;
  textHash: string;
};

export interface QuestionVoiceGenerator {
  readonly descriptor: QuestionVoiceDescriptor;
  generate(text: string, signal?: AbortSignal): Promise<ArrayBuffer>;
}

export interface QuestionVoiceStorage {
  put(input: {
    pathname: string;
    body: ArrayBuffer;
    contentType: string;
  }): Promise<{ url: string; pathname: string }>;
  get(
    url: string,
  ): Promise<{
    stream: ReadableStream<Uint8Array>;
    contentType: string;
    etag: string;
  } | null>;
}

export type StoredQuestionVoice = QuestionVoiceIdentity & {
  blobUrl: string;
  blobPathname: string;
};

export interface QuestionVoiceAssetRepository {
  find(identity: QuestionVoiceIdentity): Promise<StoredQuestionVoice | null>;
  save(asset: StoredQuestionVoice): Promise<StoredQuestionVoice>;
}
