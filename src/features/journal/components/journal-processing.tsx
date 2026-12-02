import { Sparkles } from "lucide-react";

export function JournalProcessing() {
  return (
    <div
      className="mt-4 flex items-center gap-3 rounded-xl border border-primary/15 bg-primary/5 px-4 py-3"
      role="status"
      aria-live="polite"
      aria-label="Saving reflection"
    >
      <div className="relative flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm shadow-primary/20">
        <span className="absolute inset-0 rounded-lg bg-primary/20 motion-safe:animate-ping motion-reduce:animate-none" />
        <Sparkles className="relative size-4 motion-safe:animate-pulse motion-reduce:animate-none" />
      </div>
      <div className="min-w-0">
        <p className="text-sm font-medium">Holding onto your reflection…</p>
        <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
          Preparing the next thoughtful question.
        </p>
      </div>
    </div>
  );
}
