"use client";

import {
  BookOpen,
  LoaderCircle,
  LockKeyhole,
  MessageSquare,
  RefreshCw,
  Sparkles,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { JOURNAL_MOOD_OPTIONS } from "@/features/journal/components/mood-selector";
import type { JournalHistoryItem } from "@/features/journal/types";

function formatHistoryDate(journalDate: string) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${journalDate}T00:00:00Z`));
}

type SidebarPanelProps = {
  onCloseAction: () => void;
  onOpenTodayAction: () => void;
  isOpeningToday: boolean;
  history: JournalHistoryItem[];
  historyEnabled: boolean;
  isLoadingHistory: boolean;
  historyErrorMessage: string | null;
  selectedJournalId: string | null;
  onSelectJournalAction: (journalId: string) => void;
  onRetryHistoryAction: () => void;
  className: string;
  modal?: boolean;
};

function SidebarPanel({
  onCloseAction,
  onOpenTodayAction,
  isOpeningToday,
  history,
  historyEnabled,
  isLoadingHistory,
  historyErrorMessage,
  selectedJournalId,
  onSelectJournalAction,
  onRetryHistoryAction,
  className,
  modal = false,
}: SidebarPanelProps) {
  const router = useRouter();

  return (
    <aside
      className={className}
      aria-label="Journal history"
      role={modal ? "dialog" : undefined}
      aria-modal={modal ? true : undefined}
      data-testid="journal-history-sidebar"
    >
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-sidebar-border px-5">
        <button
          type="button"
          className="flex items-center gap-2.5 rounded-md text-sm font-semibold tracking-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          onClick={() => router.push("/")}
        >
          <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Sparkles className="size-4" />
          </span>
          Mindnest
        </button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8 shrink-0"
          onClick={onCloseAction}
          autoFocus={modal}
        >
          <X className="size-4" />
          <span className="sr-only">Close journal history</span>
        </Button>
      </div>

      <div className="shrink-0 px-3 pt-4">
        <Button
          type="button"
          variant="outline"
          className="w-full justify-start gap-2 bg-card"
          onClick={onOpenTodayAction}
          disabled={isOpeningToday}
        >
          <BookOpen className="size-4" />
          {isOpeningToday ? "Opening today’s journal…" : "Today’s journal"}
        </Button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col px-3 pt-6">
        <div className="flex items-center justify-between px-2 pb-2">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Journal history
          </p>
          <span className="text-xs tabular-nums text-muted-foreground">
            {history.length}
          </span>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-4">
          {!historyEnabled ? (
            <div className="mx-2 mt-3 rounded-xl border border-dashed bg-background/40 p-4 text-center">
              <LockKeyhole className="mx-auto mb-2 size-4 text-muted-foreground" />
              <p className="text-sm font-medium">Your reflections live here</p>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                Answer today’s five questions, then sign in to save your entry
                and revisit it later.
              </p>
            </div>
          ) : isLoadingHistory ? (
            <div
              className="mx-2 mt-3 flex items-center justify-center gap-2 rounded-xl border bg-background/40 p-4 text-xs text-muted-foreground"
              role="status"
            >
              <LoaderCircle className="size-4 animate-spin" />
              Loading history…
            </div>
          ) : historyErrorMessage ? (
            <div className="mx-2 mt-3 rounded-xl border border-destructive/25 bg-destructive/5 p-4 text-center">
              <p className="text-xs leading-relaxed text-destructive">
                {historyErrorMessage}
              </p>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="mt-2 gap-2"
                onClick={onRetryHistoryAction}
              >
                <RefreshCw className="size-3.5" />
                Try again
              </Button>
            </div>
          ) : history.length === 0 ? (
            <div className="mx-2 mt-3 rounded-xl border border-dashed bg-background/40 p-4 text-center">
              <MessageSquare className="mx-auto mb-2 size-4 text-muted-foreground" />
              <p className="text-xs leading-relaxed text-muted-foreground">
                Your completed journals will appear here.
              </p>
            </div>
          ) : (
            <ol className="space-y-1 px-1 py-2">
              {history.map((journal) => {
                const mood = JOURNAL_MOOD_OPTIONS.find(
                  (option) => option.value === journal.moodRating,
                );
                const selected = selectedJournalId === journal.id;

                return (
                  <li key={journal.id}>
                    <button
                      type="button"
                      className={`w-full rounded-lg px-3 py-2.5 text-left outline-none transition-colors hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-ring/50 ${selected ? "bg-sidebar-accent" : ""}`}
                      aria-current={selected ? "page" : undefined}
                      onClick={() => onSelectJournalAction(journal.id)}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold">
                          {formatHistoryDate(journal.journalDate)}
                        </span>
                        {mood && (
                          <span aria-label={`Mood: ${mood.label}`}>
                            {mood.symbol}
                          </span>
                        )}
                      </span>
                      <span className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">
                        {journal.summary}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </div>

      <div className="shrink-0 border-t border-sidebar-border p-3">
        <div className="flex items-center gap-3 rounded-lg bg-sidebar-accent px-3 py-2.5">
          <BookOpen className="size-4 text-primary" />
          <div>
            <p className="text-sm font-medium">Daily journal</p>
            <p className="text-xs text-muted-foreground">
              A new entry starts at midnight UTC
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}

type JournalHistorySidebarProps = {
  mobileOpen: boolean;
  desktopOpen: boolean;
  onCloseAction: () => void;
  onOpenTodayAction: () => void;
  isOpeningToday: boolean;
  history?: JournalHistoryItem[];
  historyEnabled?: boolean;
  isLoadingHistory?: boolean;
  historyErrorMessage?: string | null;
  selectedJournalId?: string | null;
  onSelectJournalAction?: (journalId: string) => void;
  onRetryHistoryAction?: () => void;
};

export function JournalHistorySidebar({
  mobileOpen,
  desktopOpen,
  onCloseAction,
  onOpenTodayAction,
  isOpeningToday,
  history = [],
  historyEnabled = false,
  isLoadingHistory = false,
  historyErrorMessage = null,
  selectedJournalId = null,
  onSelectJournalAction = () => undefined,
  onRetryHistoryAction = () => undefined,
}: JournalHistorySidebarProps) {
  useEffect(() => {
    if (!mobileOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseAction();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen, onCloseAction]);

  return (
    <>
      {mobileOpen && (
        <>
          <button
            type="button"
            aria-label="Close journal history"
            className="fixed inset-0 z-40 bg-foreground/25 backdrop-blur-[1px] md:hidden"
            onClick={onCloseAction}
          />
          <SidebarPanel
            className="fixed inset-y-0 left-0 z-50 flex w-[min(18rem,calc(100vw-2.5rem))] flex-col border-r border-sidebar-border bg-sidebar shadow-xl md:hidden"
            onCloseAction={onCloseAction}
            onOpenTodayAction={onOpenTodayAction}
            isOpeningToday={isOpeningToday}
            history={history}
            historyEnabled={historyEnabled}
            isLoadingHistory={isLoadingHistory}
            historyErrorMessage={historyErrorMessage}
            selectedJournalId={selectedJournalId}
            onSelectJournalAction={onSelectJournalAction}
            onRetryHistoryAction={onRetryHistoryAction}
            modal
          />
        </>
      )}

      {desktopOpen && (
        <SidebarPanel
          className="hidden h-dvh w-72 shrink-0 flex-col border-r border-sidebar-border bg-sidebar md:flex"
          onCloseAction={onCloseAction}
          onOpenTodayAction={onOpenTodayAction}
          isOpeningToday={isOpeningToday}
          history={history}
          historyEnabled={historyEnabled}
          isLoadingHistory={isLoadingHistory}
          historyErrorMessage={historyErrorMessage}
          selectedJournalId={selectedJournalId}
          onSelectJournalAction={onSelectJournalAction}
          onRetryHistoryAction={onRetryHistoryAction}
        />
      )}
    </>
  );
}
