// @vitest-environment jsdom

import { describe, expect, it, vi } from "vitest";
import {
  AudioCapture,
  getMicrophoneErrorMessage,
} from "@/features/journal/speech-recognition/audio/audio-capture";

class FakeMediaRecorder {
  static isTypeSupported = vi.fn(() => true);
  static instances: FakeMediaRecorder[] = [];

  state: RecordingState = "inactive";
  mimeType: string;
  ondataavailable: ((event: BlobEvent) => void) | null = null;
  onstop: (() => void) | null = null;
  onerror: (() => void) | null = null;
  start = vi.fn(() => {
    this.state = "recording";
  });
  stop = vi.fn(() => {
    this.ondataavailable?.({ data: new Blob(["audio"]) } as BlobEvent);
    this.state = "inactive";
    this.onstop?.();
  });

  constructor(_stream: MediaStream, options?: MediaRecorderOptions) {
    this.mimeType = options?.mimeType ?? "";
    FakeMediaRecorder.instances.push(this);
  }
}

function createStream() {
  const stop = vi.fn();
  return {
    stream: { getTracks: () => [{ stop }] } as unknown as MediaStream,
    stop,
  };
}

describe("AudioCapture", () => {
  it("records audio and releases the microphone after stopping", async () => {
    FakeMediaRecorder.instances = [];
    const { stream, stop } = createStream();
    const getUserMedia = vi.fn(async () => stream);
    const capture = new AudioCapture({
      mediaDevices: { getUserMedia },
      MediaRecorderClass: FakeMediaRecorder as unknown as typeof MediaRecorder,
    });

    await capture.start();
    const recording = await capture.stop();

    expect(getUserMedia).toHaveBeenCalledWith(
      expect.objectContaining({ audio: expect.any(Object), video: false }),
    );
    expect(recording.size).toBeGreaterThan(0);
    expect(recording.type).toBe("audio/webm;codecs=opus");
    expect(stop).toHaveBeenCalledOnce();
  });

  it("releases the microphone when recording is cancelled", async () => {
    const { stream, stop } = createStream();
    const capture = new AudioCapture({
      mediaDevices: { getUserMedia: vi.fn(async () => stream) },
      MediaRecorderClass: FakeMediaRecorder as unknown as typeof MediaRecorder,
    });

    await capture.start();
    capture.cancel();

    expect(stop).toHaveBeenCalledOnce();
  });

  it("reports microphone levels and stops visualization resources", async () => {
    const { stream } = createStream();
    const onLevel = vi.fn();
    const close = vi.fn(async () => undefined);
    const cancelFrame = vi.fn();
    let animationCallback: FrameRequestCallback | null = null;
    const requestFrame = vi.fn((callback: FrameRequestCallback) => {
      animationCallback = callback;
      return 7;
    });
    const analyser = {
      fftSize: 0,
      smoothingTimeConstant: 0,
      getByteTimeDomainData: (samples: Uint8Array) => samples.fill(sampleValue),
    };
    let sampleValue = 128;
    const resume = vi.fn(async () => undefined);
    class FakeAudioContext {
      state: AudioContextState = "suspended";
      createMediaStreamSource() {
        return { connect: vi.fn() };
      }

      createAnalyser() {
        return analyser;
      }

      close = close;
      resume = resume;
    }
    const capture = new AudioCapture({
      mediaDevices: { getUserMedia: vi.fn(async () => stream) },
      MediaRecorderClass: FakeMediaRecorder as unknown as typeof MediaRecorder,
      AudioContextClass: FakeAudioContext as unknown as typeof AudioContext,
      requestFrame,
      cancelFrame,
      onLevel,
    });

    await capture.start();
    expect(resume).toHaveBeenCalledOnce();
    expect(animationCallback).not.toBeNull();
    (animationCallback as unknown as FrameRequestCallback)(0);
    expect(onLevel).toHaveBeenLastCalledWith(0);
    sampleValue = 136;
    (animationCallback as unknown as FrameRequestCallback)(0);
    expect(onLevel).toHaveBeenLastCalledWith(expect.any(Number));
    expect(onLevel.mock.lastCall?.[0]).toBeGreaterThan(0);

    await capture.stop();
    expect(cancelFrame).toHaveBeenCalledWith(7);
    expect(close).toHaveBeenCalledOnce();
    expect(onLevel).toHaveBeenLastCalledWith(0);
  });

  it("reports unsupported browsers before requesting permission", async () => {
    const capture = new AudioCapture({
      mediaDevices: {} as Pick<MediaDevices, "getUserMedia">,
      MediaRecorderClass: FakeMediaRecorder as unknown as typeof MediaRecorder,
    });

    await expect(capture.start()).rejects.toThrow("not supported");
  });

  it("returns a useful microphone permission message", () => {
    expect(
      getMicrophoneErrorMessage(
        new DOMException("Permission denied", "NotAllowedError"),
      ),
    ).toContain("permission");
  });
});
