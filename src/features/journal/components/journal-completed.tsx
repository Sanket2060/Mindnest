import { BookOpenCheck, CalendarDays, Check, LockKeyhole } from "lucide-react";
import { JOURNAL_MOOD_OPTIONS } from "@/features/journal/components/mood-selector";
import type { JournalWorkflowSnapshot } from "@/features/journal/types";

type JournalCompletedProps = {
  snapshot: JournalWorkflowSnapshot;
};

export function JournalCompleted({ snapshot }: JournalCompletedProps) {
  const mood = JOURNAL_MOOD_OPTIONS.find(
    (option) => option.value === snapshot.journal.moodRating,
  );
  const journalDate = new Intl.DateTimeFormat("en", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${snapshot.journal.journalDate}T00:00:00Z`));

  return (
    <section className="flex max-h-full w-full max-w-4xl flex-col">
      <div className="mb-4 shrink-0 text-center">
        <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/20">
          <Check className="size-6" />
        </div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
          Saved safely
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">
          Today&apos;s journal is saved
        </h1>
        <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
          Your reflection is complete. You can read it here whenever you need to
          revisit the day.
        </p>
      </div>

      <div className="min-h-0 overflow-y-auto rounded-2xl border bg-card shadow-sm">
        <div className="grid gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
          <div className="space-y-5">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <CalendarDays className="size-4" />
              <span>{journalDate}</span>
            </div>

            <div className="rounded-xl border bg-background p-4">
              <div className="flex items-center gap-2">
                <BookOpenCheck className="size-4 text-primary" />
                <h2 className="text-sm font-semibold">Final summary</h2>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-muted-foreground">
                {snapshot.journal.summary}
              </p>
            </div>

            {mood && (
              <div className="flex items-center gap-3 rounded-xl border bg-primary/5 p-4">
                <span className="text-3xl" aria-hidden="true">
                  {mood.symbol}
                </span>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    Final mood
                  </p>
                  <p className="text-sm font-semibold">{mood.label}</p>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-xl border bg-background/70 p-4">
            <div className="flex items-center gap-2">
              <LockKeyhole className="size-4 text-muted-foreground" />
              <h2 className="text-sm font-semibold">Questions and answers</h2>
            </div>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              This completed entry is read-only.
            </p>

            <ol className="mt-4 space-y-3">
              {snapshot.questions.map((question) => (
                <li
                  key={question.number}
                  className="rounded-lg border bg-card p-3"
                >
                  <p className="text-xs font-semibold text-primary">
                    Question {question.number}
                  </p>
                  <p className="mt-1 text-sm font-medium leading-5">
                    {question.questionText}
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                    {question.answerText || "No answer recorded."}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
