import { Sparkles } from "lucide-react";

export function JournalLoading() {
  return (
    <section
      className="w-full max-w-md px-6 text-center"
      role="status"
      aria-live="polite"
      aria-label="Preparing your journal"
    >
      <div className="relative mx-auto mb-8 flex size-24 items-center justify-center">
        <div className="absolute inset-0 rounded-full bg-primary/8 motion-safe:animate-ping motion-reduce:animate-none" />
        <div className="absolute inset-2 rounded-full border border-primary/15" />
        <div className="absolute inset-2 rounded-full border-2 border-transparent border-t-primary motion-safe:animate-spin motion-reduce:animate-none" />
        <div className="relative flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/20">
          <Sparkles className="size-6 motion-safe:animate-pulse motion-reduce:animate-none" />
        </div>
      </div>

      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
        One quiet moment
      </p>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight">
        Opening your journal
      </h1>
      <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-muted-foreground">
        Bringing today&apos;s reflection into focus…
      </p>

      <div className="mt-6 flex justify-center gap-1.5" aria-hidden="true">
        <span className="size-1.5 rounded-full bg-primary/35 motion-safe:animate-pulse motion-reduce:animate-none" />
        <span className="size-1.5 rounded-full bg-primary/60 motion-safe:animate-pulse motion-reduce:animate-none [animation-delay:150ms]" />
        <span className="size-1.5 rounded-full bg-primary motion-safe:animate-pulse motion-reduce:animate-none [animation-delay:300ms]" />
      </div>
    </section>
  );
}
