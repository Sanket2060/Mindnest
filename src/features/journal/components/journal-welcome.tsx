import { BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { JournalStartError } from "@/features/journal/components/journal-start-error";

type JournalWelcomeProps = {
  isStarting: boolean;
  errorMessage: string | null;
  onStart: () => void;
  onRetry: () => void;
};

export function JournalWelcome({
  isStarting,
  errorMessage,
  onStart,
  onRetry,
}: JournalWelcomeProps) {
  return (
    <section className="w-full max-w-xl text-center">
      <div className="mx-auto mb-6 flex size-12 items-center justify-center rounded-lg border bg-card text-primary">
        <BookOpen className="size-5" />
      </div>
      <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
        Let&apos;s begin
      </p>
      <h1 className="text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">
        How was your day? Let&apos;s take a moment to reflect.
      </h1>
      <p className="mx-auto mt-4 max-w-md text-sm leading-6 text-muted-foreground">
        I&apos;ll guide you through around five thoughtful questions. Move at
        your own pace—there&apos;s no need to have the perfect answer.
      </p>

      {errorMessage ? (
        <JournalStartError
          message={errorMessage}
          isRetrying={isStarting}
          onRetry={onRetry}
        />
      ) : (
        <>
          <Button
            type="button"
            size="lg"
            className="mt-8 min-w-48"
            disabled={isStarting}
            onClick={onStart}
          >
            {isStarting ? "Preparing your journal…" : "Start journaling"}
          </Button>
          <p className="mt-3 text-xs text-muted-foreground">
            About 5 questions · just a few minutes
          </p>
        </>
      )}
    </section>
  );
}
