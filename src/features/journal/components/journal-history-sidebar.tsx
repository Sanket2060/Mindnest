"use client";

import { BookOpen, MessageSquare, Sparkles, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

type SidebarPanelProps = {
  onCloseAction: () => void;
  onOpenTodayAction: () => void;
  isOpeningToday: boolean;
  className: string;
  modal?: boolean;
};

function SidebarPanel({
  onCloseAction,
  onOpenTodayAction,
  isOpeningToday,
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
          Serenity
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
          <span className="text-xs tabular-nums text-muted-foreground">0</span>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-4">
          <div className="mx-2 mt-3 rounded-xl border border-dashed bg-background/40 p-4 text-center">
            <MessageSquare className="mx-auto mb-2 size-4 text-muted-foreground" />
            <p className="text-xs leading-relaxed text-muted-foreground">
              Journal history will appear here after separate history routes are
              added.
            </p>
          </div>
        </div>
      </div>

      <div className="shrink-0 border-t border-sidebar-border p-3">
        <div className="flex items-center gap-3 rounded-lg bg-sidebar-accent px-3 py-2.5">
          <BookOpen className="size-4 text-primary" />
          <div>
            <p className="text-sm font-medium">Daily journal</p>
            <p className="text-xs text-muted-foreground">
              One reflection each UTC day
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
};

export function JournalHistorySidebar({
  mobileOpen,
  desktopOpen,
  onCloseAction,
  onOpenTodayAction,
  isOpeningToday,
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
        />
      )}
    </>
  );
}
