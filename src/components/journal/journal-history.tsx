"use client";

import { BookOpen, X, Frown, Smile, Meh } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface JournalHistoryEntry {
  id: string;
  date: string;
  preview: string;
  mood: number;
  themes: string[];
}

interface JournalHistoryProps {
  open: boolean;
  onClose: () => void;
  journals: JournalHistoryEntry[];
  onSelect: (id: string) => void;
}

function MoodIcon({ mood }: { mood: number }) {
  if (mood >= 7) return <Smile className="size-3.5 text-primary" />;
  if (mood >= 4) return <Meh className="size-3.5 text-muted-foreground" />;
  return <Frown className="size-3.5 text-muted-foreground/60" />;
}

export function JournalHistory({
  open,
  onClose,
  journals,
  onSelect,
}: JournalHistoryProps) {
  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
    });
  };

  return (
    <>
      {/* Backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
          onClick={onClose}
        />
      )}

      {/* Panel */}
      <aside
        className={cn(
          "fixed inset-y-0 right-0 z-50 w-80 bg-background border-l border-border flex flex-col transition-transform duration-200 ease-in-out",
          "md:static md:translate-x-0",
          open ? "translate-x-0" : "translate-x-full md:hidden"
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div className="flex items-center gap-2">
            <BookOpen className="size-4 text-primary" />
            <h2 className="text-sm font-medium">Previous Journals</h2>
          </div>
          <Button
            onClick={onClose}
            variant="ghost"
            size="icon"
            className="size-7 md:hidden"
          >
            <X className="size-3.5" />
          </Button>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto">
          {journals.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full px-6 text-center">
              <BookOpen className="size-8 text-muted-foreground/30 mb-3" />
              <p className="text-sm text-muted-foreground">
                No previous journals yet.
              </p>
              <p className="text-xs text-muted-foreground/60 mt-1">
                Your reflections will appear here.
              </p>
            </div>
          ) : (
            <div className="p-3 space-y-1">
              {journals.map((journal) => (
                <button
                  key={journal.id}
                  onClick={() => onSelect(journal.id)}
                  className="w-full text-left p-3.5 rounded-lg hover:bg-muted/60 transition-colors group"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-sm font-medium text-foreground">
                      {formatDate(journal.date)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <MoodIcon mood={journal.mood} />
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {journal.mood}/10
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed mb-2">
                    &ldquo;{journal.preview}&rdquo;
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {journal.themes.slice(0, 3).map((theme) => (
                      <span
                        key={theme}
                        className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-secondary text-secondary-foreground"
                      >
                        {theme}
                      </span>
                    ))}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
