const QUESTION_SPEECH_ROUTE = "/api/speech/question";
const MAX_CACHED_QUESTIONS = 25;
const audioCache = new Map<string, Promise<Blob>>();

function remember(key: string, request: Promise<Blob>) {
  audioCache.set(key, request);
  if (audioCache.size > MAX_CACHED_QUESTIONS) {
    const oldestKey = audioCache.keys().next().value;
    if (oldestKey) audioCache.delete(oldestKey);
  }
  return request;
}

export async function fetchQuestionSpeech(
  text: string,
  signal?: AbortSignal,
  sourceUrl?: string,
) {
  const normalizedText = text.trim();
  const cacheKey = sourceUrl || normalizedText;
  const cached = audioCache.get(cacheKey);
  if (cached) return cached;

  const request = fetch(
    sourceUrl || QUESTION_SPEECH_ROUTE,
    sourceUrl
      ? { method: "GET", signal }
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: normalizedText }),
          signal,
        },
  )
    .then(async (response) => {
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as {
          error?: unknown;
        } | null;
        throw new Error(
          typeof payload?.error === "string"
            ? payload.error
            : "The natural question voice is unavailable right now.",
        );
      }
      return response.blob();
    })
    .catch((error) => {
      audioCache.delete(cacheKey);
      throw error;
    });

  return remember(cacheKey, request);
}

export function clearQuestionSpeechCache() {
  audioCache.clear();
}
