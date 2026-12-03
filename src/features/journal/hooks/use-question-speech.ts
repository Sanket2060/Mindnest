"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type UseQuestionSpeechOptions = {
  questionText: string;
  questionKey: string;
  enabled?: boolean;
};

export function useQuestionSpeech({
  questionText,
  questionKey,
  enabled = true,
}: UseQuestionSpeechOptions) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const spokenQuestionRef = useRef<string | null>(null);

  const isSupported =
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof window.SpeechSynthesisUtterance === "function";

  const stop = useCallback(() => {
    const utterance = utteranceRef.current;
    utteranceRef.current = null;

    if (utterance) {
      utterance.onend = null;
      utterance.onerror = null;
    }

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const speak = useCallback(() => {
    if (!enabled || !isSupported || !questionText.trim()) {
      return;
    }

    stop();
    const utterance = new window.SpeechSynthesisUtterance(questionText);
    utterance.lang = "en-US";
    utterance.rate = 0.95;
    utterance.pitch = 1;

    utterance.onend = () => {
      if (utteranceRef.current === utterance) {
        utteranceRef.current = null;
        setIsSpeaking(false);
      }
    };
    utterance.onerror = () => {
      if (utteranceRef.current === utterance) {
        utteranceRef.current = null;
        setIsSpeaking(false);
      }
    };

    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
    setIsSpeaking(true);
  }, [enabled, isSupported, questionText, stop]);

  useEffect(() => {
    const spokenQuestionKey = `${questionKey}:${questionText}`;
    if (
      !enabled ||
      !isSupported ||
      !questionText.trim() ||
      spokenQuestionRef.current === spokenQuestionKey
    ) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      spokenQuestionRef.current = spokenQuestionKey;
      speak();
    }, 150);

    return () => window.clearTimeout(timeoutId);
  }, [enabled, isSupported, questionKey, questionText, speak]);

  useEffect(() => {
    return () => stop();
  }, [questionKey, stop]);

  return {
    isSupported,
    isSpeaking,
    replay: speak,
    stop,
  };
}
