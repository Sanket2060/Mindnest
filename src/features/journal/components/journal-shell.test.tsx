// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { JournalShell } from "@/features/journal/components/journal-shell";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

describe("JournalShell", () => {
  it("keeps the outer viewport fixed and scrolling inside content panels", () => {
    render(
      <JournalShell
        today="Wednesday, December 2"
        hasJournal={false}
        mobileHistoryOpen={false}
        desktopHistoryOpen={false}
        isOpeningToday={false}
        onOpenHistoryAction={vi.fn()}
        onCloseHistoryAction={vi.fn()}
        onOpenTodayAction={vi.fn()}
      >
        <div>Journal content</div>
      </JournalShell>,
    );

    expect(screen.getByTestId("journal-shell")).toHaveClass(
      "h-dvh",
      "overflow-hidden",
      "min-h-0",
    );
    expect(screen.getByTestId("journal-content")).toHaveClass(
      "min-h-0",
      "overflow-hidden",
    );
    expect(screen.getByText("Journal content")).toBeInTheDocument();
  });
});
