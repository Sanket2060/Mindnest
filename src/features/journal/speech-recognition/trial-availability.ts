export function isWhisperTrialAvailable({
  nodeEnv = process.env.NODE_ENV,
  vercelEnv = process.env.VERCEL_ENV,
}: {
  nodeEnv?: string;
  vercelEnv?: string;
} = {}) {
  return nodeEnv !== "production" || vercelEnv === "preview";
}

