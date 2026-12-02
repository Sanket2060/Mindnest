import { Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";

type QuestionSpeechControlProps = {
  isSupported: boolean;
  isSpeaking: boolean;
  onReplay: () => void;
  onStop: () => void;
};

export function QuestionSpeechControl({
  isSupported,
  isSpeaking,
  onReplay,
  onStop,
}: QuestionSpeechControlProps) {
  if (!isSupported) {
    return null;
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="mt-3 gap-2 text-muted-foreground hover:text-foreground"
      aria-pressed={isSpeaking}
      onClick={isSpeaking ? onStop : onReplay}
    >
      {isSpeaking ? (
        <VolumeX className="size-3.5" />
      ) : (
        <Volume2 className="size-3.5" />
      )}
      {isSpeaking ? "Stop question audio" : "Replay question"}
    </Button>
  );
}
