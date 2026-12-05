import { WHISPER_SAMPLE_RATE } from "@/features/journal/speech-recognition/constants";

function downmix(buffer: AudioBuffer) {
  const mono = new Float32Array(buffer.length);
  for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
    const samples = buffer.getChannelData(channel);
    for (let index = 0; index < samples.length; index += 1) {
      mono[index] += samples[index] / buffer.numberOfChannels;
    }
  }
  return mono;
}

export async function decodeAudioFile(file: Blob) {
  const context = new AudioContext();
  try {
    const decoded = await context.decodeAudioData(await file.arrayBuffer());
    if (decoded.sampleRate === WHISPER_SAMPLE_RATE) {
      return downmix(decoded);
    }

    const frameCount = Math.ceil(decoded.duration * WHISPER_SAMPLE_RATE);
    const offline = new OfflineAudioContext(1, frameCount, WHISPER_SAMPLE_RATE);
    const source = offline.createBufferSource();
    source.buffer = decoded;
    source.connect(offline.destination);
    source.start();
    return downmix(await offline.startRendering());
  } finally {
    await context.close();
  }
}
