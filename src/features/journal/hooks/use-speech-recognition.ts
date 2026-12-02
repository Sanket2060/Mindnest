"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type SpeechRecognitionResultLike = {
  isFinal: boolean;
  0: { transcript: string };
};

type SpeechRecognitionEventLike = {
  results: ArrayLike<SpeechRecognitionResultLike>;
};

type SpeechRecognitionErrorEventLike = {
  error?: string;
};

type SpeechRecognitionLike = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

type UseSpeechRecognitionOptions = {
  transcript: string;
  onTranscriptChangeAction: (transcript: string) => void;
  resetKey: string;
  disabled?: boolean;
};

function joinTranscript(...parts: string[]) {
  return parts
    .map((part) => part.trim())
    .filter(Boolean)
    .join(" ");
}

export function useSpeechRecognition({
  transcript,
  onTranscriptChangeAction: onTranscriptChange,
  resetKey,
  disabled = false,
}: UseSpeechRecognitionOptions) {
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [speechError, setSpeechError] = useState<{
    resetKey: string;
    message: string;
  } | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const transcriptRef = useRef(transcript);
  const onTranscriptChangeRef = useRef(onTranscriptChange);
  const sessionBaseRef = useRef("");
  const finalTranscriptRef = useRef("");
  const resetKeyRef = useRef(resetKey);

  useEffect(() => {
    transcriptRef.current = transcript;
    onTranscriptChangeRef.current = onTranscriptChange;
    resetKeyRef.current = resetKey;
  }, [onTranscriptChange, resetKey, transcript]);

  const isSupported =
    typeof window !== "undefined" &&
    Boolean(window.SpeechRecognition ?? window.webkitSpeechRecognition);

  const stop = useCallback(() => {
    const recognition = recognitionRef.current;
    recognitionRef.current = null;

    if (recognition) {
      recognition.onresult = null;
      recognition.onend = null;
      recognition.onerror = null;
      recognition.stop();
    }

    sessionBaseRef.current = transcriptRef.current;
    finalTranscriptRef.current = "";
    setInterimTranscript("");
    setIsListening(false);
  }, []);

  const start = useCallback(() => {
    if (disabled || recognitionRef.current) {
      return;
    }

    const Recognition =
      window.SpeechRecognition ?? window.webkitSpeechRecognition;

    if (!Recognition) {
      setSpeechError({
        resetKey: resetKeyRef.current,
        message:
          "Voice input is not available in this browser. You can type your reflection instead.",
      });
      return;
    }

    setSpeechError(null);
    setInterimTranscript("");
    sessionBaseRef.current = transcriptRef.current;
    finalTranscriptRef.current = "";

    const recognition = new Recognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event) => {
      let finalText = "";
      let interimText = "";

      for (let index = 0; index < event.results.length; index += 1) {
        const result = event.results[index];
        if (result.isFinal) {
          finalText += `${result[0].transcript} `;
        } else {
          interimText += `${result[0].transcript} `;
        }
      }

      finalTranscriptRef.current = finalText.trim();
      const nextInterim = interimText.trim();
      setInterimTranscript(nextInterim);
      onTranscriptChangeRef.current(
        joinTranscript(
          sessionBaseRef.current,
          finalTranscriptRef.current,
          nextInterim,
        ),
      );
    };

    recognition.onend = () => {
      if (recognitionRef.current === recognition) {
        recognitionRef.current = null;
        setInterimTranscript("");
        setIsListening(false);
      }
    };

    recognition.onerror = (event) => {
      recognitionRef.current = null;
      setInterimTranscript("");
      setIsListening(false);
      setSpeechError({
        resetKey: resetKeyRef.current,
        message:
          event.error === "not-allowed" || event.error === "service-not-allowed"
            ? "Microphone access was blocked. Allow microphone permission or type your reflection instead."
            : "We couldn't hear you clearly. Check your microphone and try again.",
      });
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
      setIsListening(true);
    } catch {
      recognitionRef.current = null;
      setIsListening(false);
      setSpeechError({
        resetKey: resetKeyRef.current,
        message: "We couldn't start the microphone. Please try again.",
      });
    }
  }, [disabled]);

  const toggle = useCallback(() => {
    if (isListening) {
      stop();
    } else {
      start();
    }
  }, [isListening, start, stop]);

  const updateTranscript = useCallback(
    (nextTranscript: string) => {
      if (recognitionRef.current) {
        stop();
      }
      transcriptRef.current = nextTranscript;
      sessionBaseRef.current = nextTranscript;
      finalTranscriptRef.current = "";
      onTranscriptChangeRef.current(nextTranscript);
    },
    [stop],
  );

  useEffect(() => {
    return () => stop();
  }, [resetKey, stop]);

  return {
    isSupported,
    isListening,
    interimTranscript,
    speechError:
      speechError?.resetKey === resetKey ? speechError.message : null,
    start,
    stop,
    toggle,
    updateTranscript,
  };
}
