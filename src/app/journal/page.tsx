"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Menu,
  MessageSquare,
  Mic,
  MicOff,
  Sparkles,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { JournalAnswerError } from "@/features/journal/components/journal-answer-error";
import { JournalLoading } from "@/features/journal/components/journal-loading";
import { JournalProcessing } from "@/features/journal/components/journal-processing";
import { JournalWelcome } from "@/features/journal/components/journal-welcome";
import { useJournalSession } from "@/features/journal/hooks/use-journal-session";

type SpeechRecognitionEventLike = {
  results: ArrayLike<{
    //arraylike-a special data-structure.it provides length property like an array.each array value will have ifFinal and an object with 0 property.
    isFinal: boolean;
    0: { transcript: string };
  }>;
};

type SpeechRecognitionLike = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

function JournalPage() {
  const router = useRouter();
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
  } = useJournalSession();
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false);
  const [desktopHistoryOpen, setDesktopHistoryOpen] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [entry, setEntry] = useState("");
  const [entryError, setEntryError] = useState<string | null>(null);
  const [speechError, setSpeechError] = useState("");
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null); //useRef-stores content through the renders and doesn't rerender when it changes

  const today = useMemo(
    () =>
      new Intl.DateTimeFormat("en", {
        weekday: "long",
        month: "long",
        day: "numeric",
      }).format(new Date()),
    [],
  );

  useEffect(() => {
    return () => recognitionRef.current?.stop();
  }, []);

  const toggleListening = () => {
    if (isListening) {
      //toggle to stop if listening
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const Recognition =
      window.SpeechRecognition ?? window.webkitSpeechRecognition;

    if (!Recognition) {
      setSpeechError(
        "Voice input is not available in this browser. You can type your reflection below.",
      );
      return;
    }

    setSpeechError("");
    const recognition = new Recognition(); //creating the speech/sound
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event) => {
      //For the result combine all the text coming from the recognition.it provides audio into text form
      let transcript = "";
      for (let index = 0; index < event.results.length; index += 1) {
        //
        transcript += event.results[index][0].transcript;
      }
      setEntry(transcript.trimStart());
    };
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => {
      setIsListening(false);
      setSpeechError(
        "We couldn’t access the microphone. Check your browser permission and try again.",
      );
    };

    recognitionRef.current = recognition; //storing to current reference
    recognition.start(); //start to listen/record
    setIsListening(true);
  };

  const closeHistory = () => {
    setMobileHistoryOpen(false);
    setDesktopHistoryOpen(false);
  };

  const openHistory = () => {
    setMobileHistoryOpen(true);
    setDesktopHistoryOpen(true);
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
    setIsListening(false);
  };

  const handleSubmitAnswer = () => {
    const answerText = entry.trim();
    if (!answerText) {
      setEntryError("Write or speak a reflection before continuing.");
      return;
    }

    setEntryError(null);
    stopListening();
    void submitAnswer(answerText)
      .then(() => setEntry(""))
      .catch(() => undefined);
  };

  const handleRetryAnswer = () => {
    stopListening();
    void retryAnswer()
      .then(() => setEntry(""))
      .catch(() => undefined);
  };

  return (
    <div className="flex h-dvh overflow-hidden bg-background text-foreground">
      {mobileHistoryOpen && (
        <button
          type="button"
          aria-label="Close journal history"
          className="fixed inset-0 z-40 bg-foreground/20 md:hidden"
          onClick={closeHistory}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 shrink-0 flex-col border-r border-sidebar-border bg-sidebar transition-[transform,width] duration-200 md:static ${
          mobileHistoryOpen ? "translate-x-0" : "-translate-x-full"
        } ${
          desktopHistoryOpen
            ? "md:w-72 md:translate-x-0"
            : "md:w-0 md:-translate-x-full md:overflow-hidden md:border-r-0"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-sidebar-border px-5">
          <button
            type="button"
            className="flex items-center gap-2.5 text-sm font-semibold tracking-tight"
            onClick={() => router.push("/")}
          >
            <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Sparkles className="size-4" />
            </span>
            Serenity
          </button>
          <Button
            variant="ghost"
            size="icon"
            className="size-8 shrink-0"
            onClick={closeHistory}
          >
            <X className="size-4" />
            <span className="sr-only">Close journal history</span>
          </Button>
        </div>

        <div className="px-3 pt-4">
          <Button
            variant="outline"
            className="w-full justify-start gap-2 bg-card"
            onClick={() => {
              if (!snapshot) {
                void start().catch(() => undefined);
              }
              closeHistory();
            }}
            disabled={isStarting}
          >
            <BookOpen className="size-4" />
            Today&apos;s journal
          </Button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col px-3 pt-6">
          <div className="flex items-center justify-between px-2 pb-2">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              Journal history
            </p>
            <span className="text-xs tabular-nums text-muted-foreground">
              0
            </span>
          </div>

          <div className="flex-1 space-y-1 overflow-y-auto pb-4">
            <div className="mx-2 mt-3 rounded-lg border border-dashed p-4 text-center">
              <MessageSquare className="mx-auto mb-2 size-4 text-muted-foreground" />
              <p className="text-xs leading-relaxed text-muted-foreground">
                Your journal history will appear here.
              </p>
            </div>
          </div>
        </div>

        <div className="border-t border-sidebar-border p-3">
          <div className="flex items-center gap-3 rounded-md bg-sidebar-accent px-3 py-2.5">
            <BookOpen className="size-4 text-primary" />
            <div>
              <p className="text-sm font-medium">Daily journal</p>
              <p className="text-xs text-muted-foreground">
                A moment for yourself
              </p>
            </div>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-16 items-center justify-between border-b bg-background/95 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className={`size-9 ${desktopHistoryOpen ? "md:hidden" : "md:inline-flex"}`}
              onClick={openHistory}
            >
              <Menu className="size-4" />
              <span className="sr-only">Open journal history</span>
            </Button>
            <div>
              <p className="text-sm font-semibold">Journal</p>
              <p className="hidden text-xs text-muted-foreground sm:block">
                {snapshot
                  ? "Speak freely. Take your time."
                  : "A few minutes to reflect on your day."}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <CalendarDays className="size-4" />
            <span>{today}</span>
          </div>
        </header>

        <main className="flex min-h-0 flex-1 items-center justify-center overflow-hidden px-4 py-4 sm:px-8 sm:py-6">
          {isStarting && !snapshot ? (
            <JournalLoading />
          ) : snapshot?.stage === "answering" && snapshot.currentQuestion ? (
            <section className="flex max-h-full w-full max-w-3xl flex-col">
              <div className="mb-4 shrink-0 text-center sm:mb-5">
                <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
                  Question {snapshot.currentQuestion.number} of about{" "}
                  {snapshot.progress.totalQuestions}
                </p>
                <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
                  {snapshot.currentQuestion.questionText}
                </h1>
                <p className="mx-auto mt-2 max-w-xl text-sm leading-5 text-muted-foreground">
                  There&apos;s no right way to answer. Press the microphone and
                  speak as naturally as you would to someone you trust.
                </p>
              </div>

              <div className="min-h-0 overflow-y-auto rounded-xl border bg-card p-4 sm:p-5">
                <div className="flex flex-col items-center">
                  <button
                    type="button"
                    onClick={toggleListening}
                    disabled={isSubmittingAnswer}
                    aria-pressed={isListening}
                    aria-label={
                      isListening ? "Stop recording" : "Start recording"
                    }
                    className={`relative flex size-16 items-center justify-center rounded-full border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-card sm:size-20 ${
                      isListening
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background text-primary hover:border-primary hover:bg-primary/5 disabled:cursor-not-allowed disabled:opacity-50"
                    }`}
                  >
                    {isListening && (
                      <span className="absolute inset-[-9px] rounded-full border border-primary/25" />
                    )}
                    {isListening ? (
                      <MicOff className="size-6 sm:size-7" />
                    ) : (
                      <Mic className="size-6 sm:size-7" />
                    )}
                  </button>
                  <p className="mt-3 text-sm font-medium">
                    {isListening
                      ? "Listening… tap to stop"
                      : "Tap to start speaking"}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Your words will appear below as you speak.
                  </p>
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
                    setEntry(event.target.value);
                    setEntryError(null);
                  }}
                  disabled={isSubmittingAnswer}
                  aria-invalid={entryError ? true : undefined}
                  aria-describedby={
                    entryError ? "journal-entry-error" : undefined
                  }
                  placeholder="Start speaking, or write what comes to mind…"
                  className="h-24 w-full resize-none rounded-md border bg-background px-4 py-3 text-sm leading-6 outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-primary focus:ring-2 focus:ring-ring/20 disabled:cursor-not-allowed disabled:opacity-70 sm:h-28"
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
                      variant="ghost"
                      size="sm"
                      disabled={isSubmittingAnswer}
                      onClick={() => setEntry("")}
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

                <div className="mt-4 flex justify-end border-t pt-4">
                  <Button
                    type="button"
                    size="lg"
                    className="min-w-36 gap-2"
                    disabled={!entry.trim() || isSubmittingAnswer}
                    onClick={handleSubmitAnswer}
                  >
                    {isSubmittingAnswer ? "Saving…" : "Continue"}
                    <ArrowRight className="size-4" />
                  </Button>
                </div>
              </div>
            </section>
          ) : snapshot?.stage === "review" ? (
            <section className="w-full max-w-xl text-center">
              <BookOpen className="mx-auto mb-5 size-8 text-primary" />
              <h1 className="text-2xl font-semibold">
                Your journal is ready to review
              </h1>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                The editable review screen will be connected in Step 6.
              </p>
            </section>
          ) : snapshot?.stage === "completed" ? (
            <section className="w-full max-w-xl text-center">
              <BookOpen className="mx-auto mb-5 size-8 text-primary" />
              <h1 className="text-2xl font-semibold">
                Today&apos;s journal is saved
              </h1>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                Your completed entry was restored from the server.
              </p>
            </section>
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
        </main>
      </div>
    </div>
  );
}

export default JournalPage;
