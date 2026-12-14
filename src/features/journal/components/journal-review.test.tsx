// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { JournalReview } from "@/features/journal/components/journal-review";
import type { JournalWorkflowSnapshot } from "@/features/journal/types";

const reviewSnapshot: JournalWorkflowSnapshot = {
  stage: "review",
  journal: {
    id: "11111111-1111-1111-1111-111111111111",
    journalDate: "2026-12-02",
    status: "in_progress",
    summary: "I slowed down and noticed the good parts of my day.",
    moodRating: 4,
  },
  questions: Array.from({ length: 5 }, (_, index) => ({
    number: (index + 1) as 1 | 2 | 3 | 4 | 5,
    questionText: `Reflection question ${index + 1}?`,
    answerText: `Reflection answer ${index + 1}.`,
  })),
  currentQuestion: null,
  progress: { answeredCount: 5, totalQuestions: 5 },
};

describe("JournalReview", () => {
  it("initializes the editable summary and mood from the server snapshot", () => {
    render(<JournalReview snapshot={reviewSnapshot} onSaveAction={vi.fn()} />);

    expect(screen.getByLabelText("Your journal summary")).toHaveValue(
      reviewSnapshot.journal.summary,
    );
    expect(screen.getByRole("radio", { name: "Good" })).toBeChecked();
    expect(screen.getByText("Selected mood: Good")).toBeInTheDocument();
  });

  it("keeps answers collapsed until requested", async () => {
    const user = userEvent.setup();
    render(<JournalReview snapshot={reviewSnapshot} onSaveAction={vi.fn()} />);

    expect(
      screen.queryByText("Reflection question 1?"),
    ).not.toBeInTheDocument();
    const toggle = screen.getByRole("button", { name: /Review answers/ });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Reflection question 1?")).toBeInTheDocument();
    expect(screen.getByText("Reflection answer 5.")).toBeInTheDocument();
    expect(screen.getAllByRole("textbox")).toHaveLength(1);
  });

  it("lets a person revise an answer before saving", async () => {
    const user = userEvent.setup();
    const onSaveAnswerAction = vi.fn().mockResolvedValue(reviewSnapshot);
    render(
      <JournalReview
        snapshot={reviewSnapshot}
        onSaveAction={vi.fn()}
        onSaveAnswerAction={onSaveAnswerAction}
      />,
    );

    await user.click(screen.getByRole("button", { name: /Review answers/ }));
    await user.click(screen.getByRole("button", { name: "Edit answer 2" }));
    const answer = screen.getByRole("textbox", {
      name: "Answer to question 2",
    });
    await user.clear(answer);
    await user.type(answer, "A more accurate reflection.");
    expect(screen.getByRole("button", { name: "Save journal" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Update answer" }));

    expect(onSaveAnswerAction).toHaveBeenCalledWith({
      questionNumber: 2,
      answerText: "A more accurate reflection.",
    });
  });

  it("keeps personally edited review fields when suggestions refresh", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <JournalReview snapshot={reviewSnapshot} onSaveAction={vi.fn()} />,
    );
    const summary = screen.getByLabelText("Your journal summary");
    await user.clear(summary);
    await user.type(summary, "My own summary");
    await user.click(screen.getByRole("radio", { name: "Great" }));

    rerender(
      <JournalReview
        snapshot={{
          ...reviewSnapshot,
          journal: {
            ...reviewSnapshot.journal,
            summary: "A refreshed suggestion",
            moodRating: 2,
          },
        }}
        onSaveAction={vi.fn()}
      />,
    );

    expect(summary).toHaveValue("My own summary");
    expect(screen.getByRole("radio", { name: "Great" })).toBeChecked();
  });

  it("submits edited review values", async () => {
    const user = userEvent.setup();
    const onSaveAction = vi.fn();
    render(
      <JournalReview snapshot={reviewSnapshot} onSaveAction={onSaveAction} />,
    );

    const summary = screen.getByLabelText("Your journal summary");
    await user.clear(summary);
    await user.type(summary, "A more accurate summary.");
    await user.click(screen.getByRole("radio", { name: "Great" }));
    await user.click(screen.getByRole("button", { name: "Save journal" }));

    expect(onSaveAction).toHaveBeenCalledWith({
      summary: "A more accurate summary.",
      moodRating: 5,
    });
  });

  it("rejects an empty summary", async () => {
    const user = userEvent.setup();
    const onSaveAction = vi.fn();
    render(
      <JournalReview snapshot={reviewSnapshot} onSaveAction={onSaveAction} />,
    );

    await user.clear(screen.getByLabelText("Your journal summary"));
    await user.click(screen.getByRole("button", { name: "Save journal" }));

    expect(onSaveAction).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Your journal summary")).toHaveFocus();
    expect(
      screen.getByText("Add a short summary before saving your journal."),
    ).toHaveAttribute("role", "alert");
  });

  it("keeps final saving disabled until the completion step is connected", () => {
    render(<JournalReview snapshot={reviewSnapshot} />);

    expect(screen.getByRole("button", { name: "Save journal" })).toBeDisabled();
  });

  it("explains the sign-in step before a guest saves", () => {
    render(
      <JournalReview
        snapshot={reviewSnapshot}
        onSaveAction={vi.fn()}
        requiresSignIn
      />,
    );
    expect(
      screen.getByText(/Sign in with Google to save and revisit/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Sign in to save" }),
    ).toBeEnabled();
  });

  it("preserves edits and offers retry after completion fails", async () => {
    const user = userEvent.setup();
    const onRetryAction = vi.fn();
    render(
      <JournalReview
        snapshot={reviewSnapshot}
        onSaveAction={vi.fn()}
        completionErrorMessage="We couldn't finish saving your journal."
        onRetryAction={onRetryAction}
      />,
    );

    const summary = screen.getByLabelText("Your journal summary");
    await user.clear(summary);
    await user.type(summary, "My unsaved edited summary.");
    await user.click(screen.getByRole("button", { name: "Retry same review" }));

    expect(summary).toHaveValue("My unsaved edited summary.");
    expect(onRetryAction).toHaveBeenCalledOnce();
  });

  it("locks editing while the completion request is pending", () => {
    render(
      <JournalReview
        snapshot={reviewSnapshot}
        onSaveAction={vi.fn()}
        isSaving
      />,
    );

    const summary = screen.getByLabelText("Your journal summary");
    expect(summary).toBeDisabled();
    expect(summary.closest("form")).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("radio", { name: "Good" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Saving…" })).toBeDisabled();
  });
});
