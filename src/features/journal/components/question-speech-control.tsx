import { LoaderCircle, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";

type QuestionSpeechControlProps = {
  isSupported: boolean;
  isLoading: boolean;
  isSpeaking: boolean;
  error?: string | null;
  onReplay: () => void;
  onStop: () => void;
};

export function QuestionSpeechControl({
  isSupported,
  isLoading,
  isSpeaking,
  error,
  onReplay,
  onStop,
}: QuestionSpeechControlProps) {
  if (!isSupported) {
    return null;
  }

  return (
    <div className="mt-3 flex flex-col items-center">
      <Button
        data-question-speech-control
        type="button"
        variant="ghost"
        size="sm"
        className="gap-2 text-muted-foreground hover:text-foreground"
        aria-pressed={isSpeaking || isLoading}
        disabled={isLoading}
        onClick={isSpeaking || isLoading ? onStop : onReplay}
      >
        {isLoading ? (
          <LoaderCircle className="size-3.5 animate-spin" />
        ) : isSpeaking ? (
          <VolumeX className="size-3.5" />
        ) : (
          <Volume2 className="size-3.5" />
        )}
        {isLoading
          ? "Preparing natural voice…"
          : isSpeaking
            ? "Stop question audio"
            : "Play question"}
      </Button>
      {error && (
        <p className="text-xs text-muted-foreground" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
