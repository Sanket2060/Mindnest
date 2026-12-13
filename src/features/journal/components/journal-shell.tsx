import type { ReactNode } from "react";
import { CalendarDays, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LogoutButton } from "@/features/auth/components/logout-button";
import { JournalHistorySidebar } from "@/features/journal/components/journal-history-sidebar";
import type { JournalHistoryItem } from "@/features/journal/types";

type JournalShellProps = {
  children: ReactNode;
  today: string;
  hasJournal: boolean;
  mobileHistoryOpen: boolean;
  desktopHistoryOpen: boolean;
  isOpeningToday: boolean;
  onOpenHistoryAction: () => void;
  onCloseHistoryAction: () => void;
  onOpenTodayAction: () => void;
  history?: JournalHistoryItem[];
  historyEnabled?: boolean;
  isLoadingHistory?: boolean;
  historyErrorMessage?: string | null;
  selectedJournalId?: string | null;
  onSelectJournalAction?: (journalId: string) => void;
  onRetryHistoryAction?: () => void;
};

export function JournalShell({
  children,
  today,
  hasJournal,
  mobileHistoryOpen,
  desktopHistoryOpen,
  isOpeningToday,
  onOpenHistoryAction,
  onCloseHistoryAction,
  onOpenTodayAction,
  history = [],
  historyEnabled = false,
  isLoadingHistory = false,
  historyErrorMessage = null,
  selectedJournalId = null,
  onSelectJournalAction = () => undefined,
  onRetryHistoryAction = () => undefined,
}: JournalShellProps) {
  return (
    <div
      className="flex h-dvh min-h-0 overflow-hidden bg-background text-foreground"
      data-testid="journal-shell"
    >
      <JournalHistorySidebar
        mobileOpen={mobileHistoryOpen}
        desktopOpen={desktopHistoryOpen}
        onCloseAction={onCloseHistoryAction}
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

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-16 shrink-0 items-center justify-between border-b bg-background/95 px-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={`size-9 shrink-0 ${desktopHistoryOpen ? "md:hidden" : "md:inline-flex"}`}
              onClick={onOpenHistoryAction}
            >
              <Menu className="size-4" />
              <span className="sr-only">Open journal history</span>
            </Button>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">Journal</p>
              <p className="hidden truncate text-xs text-muted-foreground sm:block">
                {hasJournal
                  ? "Speak freely. Take your time."
                  : "A few minutes to reflect on your day."}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
            <div className="hidden items-center gap-2 min-[390px]:flex">
              <CalendarDays className="size-4" />
              <span title="Journal dates follow UTC">{today} UTC</span>
            </div>
            <LogoutButton />
          </div>
        </header>

        <main
          className="flex min-h-0 flex-1 items-center justify-center overflow-hidden px-3 py-3 sm:px-6 sm:py-5 lg:px-8"
          data-testid="journal-content"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
