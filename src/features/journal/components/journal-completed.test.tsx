// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { JournalCompleted } from "@/features/journal/components/journal-completed";
import type { JournalWorkflowSnapshot } from "@/features/journal/types";

const completedSnapshot: JournalWorkflowSnapshot = {
  stage: "completed",
  journal: {
    id: "11111111-1111-1111-1111-111111111111",
    journalDate: "2026-12-02",
    status: "completed",
    summary: "I noticed several calm and meaningful moments today.",
    moodRating: 5,
  },
  questions: Array.from({ length: 5 }, (_, index) => ({
    number: (index + 1) as 1 | 2 | 3 | 4 | 5,
    questionText: `Completed question ${index + 1}?`,
    answerText: `Completed answer ${index + 1}.`,
  })),
  currentQuestion: null,
  progress: { answeredCount: 5, totalQuestions: 5 },
};

describe("JournalCompleted", () => {
  it("renders the final summary, mood, and read-only answers", () => {
    render(<JournalCompleted snapshot={completedSnapshot} />);

    expect(
      screen.getByRole("heading", { name: "Journal for December 2, 2026" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(completedSnapshot.journal.summary ?? ""),
    ).toBeInTheDocument();
    expect(screen.getByText("Great")).toBeInTheDocument();
    expect(screen.getByText("Completed question 1?")).toBeInTheDocument();
    expect(screen.getByText("Completed answer 5.")).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
  });
});
