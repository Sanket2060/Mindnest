/// <reference lib="webworker" />

import { createWhisperRuntime } from "@/features/journal/speech-recognition/whisper-runtime";
import type {
  WhisperWorkerRequest,
  WhisperWorkerResponse,
} from "@/features/journal/speech-recognition/types";

const workerScope: DedicatedWorkerGlobalScope =
  self as DedicatedWorkerGlobalScope;
const runtime = createWhisperRuntime();

function post(message: WhisperWorkerResponse) {
  workerScope.postMessage(message);
}

workerScope.onmessage = async (event: MessageEvent<WhisperWorkerRequest>) => {
  const request = event.data;

  try {
    if (request.type === "initialize") {
      const ready = await runtime.initialize(request.config, (progress) => {
        post({ id: request.id, type: "progress", progress });
      });
      post({ id: request.id, type: "ready", ...ready });
      return;
    }

    const result = await runtime.transcribe(request.audio, request.language);
    post({ id: request.id, type: "result", ...result });
  } catch (error) {
    post({
      id: request.id,
      type: "error",
      message:
        error instanceof Error
          ? error.message
          : "Whisper encountered an error.",
    });
  }
};

export {};
