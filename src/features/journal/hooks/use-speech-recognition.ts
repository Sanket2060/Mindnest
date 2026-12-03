"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  SpeechRecognitionProvider,
  SpeechRecognitionProviderFactory,
  SpeechRecognitionStatus,
} from "@/features/journal/speech-recognition/provider-types";
import { createWebSpeechProvider } from "@/features/journal/speech-recognition/providers/web-speech-provider";

type UseSpeechRecognitionOptions = {
  transcript: string;
  onTranscriptChangeAction: (transcript: string) => void;
  resetKey: string;
  disabled?: boolean;
  providerFactory?: SpeechRecognitionProviderFactory;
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
  providerFactory = createWebSpeechProvider,
}: UseSpeechRecognitionOptions) {
  const [status, setStatus] = useState<SpeechRecognitionStatus>("idle");
  const [isSupported, setIsSupported] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [recordingDurationMs, setRecordingDurationMs] = useState(0);
  const [audioLevels, setAudioLevels] = useState<number[]>(() =>
    Array.from({ length: 32 }, () => 0),
  );
  const [speechError, setSpeechError] = useState<{
    resetKey: string;
    message: string;
  } | null>(null);
  const providerRef = useRef<SpeechRecognitionProvider | null>(null);
  const transcriptRef = useRef(transcript);
  const committedTranscriptRef = useRef(transcript);
  const onTranscriptChangeRef = useRef(onTranscriptChange);
  const resetKeyRef = useRef(resetKey);
  const statusRef = useRef<SpeechRecognitionStatus>("idle");
  const generationRef = useRef(0);

  const updateStatus = useCallback((nextStatus: SpeechRecognitionStatus) => {
    statusRef.current = nextStatus;
    setStatus(nextStatus);
  }, []);

  useEffect(() => {
    transcriptRef.current = transcript;
    onTranscriptChangeRef.current = onTranscriptChange;
    resetKeyRef.current = resetKey;
  }, [onTranscriptChange, resetKey, transcript]);

  useEffect(() => {
    const generation = ++generationRef.current;
    const provider = providerFactory({
      onStatusChange: updateStatus,
      onInterimTranscript: (nextInterimTranscript) => {
        if (generationRef.current !== generation) return;
        setInterimTranscript(nextInterimTranscript);
        const nextTranscript = joinTranscript(
          committedTranscriptRef.current,
          nextInterimTranscript,
        );
        transcriptRef.current = nextTranscript;
        onTranscriptChangeRef.current(nextTranscript);
      },
      onFinalTranscript: (finalTranscript) => {
        if (generationRef.current !== generation) return;
        const nextTranscript = joinTranscript(
          committedTranscriptRef.current,
          finalTranscript,
        );
        committedTranscriptRef.current = nextTranscript;
        transcriptRef.current = nextTranscript;
        onTranscriptChangeRef.current(nextTranscript);
      },
      onError: (message) => {
        if (generationRef.current !== generation) return;
        setInterimTranscript("");
        setSpeechError({ resetKey: resetKeyRef.current, message });
        updateStatus("error");
      },
      onAudioLevel: (level) => {
        setAudioLevels((current) => [...current.slice(1), level]);
      },
      onRecordingDurationChange: setRecordingDurationMs,
    });

    providerRef.current = provider;
    setIsSupported(provider.isSupported);

    return () => {
      generationRef.current += 1;
      provider.dispose();
      if (providerRef.current === provider) providerRef.current = null;
    };
  }, [providerFactory, resetKey, updateStatus]);

  const cancel = useCallback(() => {
    providerRef.current?.cancel();
    setInterimTranscript("");
    updateStatus("idle");
  }, [updateStatus]);

  const stop = useCallback(async () => {
    await providerRef.current?.stop();
  }, []);

  const start = useCallback(async () => {
    if (disabled || statusRef.current !== "idle") return;

    const provider = providerRef.current;
    if (!provider?.isSupported) {
      setSpeechError({
        resetKey: resetKeyRef.current,
        message:
          "Voice input is not available in this browser. You can type your reflection instead.",
      });
      updateStatus("error");
      return;
    }

    setSpeechError(null);
    setInterimTranscript("");
    setRecordingDurationMs(0);
    setAudioLevels(Array.from({ length: 32 }, () => 0));
    committedTranscriptRef.current = transcriptRef.current;
    await provider.start();
  }, [disabled, updateStatus]);

  const toggle = useCallback(async () => {
    if (statusRef.current === "recording") await stop();
    else if (statusRef.current === "idle" || statusRef.current === "error") {
      updateStatus("idle");
      await start();
    }
  }, [start, stop, updateStatus]);

  const updateTranscript = useCallback(
    (nextTranscript: string) => {
      if (statusRef.current === "recording") cancel();
      committedTranscriptRef.current = nextTranscript;
      transcriptRef.current = nextTranscript;
      onTranscriptChangeRef.current(nextTranscript);
    },
    [cancel],
  );

  return {
    status,
    isSupported,
    isListening: status === "recording",
    isTranscribing: status === "transcribing",
    recordingDurationMs,
    audioLevels,
    interimTranscript,
    speechError:
      speechError?.resetKey === resetKey ? speechError.message : null,
    start,
    stop,
    cancel,
    toggle,
    updateTranscript,
  };
}
