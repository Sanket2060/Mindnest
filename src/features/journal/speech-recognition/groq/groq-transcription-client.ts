import {
  GROQ_TRANSCRIPTION_ROUTE,
  type GroqTranscriptionModel,
} from "@/features/journal/speech-recognition/groq/constants";

export type GroqTranscriptionOptions = {
  model: GroqTranscriptionModel;
  language: "auto" | "ne" | "en";
  prompt: string;
};

export type GroqTranscriptionResult = {
  text: string;
  language: string | null;
};

function recordingFileName(type: string) {
  return type.includes("mp4") ? "journal-recording.m4a" : "journal-recording.webm";
}

export async function transcribeWithGroq(
  audio: Blob,
  options: GroqTranscriptionOptions,
  signal?: AbortSignal,
): Promise<GroqTranscriptionResult> {
  const body = new FormData();
  body.append("file", audio, recordingFileName(audio.type));
  body.append("model", options.model);
  body.append("language", options.language);
  if (options.prompt.trim()) body.append("prompt", options.prompt.trim());

  const response = await fetch(GROQ_TRANSCRIPTION_ROUTE, {
    method: "POST",
    body,
    signal,
  });
  const payload = (await response.json().catch(() => null)) as {
    text?: unknown;
    language?: unknown;
    error?: unknown;
  } | null;

  if (!response.ok) {
    throw new Error(
      typeof payload?.error === "string"
        ? payload.error
        : "We couldn't transcribe this recording. Please try again.",
    );
  }
  if (typeof payload?.text !== "string") {
    throw new Error("The transcription service returned an invalid response.");
  }

  return {
    text: payload.text.trim(),
    language:
      typeof payload.language === "string" ? payload.language : null,
  };
}
