"use client";

import { ArrowLeft, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface JournalEntry {
  date: string;
  content: string;
  mood: number;
  stress: number;
  themes: string[];
}

interface JournalResultProps {
  journal: JournalEntry;
  onBack: () => void;
}

function ScoreIndicator({ label, value }: { label: string; value: number }) {
  const percentage = (value / 10) * 100;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">{label}</span>
        <span className="text-xs font-medium text-foreground tabular-nums">
          {value} / 10
        </span>
      </div>
      <div className="h-1 w-full bg-border rounded-full overflow-hidden">
        <div
          className="h-full bg-primary/50 rounded-full transition-all duration-500"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

export function JournalResult({ journal, onBack }: JournalResultProps) {
  const formattedDate = new Date(journal.date).toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="w-full max-w-xl mx-auto px-4 py-8 sm:px-6 sm:py-12 animate-journal-fade-in">
      {/* Back button */}
      <Button
        onClick={onBack}
        variant="ghost"
        className="mb-8 gap-1.5 text-muted-foreground hover:text-foreground h-8"
      >
        <ArrowLeft className="size-3.5" />
        Back
      </Button>

      {/* Journal header */}
      <div className="mb-8">
        <div className="flex items-center gap-2.5 mb-1">
          <BookOpen className="size-4 text-primary" />
          <h1 className="text-lg font-medium text-foreground">
            My Day
          </h1>
        </div>
        <p className="text-sm text-muted-foreground">{formattedDate}</p>
      </div>

      {/* Journal content */}
      <div className="mb-10">
        <h2 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-4">
          Today&apos;s Reflection
        </h2>
        <div className="bg-card border border-border rounded-xl p-6">
          <p className="text-sm text-foreground/85 leading-[1.8] whitespace-pre-line">
            {journal.content}
          </p>
        </div>
      </div>

      {/* How your day felt */}
      <div className="mb-8">
        <h2 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-4">
          How Your Day Felt
        </h2>
        <div className="bg-card border border-border rounded-xl p-5 space-y-4">
          <ScoreIndicator label="Mood" value={journal.mood} />
          <ScoreIndicator label="Stress" value={journal.stress} />
        </div>
      </div>

      {/* Themes */}
      {journal.themes.length > 0 && (
        <div>
          <h2 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">
            Themes from Today
          </h2>
          <div className="flex flex-wrap gap-2">
            {journal.themes.map((theme) => (
              <span
                key={theme}
                className={cn(
                  "inline-flex items-center px-3 py-1 rounded-full text-xs font-medium",
                  "bg-secondary text-secondary-foreground"
                )}
              >
                {theme}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
