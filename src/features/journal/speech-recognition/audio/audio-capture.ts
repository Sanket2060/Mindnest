const PREFERRED_AUDIO_TYPES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4",
];

type AudioCaptureDependencies = {
  mediaDevices?: Pick<MediaDevices, "getUserMedia">;
  MediaRecorderClass?: typeof MediaRecorder;
  AudioContextClass?: typeof AudioContext;
  requestFrame?: typeof requestAnimationFrame;
  cancelFrame?: typeof cancelAnimationFrame;
  onLevel?: (level: number) => void;
};

function getSupportedMimeType(Recorder: typeof MediaRecorder) {
  return PREFERRED_AUDIO_TYPES.find((type) => Recorder.isTypeSupported(type));
}

function stopStream(stream: MediaStream | null) {
  stream?.getTracks().forEach((track) => track.stop());
}

export function isAudioCaptureSupported() {
  return (
    typeof navigator !== "undefined" &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== "undefined"
  );
}

export function getMicrophoneErrorMessage(error: unknown) {
  if (
    error instanceof DOMException &&
    (error.name === "NotAllowedError" || error.name === "SecurityError")
  ) {
    return "Microphone access was blocked. Allow microphone permission and try again.";
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return "The microphone could not be started in this browser.";
}

export class AudioCapture {
  private stream: MediaStream | null = null;
  private recorder: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private audioContext: AudioContext | null = null;
  private animationFrame: number | null = null;

  constructor(private readonly dependencies: AudioCaptureDependencies = {}) {}

  async start() {
    if (this.recorder) {
      throw new Error("The microphone is already recording.");
    }

    const mediaDevices =
      this.dependencies.mediaDevices ??
      (typeof navigator !== "undefined" ? navigator.mediaDevices : undefined);
    const Recorder =
      this.dependencies.MediaRecorderClass ??
      (typeof MediaRecorder !== "undefined" ? MediaRecorder : undefined);

    if (!mediaDevices?.getUserMedia || !Recorder) {
      throw new Error(
        "Live recording is not supported in this browser. You can still use an audio file.",
      );
    }

    this.stream = await mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
      },
      video: false,
    });

    try {
      const mimeType = getSupportedMimeType(Recorder);
      this.recorder = new Recorder(
        this.stream,
        mimeType ? { mimeType } : undefined,
      );
      this.chunks = [];
      this.recorder.ondataavailable = (event) => {
        if (event.data.size > 0) this.chunks.push(event.data);
      };
      this.recorder.start();
      this.startLevelMeter();
    } catch (error) {
      this.release();
      throw error;
    }
  }

  stop() {
    const recorder = this.recorder;
    if (!recorder || recorder.state === "inactive") {
      return Promise.reject(new Error("The microphone is not recording."));
    }

    return new Promise<Blob>((resolve, reject) => {
      recorder.onstop = () => {
        const recording = new Blob(this.chunks, {
          type: recorder.mimeType || "audio/webm",
        });
        this.release();
        resolve(recording);
      };
      recorder.onerror = () => {
        this.release();
        reject(new Error("The browser could not finish the recording."));
      };
      recorder.stop();
    });
  }

  cancel() {
    const recorder = this.recorder;
    if (recorder && recorder.state !== "inactive") {
      recorder.ondataavailable = null;
      recorder.onstop = null;
      recorder.onerror = null;
      recorder.stop();
    }
    this.release();
  }

  private release() {
    const cancelFrame =
      this.dependencies.cancelFrame ??
      (typeof cancelAnimationFrame !== "undefined"
        ? cancelAnimationFrame
        : undefined);
    if (this.animationFrame !== null) {
      cancelFrame?.(this.animationFrame);
      this.animationFrame = null;
    }
    if (this.audioContext) {
      void this.audioContext.close();
      this.audioContext = null;
    }
    this.dependencies.onLevel?.(0);
    stopStream(this.stream);
    if (this.recorder) {
      this.recorder.ondataavailable = null;
      this.recorder.onstop = null;
      this.recorder.onerror = null;
    }
    this.stream = null;
    this.recorder = null;
    this.chunks = [];
  }

  private startLevelMeter() {
    if (!this.stream || !this.dependencies.onLevel) return;

    const Context =
      this.dependencies.AudioContextClass ??
      (typeof AudioContext !== "undefined" ? AudioContext : undefined);
    const requestFrame =
      this.dependencies.requestFrame ??
      (typeof requestAnimationFrame !== "undefined"
        ? requestAnimationFrame
        : undefined);
    if (!Context || !requestFrame) return;

    this.audioContext = new Context();
    if (this.audioContext.state === "suspended") {
      void this.audioContext.resume().catch(() => undefined);
    }
    const source = this.audioContext.createMediaStreamSource(this.stream);
    const analyser = this.audioContext.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.35;
    source.connect(analyser);
    const samples = new Uint8Array(analyser.fftSize);

    const update = () => {
      analyser.getByteTimeDomainData(samples);
      let sumOfSquares = 0;
      for (const sample of samples) {
        const normalized = (sample - 128) / 128;
        sumOfSquares += normalized * normalized;
      }
      const rms = Math.sqrt(sumOfSquares / samples.length);
      // Remove the microphone's idle noise floor, then make normal speech
      // visible without showing movement when the room is quiet.
      this.dependencies.onLevel?.(Math.min(1, Math.max(0, (rms - 0.012) * 12)));
      this.animationFrame = requestFrame(update);
    };

    this.animationFrame = requestFrame(update);
  }
}
