import type {
  WhisperBackend,
  WhisperModelConfig,
  WhisperProgress,
} from "@/features/journal/speech-recognition/types";
import { WHISPER_LARGE_V3_TURBO_MODEL } from "@/features/journal/speech-recognition/constants";

type TranscriptionOutput = { text: string } | Array<{ text: string }>;

export type WhisperTranscriber = {
  (
    audio: Float32Array,
    options: {
      chunk_length_s: number;
      stride_length_s: number;
      task: "transcribe";
      language?: "en" | "ne";
    },
  ): Promise<TranscriptionOutput>;
  dispose?: () => void | Promise<void>;
};

export type PipelineLoader = (
  config: WhisperModelConfig,
  backend: WhisperBackend,
  onProgress: (progress: WhisperProgress) => void,
) => Promise<WhisperTranscriber>;

export type WhisperRuntime = ReturnType<typeof createWhisperRuntime>;

function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Unknown initialization error";
}

export function getWhisperDtype(modelId: string, backend: WhisperBackend) {
  if (backend === "wasm") return "q8" as const;

  return {
    // Large V3 Turbo's fp32 encoder exceeds the browser-friendly 2 GB
    // single-file limit, so its supported WebGPU path uses fp16.
    encoder_model: modelId === WHISPER_LARGE_V3_TURBO_MODEL ? "fp16" : "fp32",
    decoder_model_merged: "q4",
  } as const;
}

async function loadTransformersPipeline(
  config: WhisperModelConfig,
  backend: WhisperBackend,
  onProgress: (progress: WhisperProgress) => void,
): Promise<WhisperTranscriber> {
  const { env, pipeline } = await import("@huggingface/transformers");
  env.useBrowserCache = true;

  const transcriber = await pipeline(
    "automatic-speech-recognition",
    config.modelId,
    {
      device: backend,
      revision: config.revision,
      dtype: getWhisperDtype(config.modelId, backend),
      progress_callback: (event) => {
        if (event.status === "progress") {
          onProgress({
            status: "downloading",
            file: event.file,
            progress: event.progress,
            message: `Downloading ${event.file}`,
          });
        } else if (event.status === "initiate" || event.status === "download") {
          onProgress({
            status: "downloading",
            file: event.file,
            message: `Preparing ${event.file}`,
          });
        } else if (event.status === "ready") {
          onProgress({
            status: "initializing",
            message: "Preparing the Whisper model for inference",
          });
        }
      },
    },
  );

  return transcriber as WhisperTranscriber;
}

export function createWhisperRuntime({
  loadPipeline = loadTransformersPipeline,
  hasWebGpu = () => typeof navigator !== "undefined" && "gpu" in navigator,
  now = () => performance.now(),
}: {
  loadPipeline?: PipelineLoader;
  hasWebGpu?: () => boolean;
  now?: () => number;
} = {}) {
  let transcriber: WhisperTranscriber | null = null;
  let backend: WhisperBackend | null = null;
  let activeModelId: string | null = null;
  let initialization: Promise<{
    backend: WhisperBackend;
    initializationDurationMs: number;
    modelId: string;
  }> | null = null;
  let transcriptionQueue: Promise<unknown> = Promise.resolve();

  const initialize = (
    config: WhisperModelConfig,
    onProgress: (progress: WhisperProgress) => void = () => undefined,
  ) => {
    if (transcriber && backend && activeModelId === config.modelId) {
      return Promise.resolve({
        backend,
        initializationDurationMs: 0,
        modelId: activeModelId,
      });
    }

    if (initialization) {
      return initialization;
    }

    initialization = (async () => {
      const startedAt = now();
      onProgress({
        status: "initializing",
        message: "Starting the local Whisper model",
      });

      if (transcriber?.dispose) {
        await transcriber.dispose();
      }
      transcriber = null;
      backend = null;
      activeModelId = null;

      const candidates: WhisperBackend[] = hasWebGpu()
        ? ["webgpu", "wasm"]
        : ["wasm"];
      let webGpuError: unknown;

      for (const candidate of candidates) {
        try {
          transcriber = await loadPipeline(config, candidate, onProgress);
          backend = candidate;
          activeModelId = config.modelId;
          return {
            backend: candidate,
            initializationDurationMs: now() - startedAt,
            modelId: config.modelId,
          };
        } catch (error) {
          if (candidate === "webgpu") {
            webGpuError = error;
            onProgress({
              status: "fallback",
              message: `WebGPU initialization failed (${errorMessage(error)}). Retrying with WebAssembly.`,
            });
            continue;
          }
          throw new Error(
            webGpuError
              ? `Whisper could not start with WebGPU or WebAssembly. WebAssembly error: ${errorMessage(error)}`
              : `Whisper could not start with WebAssembly: ${errorMessage(error)}`,
          );
        }
      }

      throw new Error("No compatible Whisper inference backend is available.");
    })().finally(() => {
      initialization = null;
    });

    return initialization;
  };

  const transcribe = (audio: Float32Array, language?: "en" | "ne") => {
    const task = async () => {
      if (!transcriber || !backend) {
        throw new Error("Initialize Whisper before starting transcription.");
      }

      const startedAt = now();
      const output = await transcriber(audio, {
        chunk_length_s: 30,
        stride_length_s: 5,
        task: "transcribe",
        ...(language ? { language } : {}),
      });
      const result = Array.isArray(output) ? output[0] : output;

      return {
        text: result?.text.trim() ?? "",
        inferenceDurationMs: now() - startedAt,
        backend,
      };
    };

    const queued = transcriptionQueue.then(task, task);
    transcriptionQueue = queued.catch(() => undefined);
    return queued;
  };

  return { initialize, transcribe };
}
