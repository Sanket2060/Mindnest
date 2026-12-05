export const WHISPER_SAMPLE_RATE = 16_000;

export const DEFAULT_WHISPER_MODEL =
  process.env.NEXT_PUBLIC_WHISPER_MODEL_ID ?? "onnx-community/whisper-tiny";

export const WHISPER_LARGE_V3_TURBO_MODEL =
  "onnx-community/whisper-large-v3-turbo";

export const WHISPER_MODEL_OPTIONS = [
  {
    id: "onnx-community/whisper-tiny",
    name: "Whisper Tiny",
    label: "Recommended",
    parameters: "39 million parameters",
    bestFor: "Most laptops, shorter recordings, and quick experiments.",
    importance:
      "Starts faster and uses less memory, which makes local transcription practical on more devices.",
    tradeoff:
      "Least accurate option, especially for Nepali, mixed-language speech, background noise, or unclear audio.",
  },
  {
    id: "onnx-community/whisper-base",
    name: "Whisper Base",
    label: "Better accuracy",
    parameters: "74 million parameters",
    bestFor:
      "Clearer transcripts when the device has enough memory and speed is less important.",
    importance:
      "The larger model can understand speech context more reliably and may handle difficult audio better.",
    tradeoff:
      "Requires a larger first download, more memory, and longer initialization and transcription time.",
  },
  {
    id: WHISPER_LARGE_V3_TURBO_MODEL,
    name: "Whisper Large V3 Turbo",
    label: "Highest accuracy",
    parameters: "809 million parameters",
    bestFor:
      "High-end desktops with WebGPU when multilingual accuracy matters more than startup time.",
    importance:
      "This is the strongest multilingual model offered here and is more robust for accents, noise, and difficult speech.",
    tradeoff:
      "The browser download can exceed 1 GB and needs substantially more GPU memory. It may be very slow or fail on phones, integrated graphics, and WebAssembly fallback.",
  },
] as const;

export const WHISPER_MODEL_REVISION =
  process.env.NEXT_PUBLIC_WHISPER_MODEL_REVISION ?? "main";
