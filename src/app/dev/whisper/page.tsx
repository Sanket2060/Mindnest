import { notFound } from "next/navigation";
import { WhisperPoc } from "@/features/journal/speech-recognition/components/whisper-poc";
import { isWhisperTrialAvailable } from "@/features/journal/speech-recognition/trial-availability";

export default function WhisperDevelopmentPage() {
  if (!isWhisperTrialAvailable()) {
    notFound();
  }

  return <WhisperPoc />;
}
