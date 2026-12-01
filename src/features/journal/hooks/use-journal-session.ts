"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { startOrResumeJournalMutation } from "@/features/journal/mutations";
import type {
  JournalWorkflowSnapshot,
  JournalWorkflowStartResult,
} from "@/features/journal/types";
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
    default:
      return "We couldn't prepare your journal. Please try again.";
  }
}

export function useJournalSession() {
  const [snapshot, setSnapshot] = useState<JournalWorkflowSnapshot | null>(
    null,
  );
  const checkedMarkerRef = useRef(false);
  const activeRequestRef = useRef<Promise<JournalWorkflowStartResult> | null>(
    null,
  );
  const startMutation = useMutation(startOrResumeJournalMutation());
  const { mutateAsync, reset } = startMutation;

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

  return {
    snapshot,
    start,
    retryStart: start,
    isStarting: startMutation.isPending,
    error,
    errorMessage,
  };
}
