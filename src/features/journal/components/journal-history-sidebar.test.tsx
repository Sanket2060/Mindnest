// @vitest-environment jsdom

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { JournalHistorySidebar } from "@/features/journal/components/journal-history-sidebar";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

describe("JournalHistorySidebar", () => {
  it("keeps journal history independent and empty", () => {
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
    expect(screen.getByText("Journal history")).toBeInTheDocument();
    expect(
      screen.getByText(/separate history routes are added/i),
    ).toBeInTheDocument();
    expect(screen.queryByText(/chat history/i)).not.toBeInTheDocument();
    expect(screen.getByText("One reflection each UTC day")).toBeInTheDocument();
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
