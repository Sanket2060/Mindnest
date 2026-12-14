// @vitest-environment jsdom

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { JournalHistorySidebar } from "@/features/journal/components/journal-history-sidebar";

describe("JournalHistorySidebar", () => {
  it("keeps history private for a guest", () => {
    render(
      <JournalHistorySidebar
        mobileOpen={false}
        desktopOpen
        onCloseAction={vi.fn()}
        onOpenTodayAction={vi.fn()}
        isOpeningToday={false}
      />,
    );

    expect(screen.getByLabelText("Journal history")).toBeInTheDocument();
    expect(
      within(screen.getByLabelText("Journal history")).getByRole("link", {
        name: "Mindnest home",
      }),
    ).toHaveAttribute("href", "/");
    expect(screen.getByText("Journal history")).toBeInTheDocument();
    expect(screen.getByText(/sign in to save your entry/i)).toBeInTheDocument();
    expect(screen.queryByText(/chat history/i)).not.toBeInTheDocument();
    expect(
      screen.getByText("A new entry starts at midnight UTC"),
    ).toBeInTheDocument();
  });

  it("lists completed journals and opens a selected entry", async () => {
    const user = userEvent.setup();
    const onSelectJournalAction = vi.fn();
    render(
      <JournalHistorySidebar
        mobileOpen={false}
        desktopOpen
        onCloseAction={vi.fn()}
        onOpenTodayAction={vi.fn()}
        isOpeningToday={false}
        historyEnabled
        history={[
          {
            id: "journal-id",
            journalDate: "2026-12-06",
            summary: "A calm and thoughtful day.",
            moodRating: 4,
            completedAt: "2026-12-06T12:00:00.000Z",
          },
        ]}
        selectedJournalId="journal-id"
        onSelectJournalAction={onSelectJournalAction}
      />,
    );

    expect(screen.getByText("Dec 6, 2026")).toBeInTheDocument();
    expect(screen.getByText("A calm and thoughtful day.")).toBeInTheDocument();
    expect(screen.getByLabelText("Mood: Good")).toBeInTheDocument();
    const entry = screen.getByRole("button", { name: /Dec 6, 2026/i });
    expect(entry).toHaveAttribute("aria-current", "page");

    await user.click(entry);
    expect(onSelectJournalAction).toHaveBeenCalledWith("journal-id");
  });

  it("does not leave a closed mobile sidebar focusable", () => {
    const { rerender } = render(
      <JournalHistorySidebar
        mobileOpen={false}
        desktopOpen={false}
        onCloseAction={vi.fn()}
        onOpenTodayAction={vi.fn()}
        isOpeningToday={false}
      />,
    );

    expect(screen.queryByLabelText("Journal history")).not.toBeInTheDocument();

    rerender(
      <JournalHistorySidebar
        mobileOpen
        desktopOpen={false}
        onCloseAction={vi.fn()}
        onOpenTodayAction={vi.fn()}
        isOpeningToday={false}
      />,
    );
    expect(screen.getByLabelText("Journal history")).toBeInTheDocument();
  });

  it("opens today's journal and closes from the mobile backdrop", async () => {
    const user = userEvent.setup();
    const onOpenTodayAction = vi.fn();
    const onCloseAction = vi.fn();
    render(
      <JournalHistorySidebar
        mobileOpen
        desktopOpen={false}
        onCloseAction={onCloseAction}
        onOpenTodayAction={onOpenTodayAction}
        isOpeningToday={false}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Today’s journal" }));
    expect(onOpenTodayAction).toHaveBeenCalledOnce();

    await user.click(
      screen.getAllByRole("button", { name: "Close journal history" })[0],
    );
    expect(onCloseAction).toHaveBeenCalledOnce();
  });

  it("treats the mobile panel as a dismissible dialog", async () => {
    const user = userEvent.setup();
    const onCloseAction = vi.fn();
    render(
      <JournalHistorySidebar
        mobileOpen
        desktopOpen={false}
        onCloseAction={onCloseAction}
        onOpenTodayAction={vi.fn()}
        isOpeningToday={false}
      />,
    );

    const dialog = screen.getByRole("dialog", { name: "Journal history" });
    expect(
      within(dialog).getByRole("button", { name: "Close journal history" }),
    ).toHaveFocus();

    await user.keyboard("{Escape}");
    expect(onCloseAction).toHaveBeenCalledOnce();
  });
});
