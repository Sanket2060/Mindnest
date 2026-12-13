"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  completeJournalMutation,
  prepareJournalAccountSaveMutation,
  reviseJournalAnswerMutation,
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
  const activeAccountSaveRequestRef = useRef<Promise<{
    journalId: string;
    prepared: true;
  }> | null>(null);
  const lastAccountSaveRequestRef = useRef<{
    journalId: string;
    input: CompleteJournalInput;
  } | null>(null);
  const startMutation = useMutation(startOrResumeJournalMutation());
  const { mutateAsync, reset } = startMutation;
  const answerMutation = useMutation(submitJournalAnswerMutation());
  const revisionMutation = useMutation(reviseJournalAnswerMutation());
  const { mutateAsync: mutateAnswerAsync, reset: resetAnswer } = answerMutation;
  const { mutateAsync: mutateRevisionAsync, reset: resetRevision } =
    revisionMutation;
  const completionMutation = useMutation(completeJournalMutation());
  const { mutateAsync: mutateCompletionAsync, reset: resetCompletion } =
    completionMutation;
  const accountSaveMutation = useMutation(prepareJournalAccountSaveMutation());
  const { mutateAsync: mutateAccountSaveAsync, reset: resetAccountSave } =
    accountSaveMutation;

  const start = useCallback(() => {
    if (activeRequestRef.current) {
      return activeRequestRef.current;
    }

    reset();
    const request = mutateAsync()
      .then((result) => {
        setSnapshot(result);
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

  const reviseAnswer = useCallback(
    async (input: SubmitJournalAnswerInput) => {
      if (!snapshot || snapshot.stage !== "review") {
        throw new JournalApiError("This journal is not ready to edit.", {
          code: "JOURNAL_CONFLICT",
          status: 409,
        });
      }
      resetRevision();
      const result = await mutateRevisionAsync({
        journalId: snapshot.journal.id,
        input,
      });
      setSnapshot(result);
      return result;
    },
    [mutateRevisionAsync, resetRevision, snapshot],
  );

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

  const executeAccountSaveRequest = useCallback(
    (requestInput: { journalId: string; input: CompleteJournalInput }) => {
      if (activeAccountSaveRequestRef.current) {
        return activeAccountSaveRequestRef.current;
      }

      resetAccountSave();
      const request = mutateAccountSaveAsync(requestInput).finally(() => {
        activeAccountSaveRequestRef.current = null;
      });

      activeAccountSaveRequestRef.current = request;
      return request;
    },
    [mutateAccountSaveAsync, resetAccountSave],
  );

  const prepareAccountSave = useCallback(
    (input: CompleteJournalInput) => {
      if (!snapshot || snapshot.stage !== "review") {
        return Promise.reject(
          new JournalApiError("This journal is not ready to save.", {
            code: "JOURNAL_CONFLICT",
            status: 409,
          }),
        );
      }

      const requestInput = { journalId: snapshot.journal.id, input };
      lastAccountSaveRequestRef.current = requestInput;
      return executeAccountSaveRequest(requestInput);
    },
    [executeAccountSaveRequest, snapshot],
  );

  const retryAccountSave = useCallback(() => {
    if (!lastAccountSaveRequestRef.current) {
      return Promise.reject(
        new JournalApiError("There is no account save to retry.", {
          code: "JOURNAL_CONFLICT",
          status: 409,
        }),
      );
    }

    return executeAccountSaveRequest(lastAccountSaveRequestRef.current);
  }, [executeAccountSaveRequest]);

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
  const revisionError = revisionMutation.error
    ? toJournalApiError(revisionMutation.error)
    : null;
  const revisionErrorMessage = revisionError
    ? getJournalAnswerErrorMessage(revisionError)
    : null;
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
  const accountSaveError = accountSaveMutation.error
    ? toJournalApiError(accountSaveMutation.error)
    : null;
  const accountSaveErrorMessage = useMemo(
    () =>
      accountSaveError
        ? getJournalCompletionErrorMessage(accountSaveError)
        : null,
    [accountSaveError],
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
    reviseAnswer,
    isRevisingAnswer: revisionMutation.isPending,
    revisionErrorMessage,
    completeJournal,
    retryCompletion,
    isCompleting: completionMutation.isPending,
    completionError,
    completionErrorMessage,
    prepareAccountSave,
    retryAccountSave,
    isPreparingAccountSave: accountSaveMutation.isPending,
    accountSaveError,
    accountSaveErrorMessage,
  };
}
