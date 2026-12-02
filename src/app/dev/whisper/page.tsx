import { notFound } from "next/navigation";
import { WhisperPoc } from "@/features/journal/speech-recognition/components/whisper-poc";

export default function WhisperDevelopmentPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <WhisperPoc />;
}
