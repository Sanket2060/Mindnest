export type WhisperBackend = "webgpu" | "wasm";

export type WhisperModelConfig = {
  modelId: string;
  revision?: string;
};

export type WhisperProgress = {
  status: "downloading" | "initializing" | "fallback";
  file?: string;
  progress?: number;
  message: string;
};

export type WhisperWorkerRequest =
  | {
      id: string;
      type: "initialize";
      config: WhisperModelConfig;
    }
  | {
      id: string;
      type: "transcribe";
      audio: Float32Array;
      language?: "en" | "ne";
    };

export type WhisperWorkerResponse =
  | {
      id: string;
      type: "progress";
      progress: WhisperProgress;
    }
  | {
      id: string;
      type: "ready";
      backend: WhisperBackend;
      initializationDurationMs: number;
      modelId: string;
    }
  | {
      id: string;
      type: "result";
      text: string;
      inferenceDurationMs: number;
      backend: WhisperBackend;
    }
  | {
      id: string;
      type: "error";
      message: string;
    };
