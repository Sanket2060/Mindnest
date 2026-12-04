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
  const generationRef = useRef(0);

  useEffect(() => {
    const generation = ++generationRef.current;
    const provider = providerFactory({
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
  }, [providerFactory]);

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
