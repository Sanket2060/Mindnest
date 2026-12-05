import { get, put } from "@vercel/blob";
import type { QuestionVoiceStorage } from "./types";

export class VercelBlobQuestionVoiceStorage implements QuestionVoiceStorage {
  async put(input: {
    pathname: string;
    body: ArrayBuffer;
    contentType: string;
  }) {
    const blob = await put(input.pathname, input.body, {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: true,
      cacheControlMaxAge: 30 * 24 * 60 * 60,
      contentType: input.contentType,
    });
    return { url: blob.url, pathname: blob.pathname };
  }

  async get(url: string) {
    const result = await get(url, { access: "private" });
    if (!result || result.statusCode !== 200) return null;
    return {
      stream: result.stream,
      contentType: result.blob.contentType,
      etag: result.blob.etag,
    };
  }
}
