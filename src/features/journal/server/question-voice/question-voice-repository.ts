import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { journalQuestionVoiceAssets } from "@/db/schema";
import type {
  QuestionVoiceAssetRepository,
  QuestionVoiceIdentity,
  StoredQuestionVoice,
} from "./types";

const whereIdentity = (identity: QuestionVoiceIdentity) =>
  and(
    eq(journalQuestionVoiceAssets.scope, identity.scope),
    eq(journalQuestionVoiceAssets.scopeId, identity.scopeId),
    eq(journalQuestionVoiceAssets.textHash, identity.textHash),
    eq(journalQuestionVoiceAssets.provider, identity.provider),
    eq(journalQuestionVoiceAssets.model, identity.model),
    eq(journalQuestionVoiceAssets.voice, identity.voice),
    eq(journalQuestionVoiceAssets.format, identity.format),
  );

function toStoredVoice(
  row: typeof journalQuestionVoiceAssets.$inferSelect,
): StoredQuestionVoice {
  return {
    scope: row.scope,
    scopeId: row.scopeId,
    textHash: row.textHash,
    provider: row.provider,
    model: row.model,
    voice: row.voice,
    format: row.format,
    contentType: row.contentType,
    blobUrl: row.blobUrl,
    blobPathname: row.blobPathname,
  };
}

export const questionVoiceAssetRepository: QuestionVoiceAssetRepository = {
  async find(identity) {
    const [row] = await db
      .select()
      .from(journalQuestionVoiceAssets)
      .where(whereIdentity(identity))
      .limit(1);
    return row ? toStoredVoice(row) : null;
  },

  async save(asset) {
    const [row] = await db
      .insert(journalQuestionVoiceAssets)
      .values({
        scope: asset.scope,
        scopeId: asset.scopeId,
        textHash: asset.textHash,
        provider: asset.provider,
        model: asset.model,
        voice: asset.voice,
        format: asset.format,
        contentType: asset.contentType,
        blobUrl: asset.blobUrl,
        blobPathname: asset.blobPathname,
      })
      .onConflictDoUpdate({
        target: [
          journalQuestionVoiceAssets.scope,
          journalQuestionVoiceAssets.scopeId,
          journalQuestionVoiceAssets.textHash,
          journalQuestionVoiceAssets.provider,
          journalQuestionVoiceAssets.model,
          journalQuestionVoiceAssets.voice,
          journalQuestionVoiceAssets.format,
        ],
        set: {
          blobUrl: asset.blobUrl,
          blobPathname: asset.blobPathname,
          updatedAt: new Date(),
        },
      })
      .returning();

    if (!row) throw new Error("Question voice asset could not be saved.");
    return toStoredVoice(row);
  },
};
