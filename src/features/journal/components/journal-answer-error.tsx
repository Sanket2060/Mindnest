import { CircleAlert, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

type JournalAnswerErrorProps = {
  message: string;
  onRetry: () => void;
};

export function JournalAnswerError({
  message,
  onRetry,
}: JournalAnswerErrorProps) {
  return (
    <div
      className="mt-4 flex items-start gap-3 rounded-xl border border-destructive/20 bg-destructive/5 p-3.5"
      role="alert"
    >
      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
        <CircleAlert className="size-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">Your words are still safe here</p>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">
          {message}
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-3 gap-1.5 bg-background"
          onClick={onRetry}
        >
          <RefreshCw className="size-3.5" />
          Retry same answer
        </Button>
      </div>
    </div>
  );
}
