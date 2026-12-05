import type {
  WhisperModelConfig,
  WhisperProgress,
  WhisperWorkerRequest,
  WhisperWorkerResponse,
} from "@/features/journal/speech-recognition/types";

type WorkerLike = Pick<
  Worker,
  "postMessage" | "terminate" | "addEventListener" | "removeEventListener"
>;

type PendingRequest = {
  resolve: (message: WhisperWorkerResponse) => void;
  reject: (error: Error) => void;
};

type WorkerRequestWithoutId = WhisperWorkerRequest extends infer Request
  ? Request extends { id: string }
    ? Omit<Request, "id">
    : never
  : never;

export class WhisperWorkerClient {
  private readonly pending = new Map<string, PendingRequest>();
  private readonly progressListeners = new Set<
    (progress: WhisperProgress) => void
  >();
  private requestNumber = 0;

  constructor(private readonly worker: WorkerLike) {
    worker.addEventListener("message", this.handleMessage);
  }

  onProgress(listener: (progress: WhisperProgress) => void) {
    this.progressListeners.add(listener);
    return () => this.progressListeners.delete(listener);
  }

  async initialize(config: WhisperModelConfig) {
    const response = await this.request({ type: "initialize", config });
    if (response.type !== "ready") {
      throw new Error(
        "Whisper returned an unexpected initialization response.",
      );
    }
    return response;
  }

  async transcribe(audio: Float32Array, language?: "en" | "ne") {
    const response = await this.request(
      { type: "transcribe", audio, language },
      [audio.buffer],
    );
    if (response.type !== "result") {
      throw new Error("Whisper returned an unexpected transcription response.");
    }
    return response;
  }

  terminate() {
    this.worker.removeEventListener("message", this.handleMessage);
    this.worker.terminate();
    for (const request of this.pending.values()) {
      request.reject(new Error("The Whisper worker was terminated."));
    }
    this.pending.clear();
    this.progressListeners.clear();
  }

  private request(
    request: WorkerRequestWithoutId,
    transfer: Transferable[] = [],
  ) {
    const id = `whisper-${++this.requestNumber}`;
    return new Promise<WhisperWorkerResponse>((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.worker.postMessage({ ...request, id }, transfer);
    });
  }

  private readonly handleMessage = (
    event: MessageEvent<WhisperWorkerResponse>,
  ) => {
    const message = event.data;
    if (message.type === "progress") {
      for (const listener of this.progressListeners) {
        listener(message.progress);
      }
      return;
    }

    const request = this.pending.get(message.id);
    if (!request) return;

    this.pending.delete(message.id);
    if (message.type === "error") {
      request.reject(new Error(message.message));
    } else {
      request.resolve(message);
    }
  };
}
