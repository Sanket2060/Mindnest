"use client";

import {
  type KeyboardEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ArrowRight, LoaderCircle, Mic, MicOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/features/auth/client/auth-client";
import { AuthenticationDialog } from "@/features/auth/components/authentication-dialog";
import { JournalAnswerError } from "@/features/journal/components/journal-answer-error";
import { JournalCompleted } from "@/features/journal/components/journal-completed";
import { JournalLoading } from "@/features/journal/components/journal-loading";
import { JournalProcessing } from "@/features/journal/components/journal-processing";
import { JournalReview } from "@/features/journal/components/journal-review";
import { JournalShell } from "@/features/journal/components/journal-shell";
import { JournalWelcome } from "@/features/journal/components/journal-welcome";
import { QuestionSpeechControl } from "@/features/journal/components/question-speech-control";
import { useQuestionSpeech } from "@/features/journal/hooks/use-question-speech";
import { useJournalHistory } from "@/features/journal/hooks/use-journal-history";
import { useJournalSession } from "@/features/journal/hooks/use-journal-session";
import { useSpeechRecognition } from "@/features/journal/hooks/use-speech-recognition";
import type { CompleteJournalInput } from "@/features/journal/validation";

function formatRecordingDuration(durationMs: number) {
  const totalSeconds = Math.floor(durationMs / 1_000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes.toString().padStart(2, "0")}:${seconds
    .toString()
    .padStart(2, "0")}`;
}

function JournalPage() {
  const {
    snapshot,
    start,
    retryStart,
    isStarting,
    errorMessage,
    submitAnswer,
    retryAnswer,
    isSubmittingAnswer,
    answerErrorMessage,
    reviseAnswer,
    isRevisingAnswer,
    revisionErrorMessage,
    completeJournal,
    retryCompletion,
    isCompleting,
    completionErrorMessage,
    prepareAccountSave,
    retryAccountSave,
    isPreparingAccountSave,
    accountSaveErrorMessage,
  } = useJournalSession();
  const { data: authSession, isPending: isSessionPending } =
    authClient.useSession();
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false);
  const [desktopHistoryOpen, setDesktopHistoryOpen] = useState(true);
  const [entry, setEntry] = useState("");
  const [entryError, setEntryError] = useState<string | null>(null);
  const [authDialogOpen, setAuthDialogOpen] = useState(false);
  const [authDialogError, setAuthDialogError] = useState<string | null>(null);
  const oauthResumeAttemptedRef = useRef(false);
  const oauthCompletionAttemptedRef = useRef(false);
  const isRegisteredUser = Boolean(
    authSession?.user &&
    !(authSession.user as typeof authSession.user & { isAnonymous?: boolean })
      .isAnonymous,
  );
  const {
    history,
    isLoadingHistory,
    historyError,
    retryHistory,
    refreshHistory,
    selectedJournalId,
    selectedJournal,
    isLoadingSelectedJournal,
    selectedJournalError,
    retrySelectedJournal,
    selectJournal,
    clearSelection,
  } = useJournalHistory(isRegisteredUser);
  const oauthReturnKind = useMemo(() => {
    if (typeof window === "undefined") return null;

    const searchParams = new URLSearchParams(window.location.search);
    if (searchParams.get("save") === "pending") return "pending-save";
    if (searchParams.get("auth") === "failed") return "failed";
    return null;
  }, []);
  const oauthReturnError = useMemo(() => {
    if (
      snapshot?.stage !== "review" ||
      typeof window === "undefined" ||
      oauthReturnKind !== "failed"
    ) {
      return null;
    }

    const searchParams = new URLSearchParams(window.location.search);
    return searchParams.get("error") === "access_denied"
      ? "Google sign-in was cancelled. Your journal is still here."
      : "Google sign-in did not finish. Your journal is still here, so you can try again.";
  }, [oauthReturnKind, snapshot]);
  const questionKey = snapshot?.currentQuestion
    ? `${snapshot.journal.id}:${snapshot.currentQuestion.number}`
    : "no-active-question";
  const questionText = snapshot?.currentQuestion?.questionText ?? "";
  const questionVoiceUrl = snapshot?.currentQuestion
    ? `/api/journals/${encodeURIComponent(snapshot.journal.id)}/questions/${snapshot.currentQuestion.number}/voice`
    : undefined;
  const {
    isSupported: isQuestionSpeechSupported,
    isLoading: isQuestionSpeechLoading,
    isSpeaking: isQuestionSpeaking,
    speechError: questionSpeechError,
    replay: replayQuestion,
    stop: stopQuestionSpeech,
  } = useQuestionSpeech({
    questionText,
    questionKey,
    sourceUrl: questionVoiceUrl,
    enabled: snapshot?.stage === "answering" && !isSubmittingAnswer,
  });
  const {
    isSupported: isSpeechSupported,
    isListening,
    isTranscribing,
    recordingDurationMs,
    audioLevels,
    interimTranscript,
    speechError,
    stop: stopListening,
    cancel: cancelListening,
    toggle: toggleListening,
    updateTranscript,
  } = useSpeechRecognition({
    transcript: entry,
    onTranscriptChangeAction: setEntry,
    resetKey: questionKey,
    disabled: isSubmittingAnswer,
  });

  const today = useMemo(
    () =>
      new Intl.DateTimeFormat("en", {
        weekday: "long",
        month: "long",
        day: "numeric",
        timeZone: "UTC",
      }).format(new Date()),
    [],
  );

  const closeHistory = () => {
    setMobileHistoryOpen(false);
    setDesktopHistoryOpen(false);
  };

  const openHistory = () => {
    setMobileHistoryOpen(true);
    setDesktopHistoryOpen(true);
  };

  const handleSubmitAnswer = () => {
    if (isListening || isTranscribing) return;
    const answerText = entry.trim();
    if (!answerText) {
      setEntryError("Write or speak a reflection before continuing.");
      return;
    }

    setEntryError(null);
    stopListening();
    stopQuestionSpeech();
    void submitAnswer(answerText)
      .then(() => setEntry(""))
      .catch(() => undefined);
  };

  const handleRetryAnswer = () => {
    stopListening();
    stopQuestionSpeech();
    void retryAnswer()
      .then(() => setEntry(""))
      .catch(() => undefined);
  };

  const handleToggleListening = useCallback(() => {
    if (!isListening) {
      stopQuestionSpeech();
    }
    toggleListening();
  }, [isListening, stopQuestionSpeech, toggleListening]);

  const handleReplayQuestion = () => {
    cancelListening();
    replayQuestion();
  };

  useEffect(() => {
    if (
      snapshot?.stage !== "answering" ||
      !snapshot.currentQuestion ||
      isSubmittingAnswer ||
      isTranscribing
    ) {
      return;
    }

    const handleGlobalJournalShortcut = (event: globalThis.KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
        if (entry.trim()) {
          event.preventDefault();
          document
            .querySelector<HTMLFormElement>("#journal-question-form")
            ?.requestSubmit();
        }
        return;
      }

      if (
        (event.code !== "Space" && event.key !== " ") ||
        event.repeat ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target;
      if (
        target instanceof HTMLElement &&
        target.closest(
          'textarea, input, select, button, a, [contenteditable="true"]',
        )
      ) {
        return;
      }

      event.preventDefault();
      handleToggleListening();
    };

    window.addEventListener("keydown", handleGlobalJournalShortcut);
    return () =>
      window.removeEventListener("keydown", handleGlobalJournalShortcut);
  }, [
    entry,
    handleToggleListening,
    isSubmittingAnswer,
    isTranscribing,
    snapshot,
  ]);

  const handleEntryKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Escape" && isListening) {
      event.preventDefault();
      stopListening();
    }
  };

  const handleOpenToday = () => {
    clearSelection();
    if (!snapshot) {
      void start().catch(() => undefined);
    }
    setMobileHistoryOpen(false);
  };

  const handleSelectHistoryJournal = (journalId: string) => {
    selectJournal(journalId);
    setMobileHistoryOpen(false);
  };

  const clearOAuthReturnState = useCallback(() => {
    window.history.replaceState(null, "", "/journal");
  }, []);

  const saveCompletedJournal = useCallback(
    (input: CompleteJournalInput) =>
      completeJournal(input).then((result) => {
        clearOAuthReturnState();
        return result;
      }),
    [clearOAuthReturnState, completeJournal],
  );

  const handleSaveJournal = useCallback(
    (input: CompleteJournalInput) => {
      if (snapshot?.stage !== "review") return Promise.resolve();

      if (isRegisteredUser) {
        return saveCompletedJournal(input).then(() => undefined);
      }

      setAuthDialogError(
        isSessionPending
          ? "We are still checking your sign-in. You can continue with Google in a moment."
          : null,
      );
      return prepareAccountSave(input).then(() => {
        setAuthDialogOpen(true);
      });
    },
    [
      isRegisteredUser,
      isSessionPending,
      prepareAccountSave,
      saveCompletedJournal,
      snapshot,
    ],
  );

  const handleAuthDialogOpenChange = useCallback((open: boolean) => {
    setAuthDialogOpen(open);
    if (open) return;

    setAuthDialogError(null);
    const searchParams = new URLSearchParams(window.location.search);
    if (searchParams.get("auth") === "failed") {
      window.history.replaceState(null, "", "/journal");
    }
  }, []);

  const handleRetryCompletion = useCallback(() => {
    if (isRegisteredUser) {
      return retryCompletion().then(() => {
        clearOAuthReturnState();
      });
    }

    return retryAccountSave().then(() => {
      setAuthDialogOpen(true);
    });
  }, [
    clearOAuthReturnState,
    isRegisteredUser,
    retryAccountSave,
    retryCompletion,
  ]);

  useEffect(() => {
    if (
      !oauthReturnKind ||
      snapshot ||
      isStarting ||
      isSessionPending ||
      oauthResumeAttemptedRef.current
    ) {
      return;
    }

    oauthResumeAttemptedRef.current = true;
    void start().catch(() => undefined);
  }, [isSessionPending, isStarting, oauthReturnKind, snapshot, start]);

  useEffect(() => {
    if (
      oauthReturnKind !== "pending-save" ||
      !isRegisteredUser ||
      snapshot?.stage !== "review" ||
      !snapshot.journal.summary ||
      !snapshot.journal.moodRating ||
      oauthCompletionAttemptedRef.current
    ) {
      return;
    }

    oauthCompletionAttemptedRef.current = true;
    void saveCompletedJournal({
      summary: snapshot.journal.summary,
      moodRating: snapshot.journal.moodRating,
    }).catch(() => undefined);
  }, [isRegisteredUser, oauthReturnKind, saveCompletedJournal, snapshot]);

  useEffect(() => {
    if (isRegisteredUser && snapshot?.stage === "completed") {
      void refreshHistory();
    }
  }, [isRegisteredUser, refreshHistory, snapshot?.stage]);

  return (
    <JournalShell
      today={today}
      hasJournal={Boolean(snapshot || selectedJournal)}
      mobileHistoryOpen={mobileHistoryOpen}
      desktopHistoryOpen={desktopHistoryOpen}
      isOpeningToday={isStarting}
      onOpenHistoryAction={openHistory}
      onCloseHistoryAction={closeHistory}
      onOpenTodayAction={handleOpenToday}
      history={history}
      historyEnabled={isRegisteredUser}
      isLoadingHistory={isLoadingHistory}
      historyErrorMessage={
        historyError ? "We couldn’t load your journal history." : null
      }
      selectedJournalId={selectedJournalId}
      onSelectJournalAction={handleSelectHistoryJournal}
      onRetryHistoryAction={() => void retryHistory()}
    >
      {selectedJournalId && isLoadingSelectedJournal ? (
        <JournalLoading />
      ) : selectedJournalId && selectedJournalError ? (
        <section className="w-full max-w-md rounded-2xl border bg-card p-6 text-center shadow-sm">
          <h1 className="text-lg font-semibold">Couldn’t open this journal</h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            It may have moved, or your session may have expired.
          </p>
          <div className="mt-5 flex justify-center gap-2">
            <Button type="button" variant="outline" onClick={handleOpenToday}>
              Back to today
            </Button>
            <Button type="button" onClick={() => void retrySelectedJournal()}>
              Try again
            </Button>
          </div>
        </section>
      ) : selectedJournal ? (
        <JournalCompleted snapshot={selectedJournal} />
      ) : isStarting && !snapshot ? (
        <JournalLoading />
      ) : snapshot?.stage === "answering" && snapshot.currentQuestion ? (
        <section className="flex min-h-0 max-h-full w-full max-w-3xl flex-col">
          <div className="mb-3 shrink-0 text-center sm:mb-5">
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              Question {snapshot.currentQuestion.number} of{" "}
              {snapshot.progress.totalQuestions}
            </p>
            <div
              className="mx-auto mb-3 h-1.5 max-w-xs overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-label="Journal progress"
              aria-valuemin={0}
              aria-valuemax={snapshot.progress.totalQuestions}
              aria-valuenow={snapshot.progress.answeredCount}
            >
              <div
                className="h-full rounded-full bg-primary transition-[width]"
                style={{
                  width: `${(snapshot.progress.answeredCount / snapshot.progress.totalQuestions) * 100}%`,
                }}
              />
            </div>
            <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
              {snapshot.currentQuestion.questionText}
            </h1>
            <p className="mx-auto mt-2 max-w-xl text-sm leading-5 text-muted-foreground">
              Write or speak your answer. Take your time; there&apos;s no right
              way to reflect.
            </p>
            <QuestionSpeechControl
              isSupported={isQuestionSpeechSupported}
              isLoading={isQuestionSpeechLoading}
              isSpeaking={isQuestionSpeaking}
              error={questionSpeechError}
              onReplay={handleReplayQuestion}
              onStop={stopQuestionSpeech}
            />
          </div>

          <form
            key={questionKey}
            id="journal-question-form"
            className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border bg-card"
            aria-busy={isSubmittingAnswer || isTranscribing}
            onSubmit={(event) => {
              event.preventDefault();
              handleSubmitAnswer();
            }}
          >
            <div className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto p-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:p-5">
              <div className="flex flex-col items-center">
                <button
                  type="button"
                  onClick={handleToggleListening}
                  onKeyDown={(event) => {
                    if (
                      (event.key === "Enter" || event.key === " ") &&
                      !event.ctrlKey &&
                      !event.metaKey &&
                      !event.repeat
                    ) {
                      event.preventDefault();
                      handleToggleListening();
                      return;
                    }

                    if (event.key === "Escape" && isListening) {
                      event.preventDefault();
                      stopListening();
                    }
                  }}
                  disabled={isSubmittingAnswer || isTranscribing}
                  aria-pressed={isListening}
                  aria-controls="journal-entry"
                  aria-describedby="microphone-help"
                  aria-keyshortcuts="Enter Space Escape"
                  aria-label={
                    isTranscribing
                      ? "Transcribing recording"
                      : isListening
                        ? "Stop recording"
                        : "Start recording"
                  }
                  className={`relative flex size-14 items-center justify-center rounded-full border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-card sm:size-16 ${
                    isListening
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background text-primary hover:border-primary hover:bg-primary/5 disabled:cursor-not-allowed disabled:opacity-50"
                  }`}
                >
                  {isListening && (
                    <span className="absolute inset-[-9px] rounded-full border border-primary/25" />
                  )}
                  {isTranscribing ? (
                    <LoaderCircle className="size-6 animate-spin" />
                  ) : isListening ? (
                    <MicOff className="size-6" />
                  ) : (
                    <Mic className="size-6" />
                  )}
                </button>
                <div
                  className="min-w-0 max-w-full text-center"
                  role="status"
                  aria-live="polite"
                  aria-label="Microphone status"
                >
                  <p className="mt-3 text-sm font-medium">
                    {isTranscribing
                      ? "Transcribing your reflection…"
                      : isListening
                        ? `Recording… ${formatRecordingDuration(recordingDurationMs)}`
                        : isSpeechSupported
                          ? "Prefer speaking? Tap to record"
                          : "Voice input unavailable"}
                  </p>
                  <p
                    id="microphone-help"
                    className="mt-1 break-words text-xs text-muted-foreground"
                  >
                    {isTranscribing
                      ? "You can keep editing while the final words are added."
                      : isListening && interimTranscript
                        ? `Hearing: ${interimTranscript}`
                        : isListening
                          ? "Audio is recorded locally until you stop."
                          : "After you stop, the recording is sent securely to Groq for transcription."}
                  </p>
                </div>
                {isListening && (
                  <div
                    className="mt-3 grid h-12 w-full min-w-0 max-w-sm grid-cols-[repeat(32,minmax(0,1fr))] items-center gap-0.5 overflow-hidden rounded-md bg-muted/60 px-3"
                    aria-label="Live microphone level"
                    role="img"
                  >
                    {audioLevels.map((level, index) => (
                      <span
                        key={index}
                        className="w-full rounded-full bg-primary/80 transition-[height] duration-75"
                        style={{ height: `${Math.max(3, level * 40)}px` }}
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="my-4 h-px bg-border" />

              <label
                htmlFor="journal-entry"
                className="mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground"
              >
                Your reflection
              </label>
              <textarea
                id="journal-entry"
                value={entry}
                onChange={(event) => {
                  updateTranscript(event.target.value);
                  setEntryError(null);
                }}
                onKeyDown={handleEntryKeyDown}
                disabled={isSubmittingAnswer}
                aria-invalid={entryError ? true : undefined}
                aria-describedby={
                  entryError ? "journal-entry-error" : undefined
                }
                placeholder="Write what comes to mind…"
                className="min-h-36 w-full resize-y rounded-md border bg-background px-4 py-3 text-sm leading-6 outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-primary focus:ring-2 focus:ring-ring/20 disabled:cursor-not-allowed disabled:opacity-70 sm:min-h-40"
              />

              {entryError && (
                <p
                  id="journal-entry-error"
                  className="mt-2 text-xs text-destructive"
                  role="alert"
                >
                  {entryError}
                </p>
              )}

              {speechError && (
                <p
                  className="mt-3 text-xs leading-5 text-destructive"
                  role="alert"
                >
                  {speechError}
                </p>
              )}

              <div className="mt-2 flex h-8 items-center justify-between gap-4">
                <p className="text-xs text-muted-foreground">
                  {entry.trim()
                    ? `${entry.trim().split(/\s+/).length} words`
                    : "No words yet"}
                </p>
                {entry && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={isSubmittingAnswer}
                    onClick={() => updateTranscript("")}
                  >
                    Clear
                  </Button>
                )}
              </div>

              {isSubmittingAnswer ? (
                <JournalProcessing />
              ) : answerErrorMessage ? (
                <JournalAnswerError
                  message={answerErrorMessage}
                  onRetry={handleRetryAnswer}
                />
              ) : null}
            </div>
            <div className="flex shrink-0 items-center justify-between gap-2 border-t bg-card px-4 py-3 sm:px-5">
              <p className="hidden text-[11px] text-muted-foreground sm:block">
                Ctrl or ⌘ + Enter to continue
              </p>
              <Button
                type="submit"
                size="lg"
                className="ml-auto min-w-36 gap-2"
                disabled={
                  !entry.trim() ||
                  isSubmittingAnswer ||
                  isListening ||
                  isTranscribing
                }
                aria-keyshortcuts="Control+Enter Meta+Enter"
              >
                {isSubmittingAnswer ? "Saving…" : "Continue"}
                <ArrowRight className="size-4" />
              </Button>
            </div>
          </form>
        </section>
      ) : snapshot?.stage === "review" ? (
        <JournalReview
          key={snapshot.journal.id}
          snapshot={snapshot}
          onSaveAction={handleSaveJournal}
          onSaveAnswerAction={reviseAnswer}
          isRevisingAnswer={isRevisingAnswer}
          revisionErrorMessage={revisionErrorMessage}
          requiresSignIn={!isRegisteredUser}
          completionErrorMessage={
            isRegisteredUser ? completionErrorMessage : accountSaveErrorMessage
          }
          onRetryAction={handleRetryCompletion}
          isSaving={isCompleting || isPreparingAccountSave}
        />
      ) : snapshot?.stage === "completed" ? (
        <JournalCompleted snapshot={snapshot} />
      ) : snapshot?.stage === "answering" ? (
        <section className="w-full max-w-xl text-center" aria-live="polite">
          <p className="text-sm text-muted-foreground">
            Preparing your next question…
          </p>
        </section>
      ) : (
        <JournalWelcome
          isStarting={isStarting}
          errorMessage={errorMessage}
          onStart={() => void start().catch(() => undefined)}
          onRetry={() => void retryStart().catch(() => undefined)}
        />
      )}
      <AuthenticationDialog
        open={authDialogOpen || Boolean(oauthReturnError)}
        onOpenChangeAction={handleAuthDialogOpenChange}
        callbackURL="/journal?save=pending"
        errorCallbackURL="/journal?auth=failed"
        errorMessage={authDialogError ?? oauthReturnError}
      />
    </JournalShell>
  );
}

export default JournalPage;
