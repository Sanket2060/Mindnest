"use client";

import { BookOpen, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface SessionCompletionProps {
  onViewJournal: () => void;
  onDone: () => void;
}

export function SessionCompletion({
  onViewJournal,
  onDone,
}: SessionCompletionProps) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] px-4 animate-journal-fade-in">
      <div className="flex flex-col items-center text-center max-w-sm">
        <div className="size-14 rounded-full bg-primary/10 flex items-center justify-center mb-6">
          <BookOpen className="size-6 text-primary" />
        </div>

        <h2 className="text-xl font-medium text-foreground mb-2">
          You made space for yourself today.
        </h2>
        <p className="text-sm text-muted-foreground mb-8">
          Your journal is ready.
        </p>

        <div className="flex flex-col gap-2.5 w-full">
          <Button
            onClick={onViewJournal}
            className="h-10 px-6 gap-2"
          >
            View Today&apos;s Journal
            <ArrowRight className="size-4" />
          </Button>
          <Button
            onClick={onDone}
            variant="ghost"
            className="h-9 text-muted-foreground"
          >
            Done
          </Button>
        </div>
      </div>
    </div>
  );
}
