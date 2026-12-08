"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createJournalQuestionSpeechProvider } from "@/features/journal/speech-synthesis/journal-provider";
import type {
  QuestionSpeechProvider,
  QuestionSpeechProviderFactory,
  QuestionSpeechStatus,
} from "@/features/journal/speech-synthesis/provider-types";

type UseQuestionSpeechOptions = {
  questionText: string;
  questionKey: string;
  sourceUrl?: string;
  enabled?: boolean;
  providerFactory?: QuestionSpeechProviderFactory;
};

export function useQuestionSpeech({
  questionText,
  questionKey,
  sourceUrl,
  enabled = true,
  providerFactory = createJournalQuestionSpeechProvider,
}: UseQuestionSpeechOptions) {
  const [status, setStatus] = useState<QuestionSpeechStatus>("idle");
  const [isSupported, setIsSupported] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const providerRef = useRef<QuestionSpeechProvider | null>(null);
  const preparedQuestionRef = useRef<string | null>(null);
  const autoPlayedQuestionRef = useRef<string | null>(null);
  const generationRef = useRef(0);
  // Default parameter values can be re-created on every render once the
  // bundler inlines them. Keep the first factory so this effect does not
  // re-run and tear down a provider while its voice request is in flight.
  const [stableProviderFactory] = useState(() => providerFactory);

  useEffect(() => {
    const generation = ++generationRef.current;
    const provider = stableProviderFactory({
      onStatusChange: (nextStatus) => {
        if (generationRef.current === generation) setStatus(nextStatus);
      },
      onError: (message) => {
        if (generationRef.current !== generation) return;
        setSpeechError(message);
        setStatus("error");
      },
    });
    providerRef.current = provider;
    setIsSupported(provider.isSupported);

    return () => {
      generationRef.current += 1;
      provider.dispose();
      if (providerRef.current === provider) providerRef.current = null;
    };
  }, [stableProviderFactory]);

  const stop = useCallback(() => {
    providerRef.current?.stop();
    setStatus("idle");
  }, []);

  const speak = useCallback(async () => {
    if (!enabled || !questionText.trim() || !providerRef.current?.isSupported) {
      return;
    }
    setSpeechError(null);
    await providerRef.current.speak(questionText, sourceUrl);
  }, [enabled, questionText, sourceUrl]);

  useEffect(() => {
    const preparedQuestionKey = `${questionKey}:${questionText}`;
    if (
      !enabled ||
      !isSupported ||
      !questionText.trim() ||
      preparedQuestionRef.current === preparedQuestionKey
    ) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      preparedQuestionRef.current = preparedQuestionKey;
      void providerRef.current?.prepare(questionText, sourceUrl);
    }, 150);

    return () => window.clearTimeout(timeoutId);
  }, [enabled, isSupported, questionKey, questionText, sourceUrl]);

  useEffect(() => {
    const autoPlayKey = `${questionKey}:${questionText}`;
    if (
      !enabled ||
      status !== "ready" ||
      !questionText.trim() ||
      autoPlayedQuestionRef.current === autoPlayKey
    ) {
      return;
    }

    const playPreparedQuestion = () => {
      if (autoPlayedQuestionRef.current === autoPlayKey) return;
      autoPlayedQuestionRef.current = autoPlayKey;
      void speak();
    };
    const hasBrowserActivation =
      typeof navigator !== "undefined" &&
      navigator.userActivation?.hasBeenActive;

    if (hasBrowserActivation) {
      playPreparedQuestion();
      return;
    }

    const playAfterInteraction = (event: Event) => {
      const target = event.target;
      if (
        target instanceof Element &&
        target.closest("[data-question-speech-control]")
      ) {
        return;
      }
      playPreparedQuestion();
    };
    window.addEventListener("pointerdown", playAfterInteraction, true);
    window.addEventListener("keydown", playAfterInteraction, true);
    return () => {
      window.removeEventListener("pointerdown", playAfterInteraction, true);
      window.removeEventListener("keydown", playAfterInteraction, true);
    };
  }, [enabled, questionKey, questionText, speak, status]);

  useEffect(() => {
    return () => stop();
  }, [questionKey, stop]);

  return {
    isSupported,
    isLoading: status === "loading",
    isSpeaking: status === "speaking",
    speechError,
    replay: speak,
    stop,
  };
}
