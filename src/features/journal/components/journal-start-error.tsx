import { CircleAlert, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

type JournalStartErrorProps = {
  message: string;
  isRetrying: boolean;
  onRetry: () => void;
};

export function JournalStartError({
  message,
  isRetrying,
  onRetry,
}: JournalStartErrorProps) {
  return (
    <div
      className="relative mx-auto mt-7 max-w-md overflow-hidden rounded-2xl border border-destructive/20 bg-card p-5 text-left shadow-sm"
      role="alert"
      aria-live="assertive"
    >
      <div
        className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-destructive/50 to-transparent"
        aria-hidden="true"
      />
      <div className="flex items-start gap-3.5">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
          <CircleAlert className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold">We hit a small pause</h2>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">
            {message}
          </p>
          <Button
            type="button"
            variant="outline"
            className="mt-4 gap-2 bg-background"
            disabled={isRetrying}
            onClick={onRetry}
          >
            <RefreshCw
              className={isRetrying ? "motion-safe:animate-spin" : ""}
            />
            {isRetrying ? "Trying again…" : "Try again"}
          </Button>
        </div>
      </div>
    </div>
  );
}
