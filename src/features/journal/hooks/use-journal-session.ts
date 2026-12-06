"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  completeJournalMutation,
  startOrResumeJournalMutation,
  submitJournalAnswerMutation,
} from "@/features/journal/mutations";
import type {
  JournalWorkflowSnapshot,
  JournalWorkflowStartResult,
} from "@/features/journal/types";
import type {
  CompleteJournalInput,
  SubmitJournalAnswerInput,
} from "@/features/journal/validation";
import { JournalApiError, toJournalApiError } from "@/services/journal";

export const JOURNAL_SESSION_DATE_KEY = "serenity:journal-session-date";

export function getCurrentUtcDate() {
  return new Date().toISOString().slice(0, 10);
}

export function getJournalStartErrorMessage(error: JournalApiError) {
  switch (error.code) {
    case "USER_NOT_FOUND":
      return "We couldn't find your journal profile.";
    case "DAILY_QUESTIONS_UNAVAILABLE":
      return "Today's journal questions aren't ready yet. Please try again later.";
    case "JOURNAL_CONFLICT":
      return "Your journal changed while we were opening it. Please try again.";
    case "UNAUTHORIZED":
      return "We couldn't prepare a private journal session. Please try again.";
    default:
      return "We couldn't prepare your journal. Please try again.";
  }
}

export function getJournalAnswerErrorMessage(error: JournalApiError) {
  switch (error.code) {
    case "INVALID_REQUEST":
      return "That reflection couldn't be saved. Please check it and try again.";
    case "JOURNAL_NOT_FOUND":
      return "We couldn't find today's journal. Refresh the page and try again.";
    case "JOURNAL_CONFLICT":
      return "Your journal changed while we were saving. Try once more to sync it.";
    case "RATE_LIMITED":
      return "Please wait a moment before saving another reflection.";
    default:
      return "We couldn't save this reflection. Your words are still here—please try again.";
  }
}

export function getJournalCompletionErrorMessage(error: JournalApiError) {
  switch (error.code) {
    case "INVALID_REQUEST":
      return "Check the summary and mood, then try saving again.";
    case "JOURNAL_NOT_FOUND":
      return "We couldn't find today's journal. Refresh the page and try again.";
    case "JOURNAL_CONFLICT":
      return "Your journal changed while we were saving it. Try once more to sync it.";
    default:
      return "We couldn't finish saving your journal. Your edits are still here.";
  }
}

export function useJournalSession() {
  const [snapshot, setSnapshot] = useState<JournalWorkflowSnapshot | null>(
    null,
  );
  const checkedMarkerRef = useRef(false);
  //to send the start or resume request just once without repeatition
  const activeRequestRef = useRef<Promise<JournalWorkflowStartResult> | null>(
    null,
  );
  //to send the answer just once without repeatition
  const activeAnswerRequestRef =
    useRef<Promise<JournalWorkflowSnapshot> | null>(null);

  //store the answer that is to be saved in case the user has to retry the last answer submission
  const lastAnswerRequestRef = useRef<{
    journalId: string;
    input: SubmitJournalAnswerInput;
  } | null>(null);
  const activeCompletionRequestRef =
    useRef<Promise<JournalWorkflowSnapshot> | null>(null);
  const lastCompletionRequestRef = useRef<{
    journalId: string;
    input: CompleteJournalInput;
  } | null>(null);
  const startMutation = useMutation(startOrResumeJournalMutation());
  const { mutateAsync, reset } = startMutation;
  const answerMutation = useMutation(submitJournalAnswerMutation());
  const { mutateAsync: mutateAnswerAsync, reset: resetAnswer } = answerMutation;
  const completionMutation = useMutation(completeJournalMutation());
  const { mutateAsync: mutateCompletionAsync, reset: resetCompletion } =
    completionMutation;

  const start = useCallback(() => {
    if (activeRequestRef.current) {
      return activeRequestRef.current;
    }

    reset();
    const request = mutateAsync() //calls the mutation to start or resume the journal and sets the snapshot and localStorage marker on success
      .then((result) => {
        setSnapshot(result);
        window.localStorage.setItem(
          JOURNAL_SESSION_DATE_KEY,
          getCurrentUtcDate(),
        );
        return result;
      })
      .finally(() => {
        activeRequestRef.current = null;
      });

    activeRequestRef.current = request;
    return request;
  }, [mutateAsync, reset]);

  //find the actual answer request function to execute, if there is one already in progress, return that promise instead of creating a new one
  const executeAnswerRequest = useCallback(
    (requestInput: { journalId: string; input: SubmitJournalAnswerInput }) => {
      if (activeAnswerRequestRef.current) {
        return activeAnswerRequestRef.current;
      }

      resetAnswer();
      const request = mutateAnswerAsync(requestInput)
        .then((result) => {
          setSnapshot(result);
          return result;
        })
        .finally(() => {
          activeAnswerRequestRef.current = null;
        });

      activeAnswerRequestRef.current = request;
      return request;
    },
    [mutateAnswerAsync, resetAnswer],
  );

  const submitAnswer = useCallback(
    (answerText: string) => {
      if (!snapshot?.currentQuestion || snapshot.stage !== "answering") {
        return Promise.reject(
          new JournalApiError("There is no active journal question.", {
            code: "JOURNAL_CONFLICT",
            status: 409,
          }),
        );
      }

      const requestInput = {
        journalId: snapshot.journal.id,
        input: {
          questionNumber: snapshot.currentQuestion.number,
          answerText,
        },
      };
      lastAnswerRequestRef.current = requestInput;
      return executeAnswerRequest(requestInput);
    },
    [executeAnswerRequest, snapshot],
  );

  const retryAnswer = useCallback(() => {
    if (!lastAnswerRequestRef.current) {
      return Promise.reject(
        new JournalApiError("There is no journal answer to retry.", {
          code: "JOURNAL_CONFLICT",
          status: 409,
        }),
      );
    }

    return executeAnswerRequest(lastAnswerRequestRef.current);
  }, [executeAnswerRequest]);

  const executeCompletionRequest = useCallback(
    (requestInput: { journalId: string; input: CompleteJournalInput }) => {
      if (activeCompletionRequestRef.current) {
        return activeCompletionRequestRef.current;
      }

      resetCompletion();
      const request = mutateCompletionAsync(requestInput)
        .then((result) => {
          setSnapshot(result);
          return result;
        })
        .finally(() => {
          activeCompletionRequestRef.current = null;
        });

      activeCompletionRequestRef.current = request;
      return request;
    },
    [mutateCompletionAsync, resetCompletion],
  );

  const completeJournal = useCallback(
    (input: CompleteJournalInput) => {
      if (!snapshot || snapshot.stage !== "review") {
        return Promise.reject(
          new JournalApiError("This journal is not ready to complete.", {
            code: "JOURNAL_CONFLICT",
            status: 409,
          }),
        );
      }

      const requestInput = { journalId: snapshot.journal.id, input };
      lastCompletionRequestRef.current = requestInput;
      return executeCompletionRequest(requestInput);
    },
    [executeCompletionRequest, snapshot],
  );

  const retryCompletion = useCallback(() => {
    if (!lastCompletionRequestRef.current) {
      return Promise.reject(
        new JournalApiError("There is no journal save to retry.", {
          code: "JOURNAL_CONFLICT",
          status: 409,
        }),
      );
    }

    return executeCompletionRequest(lastCompletionRequestRef.current);
  }, [executeCompletionRequest]);

  useEffect(() => {
    if (checkedMarkerRef.current) {
      return;
    }
    checkedMarkerRef.current = true; //watching if the marker has been checked to avoid multiple calls to start() on re-renders

    const marker = window.localStorage.getItem(JOURNAL_SESSION_DATE_KEY);
    const today = getCurrentUtcDate();

    if (marker === today) {
      void start().catch(() => undefined);
    } else if (marker !== null) {
      window.localStorage.removeItem(JOURNAL_SESSION_DATE_KEY);
    }
  }, [start]);

  const error = startMutation.error
    ? toJournalApiError(startMutation.error)
    : null;
  const errorMessage = useMemo(
    () => (error ? getJournalStartErrorMessage(error) : null),
    [error],
  );
  const answerError = answerMutation.error
    ? toJournalApiError(answerMutation.error)
    : null;
  const answerErrorMessage = useMemo(
    () => (answerError ? getJournalAnswerErrorMessage(answerError) : null),
    [answerError],
  );
  const completionError = completionMutation.error
    ? toJournalApiError(completionMutation.error)
    : null;
  const completionErrorMessage = useMemo(
    () =>
      completionError
        ? getJournalCompletionErrorMessage(completionError)
        : null,
    [completionError],
  );

  return {
    snapshot,
    start,
    retryStart: start,
    isStarting: startMutation.isPending,
    error,
    errorMessage,
    submitAnswer,
    retryAnswer,
    isSubmittingAnswer: answerMutation.isPending,
    answerError,
    answerErrorMessage,
    completeJournal,
    retryCompletion,
    isCompleting: completionMutation.isPending,
    completionError,
    completionErrorMessage,
  };
}
