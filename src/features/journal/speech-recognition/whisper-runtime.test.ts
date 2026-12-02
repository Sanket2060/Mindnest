import { describe, expect, it, vi } from "vitest";
import {
  createWhisperRuntime,
  getWhisperDtype,
  type WhisperTranscriber,
} from "@/features/journal/speech-recognition/whisper-runtime";
import { WHISPER_LARGE_V3_TURBO_MODEL } from "@/features/journal/speech-recognition/constants";

function fakeTranscriber(text = "Namaste world") {
  return vi.fn(async () => ({ text })) as unknown as WhisperTranscriber;
}

describe("Whisper runtime", () => {
  it("uses a browser-safe fp16 encoder for Large V3 Turbo on WebGPU", () => {
    expect(getWhisperDtype(WHISPER_LARGE_V3_TURBO_MODEL, "webgpu")).toEqual({
      encoder_model: "fp16",
      decoder_model_merged: "q4",
    });
    expect(getWhisperDtype(WHISPER_LARGE_V3_TURBO_MODEL, "wasm")).toBe("q8");
  });

  it("initializes the configured model and reuses it", async () => {
    const transcriber = fakeTranscriber();
    const loadPipeline = vi.fn(async () => transcriber);
    const runtime = createWhisperRuntime({
      loadPipeline,
      hasWebGpu: () => true,
    });
    const config = { modelId: "onnx-community/whisper-tiny" };

    const [first, second] = await Promise.all([
      runtime.initialize(config),
      runtime.initialize(config),
    ]);

    expect(first.backend).toBe("webgpu");
    expect(second.backend).toBe("webgpu");
    expect(loadPipeline).toHaveBeenCalledOnce();
  });

  it("falls back from WebGPU to WebAssembly", async () => {
    const progress = vi.fn();
    const transcriber = fakeTranscriber();
    const loadPipeline = vi
      .fn()
      .mockRejectedValueOnce(new Error("GPU adapter unavailable"))
      .mockResolvedValueOnce(transcriber);
    const runtime = createWhisperRuntime({
      loadPipeline,
      hasWebGpu: () => true,
    });

    const ready = await runtime.initialize(
      { modelId: "onnx-community/whisper-tiny" },
      progress,
    );

    expect(ready.backend).toBe("wasm");
    expect(loadPipeline.mock.calls.map((call) => call[1])).toEqual([
      "webgpu",
      "wasm",
    ]);
    expect(progress).toHaveBeenCalledWith(
      expect.objectContaining({ status: "fallback" }),
    );
  });

  it("uses WebAssembly directly when WebGPU is unavailable", async () => {
    const loadPipeline = vi.fn(async () => fakeTranscriber());
    const runtime = createWhisperRuntime({
      loadPipeline,
      hasWebGpu: () => false,
    });

    await runtime.initialize({ modelId: "onnx-community/whisper-tiny" });

    expect(loadPipeline).toHaveBeenCalledWith(
      expect.anything(),
      "wasm",
      expect.any(Function),
    );
  });

  it("runs transcription locally and reports the active backend", async () => {
    const transcriber = fakeTranscriber(" नमस्ते, I feel calm. ");
    const runtime = createWhisperRuntime({
      loadPipeline: async () => transcriber,
      hasWebGpu: () => false,
      now: vi
        .fn()
        .mockReturnValueOnce(0)
        .mockReturnValueOnce(20)
        .mockReturnValueOnce(30)
        .mockReturnValueOnce(75),
    });
    await runtime.initialize({ modelId: "onnx-community/whisper-tiny" });

    const result = await runtime.transcribe(new Float32Array([0, 0.1]), "ne");

    expect(result).toEqual({
      text: "नमस्ते, I feel calm.",
      inferenceDurationMs: 45,
      backend: "wasm",
    });
    expect(transcriber).toHaveBeenCalledWith(
      expect.any(Float32Array),
      expect.objectContaining({ language: "ne", task: "transcribe" }),
    );
  });
});
