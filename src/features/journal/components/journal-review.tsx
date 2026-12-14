"use client";

import { useRef, useState } from "react";
import { BookOpenCheck, Check, ChevronDown, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { JournalCompletionError } from "@/features/journal/components/journal-completion-error";
import {
  MoodSelector,
  JOURNAL_MOOD_OPTIONS,
} from "@/features/journal/components/mood-selector";
import type {
  JournalMoodRating,
  JournalQuestionNumber,
} from "@/features/journal/constants";
import type { JournalWorkflowSnapshot } from "@/features/journal/types";
import type {
  CompleteJournalInput,
  SubmitJournalAnswerInput,
} from "@/features/journal/validation";

type JournalReviewProps = {
  snapshot: JournalWorkflowSnapshot;
  onSaveAction?: (input: CompleteJournalInput) => void | Promise<void>;
  completionErrorMessage?: string | null;
  onRetryAction?: () => void | Promise<void>;
  isSaving?: boolean;
  onSaveAnswerAction?: (input: SubmitJournalAnswerInput) => Promise<unknown>;
  isRevisingAnswer?: boolean;
  revisionErrorMessage?: string | null;
  requiresSignIn?: boolean;
};

export function JournalReview({
  snapshot,
  onSaveAction,
  completionErrorMessage = null,
  onRetryAction,
  isSaving = false,
  onSaveAnswerAction,
  isRevisingAnswer = false,
  revisionErrorMessage = null,
  requiresSignIn = false,
}: JournalReviewProps) {
  const [summaryEdit, setSummaryEdit] = useState<string | null>(null);
  const [moodEdit, setMoodEdit] = useState<JournalMoodRating | null>(null);
  const summary = summaryEdit ?? snapshot.journal.summary ?? "";
  const moodRating = moodEdit ?? snapshot.journal.moodRating;
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [moodError, setMoodError] = useState<string | null>(null);
  const [editingQuestion, setEditingQuestion] =
    useState<JournalQuestionNumber | null>(null);
  const [answerDraft, setAnswerDraft] = useState("");
  const [answerError, setAnswerError] = useState<string | null>(null);
  const [answersOpen, setAnswersOpen] = useState(false);
  const summaryRef = useRef<HTMLTextAreaElement>(null);

  const handleSaveAnswer = async () => {
    if (!editingQuestion || !onSaveAnswerAction) return;
    const answerText = answerDraft.trim();
    if (!answerText) {
      setAnswerError("Add a reflection before saving this answer.");
      return;
    }
    setAnswerError(null);
    try {
      await onSaveAnswerAction({ questionNumber: editingQuestion, answerText });
      setEditingQuestion(null);
    } catch {
      // The parent shows the request error without discarding the draft.
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedSummary = summary.trim();

    if (!trimmedSummary) {
      setSummaryError("Add a short summary before saving your journal.");
    }
    if (!moodRating) {
      setMoodError("Choose a mood before saving your journal.");
    }
    if (!trimmedSummary || !moodRating || !onSaveAction) {
      if (!trimmedSummary) {
        summaryRef.current?.focus();
      } else if (!moodRating) {
        document
          .querySelector<HTMLInputElement>('input[name="journal-mood"]')
          ?.focus();
      }
      return;
    }

    setSummaryError(null);
    setMoodError(null);
    void Promise.resolve(
      onSaveAction({ summary: trimmedSummary, moodRating }),
    ).catch(() => undefined);
  };

  const selectedMood = JOURNAL_MOOD_OPTIONS.find(
    (option) => option.value === moodRating,
  );

  return (
    <section className="flex min-h-0 max-h-full w-full max-w-4xl flex-col">
      <div className="mb-3 shrink-0 text-center sm:mb-4">
        <div className="mx-auto mb-2 flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <BookOpenCheck className="size-5" />
        </div>
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
          Take a final look at your day
        </h1>
        <p className="mx-auto mt-1 max-w-xl text-sm leading-6 text-muted-foreground">
          Make this reflection your own before saving.
        </p>
      </div>

      <form
        className="flex min-h-0 flex-col overflow-hidden rounded-2xl border bg-card shadow-sm"
        onSubmit={handleSubmit}
        aria-busy={isSaving}
      >
        <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <div className="mx-auto w-full max-w-2xl space-y-6 p-4 sm:p-6">
            <div>
              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor="journal-summary"
                  className="text-sm font-semibold"
                >
                  Your journal summary
                </label>
                <span className="text-xs tabular-nums text-muted-foreground">
                  {summary.length}/5000
                </span>
              </div>
              <p
                id="journal-summary-help"
                className="mt-1 text-xs leading-5 text-muted-foreground"
              >
                Suggested from your answers. Edit it to sound like you.
              </p>
              <textarea
                ref={summaryRef}
                id="journal-summary"
                value={summary}
                onChange={(event) => {
                  setSummaryEdit(event.target.value);
                  setSummaryError(null);
                }}
                disabled={isSaving}
                maxLength={5000}
                aria-invalid={summaryError ? true : undefined}
                aria-describedby={
                  summaryError
                    ? "journal-summary-help journal-summary-error"
                    : "journal-summary-help"
                }
                className="mt-3 min-h-48 w-full resize-y rounded-xl border bg-background px-4 py-3 text-sm leading-6 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-ring/20 disabled:opacity-60"
              />
              {summaryError && (
                <p
                  id="journal-summary-error"
                  className="mt-2 text-xs text-destructive"
                  role="alert"
                >
                  {summaryError}
                </p>
              )}
            </div>

            <div>
              <MoodSelector
                value={moodRating}
                onChangeAction={(value) => {
                  setMoodEdit(value);
                  setMoodError(null);
                }}
                disabled={isSaving}
              />
              {moodError && (
                <p className="mt-2 text-xs text-destructive" role="alert">
                  {moodError}
                </p>
              )}
              {selectedMood && (
                <p className="mt-2 text-xs text-muted-foreground">
                  Selected mood: {selectedMood.label}
                </p>
              )}
            </div>
            <div className="rounded-xl border bg-background/70 p-4">
              <button
                type="button"
                className="flex w-full items-center justify-between gap-3 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-expanded={answersOpen}
                aria-controls={
                  answersOpen ? "journal-review-answers" : undefined
                }
                disabled={editingQuestion !== null || isRevisingAnswer}
                onClick={() => setAnswersOpen((open) => !open)}
              >
                <span>
                  <span className="block text-sm font-semibold">
                    Review answers
                  </span>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    {snapshot.questions.length} answers · open to read or edit
                  </span>
                </span>
                <ChevronDown
                  className={`size-4 shrink-0 transition-transform ${answersOpen ? "rotate-180" : ""}`}
                />
              </button>
              {answersOpen && (
                <div id="journal-review-answers">
                  <p className="mt-4 text-xs leading-5 text-muted-foreground">
                    Updating an answer refreshes the suggestions. Your own
                    summary and mood edits stay in place.
                  </p>
                  <ol className="mt-4 space-y-3">
                    {snapshot.questions.map((question) => (
                      <li
                        key={question.number}
                        className="rounded-lg border bg-card p-3"
                      >
                        <p className="text-xs font-semibold text-primary">
                          Question {question.number}
                        </p>
                        <p className="mt-1 text-sm font-medium leading-5">
                          {question.questionText}
                        </p>
                        {editingQuestion === question.number ? (
                          <div className="mt-3 space-y-2">
                            <label
                              htmlFor={`review-answer-${question.number}`}
                              className="sr-only"
                            >
                              Answer to question {question.number}
                            </label>
                            <textarea
                              id={`review-answer-${question.number}`}
                              value={answerDraft}
                              onChange={(event) => {
                                setAnswerDraft(event.target.value);
                                setAnswerError(null);
                              }}
                              maxLength={10_000}
                              disabled={isRevisingAnswer}
                              className="min-h-28 w-full resize-y rounded-md border bg-background px-3 py-2 text-sm leading-6 outline-none focus:border-primary focus:ring-2 focus:ring-ring/20"
                            />
                            {answerError && (
                              <p
                                role="alert"
                                className="text-xs text-destructive"
                              >
                                {answerError}
                              </p>
                            )}
                            {revisionErrorMessage && (
                              <p
                                role="alert"
                                className="text-xs text-destructive"
                              >
                                {revisionErrorMessage}
                              </p>
                            )}
                            <div className="flex justify-end gap-2">
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                disabled={isRevisingAnswer}
                                onClick={() => setEditingQuestion(null)}
                              >
                                Cancel
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                disabled={isRevisingAnswer}
                                onClick={() => void handleSaveAnswer()}
                              >
                                {isRevisingAnswer
                                  ? "Updating…"
                                  : "Update answer"}
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                              {question.answerText || "No answer recorded."}
                            </p>
                            {onSaveAnswerAction && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="mt-2 gap-1.5"
                                disabled={isSaving || isRevisingAnswer}
                                onClick={() => {
                                  setEditingQuestion(question.number);
                                  setAnswerDraft(question.answerText ?? "");
                                  setAnswerError(null);
                                }}
                              >
                                <Pencil className="size-3.5" />
                                Edit answer {question.number}
                              </Button>
                            )}
                          </>
                        )}
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="shrink-0 space-y-3 border-t bg-card px-4 py-3 sm:px-6 sm:py-4">
          {completionErrorMessage && onRetryAction && (
            <JournalCompletionError
              message={completionErrorMessage}
              onRetryAction={() => {
                void Promise.resolve(onRetryAction()).catch(() => undefined);
              }}
            />
          )}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-5 text-muted-foreground">
              {requiresSignIn
                ? "Sign in with Google to save and revisit this entry."
                : "Saving makes this entry read-only."}
            </p>
            <Button
              type="submit"
              size="lg"
              className="w-full gap-2 sm:w-auto sm:min-w-40"
              disabled={
                !onSaveAction ||
                isSaving ||
                isRevisingAnswer ||
                editingQuestion !== null
              }
            >
              <Check className="size-4" />
              {isSaving
                ? "Saving…"
                : requiresSignIn
                  ? "Sign in to save"
                  : "Save journal"}
            </Button>
          </div>
        </div>
      </form>
    </section>
  );
}
