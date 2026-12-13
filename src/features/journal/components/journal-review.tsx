"use client";

import { useState } from "react";
import { BookOpenCheck, Check, Pencil } from "lucide-react";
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
    <section className="flex max-h-full w-full max-w-4xl flex-col">
      <div className="mb-4 shrink-0 text-center">
        <div className="mx-auto mb-3 flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <BookOpenCheck className="size-5" />
        </div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
          Your reflection
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">
          Take a final look at your day
        </h1>
        <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
          Adjust your answers, summary, and mood until they feel right.
        </p>
      </div>

      <form
        className="min-h-0 overflow-y-auto rounded-2xl border bg-card shadow-sm"
        onSubmit={handleSubmit}
        aria-busy={isSaving}
      >
        <div className="grid gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
          <div className="space-y-6">
            <div>
              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor="journal-summary"
                  className="text-sm font-semibold"
                >
                  Your day in a few words
                </label>
                <span className="text-xs tabular-nums text-muted-foreground">
                  {summary.length}/5000
                </span>
              </div>
              <textarea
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
                  summaryError ? "journal-summary-error" : undefined
                }
                className="mt-2 h-40 w-full resize-none rounded-xl border bg-background px-4 py-3 text-sm leading-6 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-ring/20 disabled:opacity-60"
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
          </div>

          <div className="min-h-0 rounded-xl border bg-background/70 p-4">
            <div className="flex items-center gap-2">
              <Pencil className="size-4 text-muted-foreground" />
              <h2 className="text-sm font-semibold">Questions and answers</h2>
            </div>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Edit an answer before saving. Suggestions refresh while your own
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
                        <p role="alert" className="text-xs text-destructive">
                          {answerError}
                        </p>
                      )}
                      {revisionErrorMessage && (
                        <p role="alert" className="text-xs text-destructive">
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
                          {isRevisingAnswer ? "Updating…" : "Update answer"}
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
        </div>

        <div className="space-y-3 border-t bg-background/50 px-4 py-4 sm:px-6">
          {completionErrorMessage && onRetryAction && (
            <JournalCompletionError
              message={completionErrorMessage}
              onRetryAction={() => {
                void Promise.resolve(onRetryAction()).catch(() => undefined);
              }}
            />
          )}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-5 text-muted-foreground">
              Saving completes today&apos;s journal and makes it read-only.
            </p>
            <Button
              type="submit"
              size="lg"
              className="gap-2 sm:min-w-40"
              disabled={
                !onSaveAction ||
                isSaving ||
                isRevisingAnswer ||
                editingQuestion !== null
              }
            >
              <Check className="size-4" />
              {isSaving ? "Saving…" : "Save journal"}
            </Button>
          </div>
        </div>
      </form>
    </section>
  );
}
