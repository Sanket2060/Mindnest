import { describe, expect, it, vi } from "vitest";
import { WhisperWorkerClient } from "@/features/journal/speech-recognition/whisper-worker-client";
import type { WhisperWorkerResponse } from "@/features/journal/speech-recognition/types";

class FakeWorker {
  listener: ((event: MessageEvent<WhisperWorkerResponse>) => void) | null =
    null;
  postMessage = vi.fn();
  terminate = vi.fn();
  addEventListener = vi.fn(
    (_type: string, listener: EventListenerOrEventListenerObject) => {
      this.listener = listener as (
        event: MessageEvent<WhisperWorkerResponse>,
      ) => void;
    },
  );
  removeEventListener = vi.fn();

  emit(data: WhisperWorkerResponse) {
    this.listener?.({ data } as MessageEvent<WhisperWorkerResponse>);
  }
}

describe("Whisper worker client", () => {
  it("correlates progress and initialization responses", async () => {
    const worker = new FakeWorker();
    const client = new WhisperWorkerClient(worker);
    const onProgress = vi.fn();
    client.onProgress(onProgress);

    const pending = client.initialize({ modelId: "test-model" });
    const request = worker.postMessage.mock.calls[0][0];
    worker.emit({
      id: request.id,
      type: "progress",
      progress: { status: "initializing", message: "Loading" },
    });
    worker.emit({
      id: request.id,
      type: "ready",
      modelId: "test-model",
      backend: "wasm",
      initializationDurationMs: 12,
    });

    await expect(pending).resolves.toEqual(
      expect.objectContaining({ backend: "wasm" }),
    );
    expect(onProgress).toHaveBeenCalledWith(
      expect.objectContaining({ message: "Loading" }),
    );
  });

  it("transfers audio buffers and releases worker resources", async () => {
    const worker = new FakeWorker();
    const client = new WhisperWorkerClient(worker);
    const audio = new Float32Array([0, 0.2]);

    const pending = client.transcribe(audio);
    const [request, transfer] = worker.postMessage.mock.calls[0];
    expect(transfer).toEqual([audio.buffer]);
    worker.emit({
      id: request.id,
      type: "result",
      text: "hello",
      backend: "webgpu",
      inferenceDurationMs: 4,
    });
    await expect(pending).resolves.toEqual(
      expect.objectContaining({ text: "hello" }),
    );

    client.terminate();
    expect(worker.terminate).toHaveBeenCalledOnce();
    expect(worker.removeEventListener).toHaveBeenCalledOnce();
  });
});
