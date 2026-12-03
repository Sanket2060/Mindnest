"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, FileAudio, LoaderCircle, Mic, MicOff } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  DEFAULT_WHISPER_MODEL,
  WHISPER_MODEL_OPTIONS,
  WHISPER_MODEL_REVISION,
} from "@/features/journal/speech-recognition/constants";
import { decodeAudioFile } from "@/features/journal/speech-recognition/audio/decode-audio-file";
import {
  AudioCapture,
  getMicrophoneErrorMessage,
} from "@/features/journal/speech-recognition/audio/audio-capture";
import type {
  WhisperBackend,
  WhisperProgress,
} from "@/features/journal/speech-recognition/types";
import { WhisperWorkerClient } from "@/features/journal/speech-recognition/whisper-worker-client";
import { GroqWhisperPoc } from "@/features/journal/speech-recognition/groq/groq-whisper-poc";

type PocStatus =
  "idle" | "recording" | "initializing" | "transcribing" | "complete" | "error";

function formatDuration(durationMs: number | null) {
  return durationMs === null ? "—" : `${(durationMs / 1000).toFixed(2)} s`;
}

function formatRecordingDuration(durationMs: number | null) {
  if (durationMs === null) return "—";
  const totalTenths = Math.floor(durationMs / 100);
  const minutes = Math.floor(totalTenths / 600);
  const seconds = Math.floor((totalTenths % 600) / 10);
  const tenths = totalTenths % 10;
  return `${minutes.toString().padStart(2, "0")}:${seconds
    .toString()
    .padStart(2, "0")}.${tenths}`;
}

const EMPTY_WAVEFORM = Array.from({ length: 32 }, () => 0);
const CUSTOM_MODEL_VALUE = "custom";

function getInitialModelChoice() {
  return WHISPER_MODEL_OPTIONS.some(
    (option) => option.id === DEFAULT_WHISPER_MODEL,
  )
    ? DEFAULT_WHISPER_MODEL
    : CUSTOM_MODEL_VALUE;
}

export function WhisperPoc() {
  const clientRef = useRef<WhisperWorkerClient | null>(null);
  const audioCaptureRef = useRef<AudioCapture | null>(null);
  const recordingStartedAtRef = useRef<number | null>(null);
  const recordingTimerRef = useRef<number | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [modelId, setModelId] = useState(DEFAULT_WHISPER_MODEL);
  const [modelChoice, setModelChoice] = useState(getInitialModelChoice);
  const [language, setLanguage] = useState<"auto" | "en" | "ne">("auto");
  const [status, setStatus] = useState<PocStatus>("idle");
  const [progress, setProgress] = useState<WhisperProgress | null>(null);
  const [transcript, setTranscript] = useState("");
  const [backend, setBackend] = useState<WhisperBackend | null>(null);
  const [initializationDuration, setInitializationDuration] = useState<
    number | null
  >(null);
  const [inferenceDuration, setInferenceDuration] = useState<number | null>(
    null,
  );
  const [recordingDuration, setRecordingDuration] = useState<number | null>(
    null,
  );
  const [waveform, setWaveform] = useState(EMPTY_WAVEFORM);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const worker = new Worker(
      new URL("../workers/whisper.worker.ts", import.meta.url),
      { type: "module" },
    );
    const client = new WhisperWorkerClient(worker);
    const unsubscribe = client.onProgress(setProgress);
    clientRef.current = client;

    return () => {
      audioCaptureRef.current?.cancel();
      if (recordingTimerRef.current !== null) {
        window.clearInterval(recordingTimerRef.current);
      }
      unsubscribe();
      client.terminate();
      clientRef.current = null;
    };
  }, []);

  const transcribe = async (source: Blob) => {
    const client = clientRef.current;
    if (!client || !modelId.trim()) return;

    setStatus("initializing");
    setError(null);
    setTranscript("");
    setProgress(null);
    setInferenceDuration(null);

    try {
      const ready = await client.initialize({
        modelId: modelId.trim(),
        revision: WHISPER_MODEL_REVISION,
      });
      setBackend(ready.backend);
      setInitializationDuration(ready.initializationDurationMs);

      setStatus("transcribing");
      setProgress(null);
      const audio = await decodeAudioFile(source);
      const result = await client.transcribe(
        audio,
        language === "auto" ? undefined : language,
      );
      setTranscript(result.text);
      setInferenceDuration(result.inferenceDurationMs);
      setStatus("complete");
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Transcription failed.",
      );
      setStatus("error");
    }
  };

  const transcribeFile = () => {
    if (file) {
      setRecordingDuration(null);
      void transcribe(file);
    }
  };

  const startRecording = async () => {
    const capture = new AudioCapture({
      onLevel: (level) => {
        setWaveform((current) => [...current.slice(1), level]);
      },
    });
    audioCaptureRef.current = capture;
    setError(null);
    setProgress(null);
    setRecordingDuration(0);
    setWaveform(EMPTY_WAVEFORM);

    try {
      await capture.start();
      recordingStartedAtRef.current = performance.now();
      recordingTimerRef.current = window.setInterval(() => {
        if (recordingStartedAtRef.current !== null) {
          setRecordingDuration(
            performance.now() - recordingStartedAtRef.current,
          );
        }
      }, 100);
      setStatus("recording");
    } catch (caught) {
      capture.cancel();
      audioCaptureRef.current = null;
      setError(getMicrophoneErrorMessage(caught));
      setStatus("error");
    }
  };

  const stopRecording = async () => {
    const capture = audioCaptureRef.current;
    if (!capture) return;

    if (recordingTimerRef.current !== null) {
      window.clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    if (recordingStartedAtRef.current !== null) {
      setRecordingDuration(performance.now() - recordingStartedAtRef.current);
      recordingStartedAtRef.current = null;
    }
    setStatus("initializing");
    try {
      const recording = await capture.stop();
      audioCaptureRef.current = null;
      await transcribe(recording);
    } catch (caught) {
      capture.cancel();
      audioCaptureRef.current = null;
      setError(getMicrophoneErrorMessage(caught));
      setStatus("error");
    }
  };

  const isRecording = status === "recording";
  const isBusy =
    isRecording || status === "initializing" || status === "transcribing";
  const progressValue = progress?.progress;
  const selectedModel = WHISPER_MODEL_OPTIONS.find(
    (option) => option.id === modelChoice,
  );

  return (
    <main className="min-h-screen bg-background px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/journal"
          className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> Back to journal
        </Link>

        <section className="rounded-2xl border bg-card p-5 shadow-sm sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            Development proof of concept
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
            Local Whisper transcription
          </h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Upload an audio file or make a short recording, then run
            multilingual Whisper entirely in this browser. Audio is kept in
            memory and never uploaded by this page. The first run downloads
            model files; later runs use the browser cache when available.
          </p>

          <div className="mt-7 grid gap-5 sm:grid-cols-2">
            <label className="text-sm font-medium sm:col-span-2">
              Audio file
              <span className="mt-2 flex min-h-24 cursor-pointer items-center justify-center gap-3 rounded-xl border border-dashed bg-background px-4 text-center text-sm text-muted-foreground hover:border-primary/60">
                <FileAudio className="size-5 text-primary" />
                {file
                  ? file.name
                  : "Choose WAV, MP3, M4A, or another browser-supported format"}
                <input
                  className="sr-only"
                  type="file"
                  accept="audio/*"
                  disabled={isBusy}
                  onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                />
              </span>
            </label>

            <label className="text-sm font-medium">
              Whisper model
              <select
                className="mt-2 h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-ring/20"
                value={modelChoice}
                disabled={isBusy}
                onChange={(event) => {
                  const choice = event.target.value;
                  setModelChoice(choice);
                  if (choice !== CUSTOM_MODEL_VALUE) setModelId(choice);
                }}
              >
                {WHISPER_MODEL_OPTIONS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.name} — {option.label}
                  </option>
                ))}
                <option value={CUSTOM_MODEL_VALUE}>
                  Custom compatible model
                </option>
              </select>
            </label>

            <label className="text-sm font-medium">
              Language hint
              <select
                className="mt-2 h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-ring/20"
                value={language}
                disabled={isBusy}
                onChange={(event) =>
                  setLanguage(event.target.value as "auto" | "en" | "ne")
                }
              >
                <option value="auto">Automatic / mixed</option>
                <option value="en">English</option>
                <option value="ne">Nepali</option>
              </select>
            </label>

            {selectedModel ? (
              <aside className="rounded-xl border bg-muted/60 p-4 text-sm sm:col-span-2">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold">
                    Why choose {selectedModel.name}?
                  </p>
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                    {selectedModel.label}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {selectedModel.parameters}
                  </span>
                </div>
                <p className="mt-2 leading-5">{selectedModel.importance}</p>
                <dl className="mt-3 grid gap-2 sm:grid-cols-2">
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Best for
                    </dt>
                    <dd className="mt-1 leading-5">{selectedModel.bestFor}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Trade-off
                    </dt>
                    <dd className="mt-1 leading-5">{selectedModel.tradeoff}</dd>
                  </div>
                </dl>
              </aside>
            ) : (
              <label className="text-sm font-medium sm:col-span-2">
                Custom Transformers.js model ID
                <input
                  className="mt-2 h-10 w-full rounded-md border bg-background px-3 font-mono text-xs outline-none focus:border-primary focus:ring-2 focus:ring-ring/20"
                  value={modelId}
                  disabled={isBusy}
                  onChange={(event) => setModelId(event.target.value)}
                  placeholder="For example: organization/whisper-compatible-model"
                />
                <span className="mt-2 block text-xs font-normal leading-5 text-muted-foreground">
                  Advanced option: the model must provide Whisper-compatible
                  ONNX weights supported by Transformers.js. Larger models may
                  exceed browser memory limits.
                </span>
              </label>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Button
              type="button"
              size="lg"
              className="min-w-44"
              disabled={!file || !modelId.trim() || isBusy}
              onClick={transcribeFile}
            >
              {(status === "initializing" || status === "transcribing") && (
                <LoaderCircle className="animate-spin" />
              )}
              {status === "initializing"
                ? "Loading model…"
                : status === "transcribing"
                  ? "Transcribing…"
                  : "Transcribe file"}
            </Button>

            <span className="text-xs font-medium uppercase text-muted-foreground">
              or
            </span>

            <Button
              type="button"
              size="lg"
              variant={isRecording ? "destructive" : "outline"}
              className="min-w-44"
              disabled={
                !modelId.trim() ||
                status === "initializing" ||
                status === "transcribing"
              }
              aria-pressed={isRecording}
              onClick={() =>
                void (isRecording ? stopRecording() : startRecording())
              }
            >
              {isRecording ? <MicOff /> : <Mic />}
              {isRecording ? "Stop and transcribe" : "Record live voice"}
            </Button>
          </div>

          {isRecording && (
            <div
              className="mt-5 rounded-lg bg-destructive/10 p-4"
              role="status"
              aria-live="polite"
            >
              <div className="flex items-center justify-between gap-4">
                <p className="text-sm font-medium text-destructive">
                  Recording locally…
                </p>
                <time className="font-mono text-lg font-semibold tabular-nums text-destructive">
                  {formatRecordingDuration(recordingDuration)}
                </time>
              </div>
              <div
                className="mt-3 flex h-14 items-center gap-1 rounded-md bg-background/70 px-3"
                aria-hidden="true"
              >
                {waveform.map((level, index) => (
                  <span
                    // Position is stable as old samples move from right to left.
                    key={index}
                    className="min-h-1 flex-1 rounded-full bg-destructive/80 transition-[height] duration-75"
                    style={{ height: `${Math.max(8, level * 100)}%` }}
                  />
                ))}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Speak naturally, then press “Stop and transcribe.” Whisper will
                run once after you stop; this is not streaming transcription.
              </p>
            </div>
          )}

          {!isRecording && (isBusy || progress) && (
            <div
              className="mt-5 rounded-lg bg-muted p-4"
              role="status"
              aria-live="polite"
            >
              <p className="text-sm font-medium">
                {progress?.message ??
                  (status === "transcribing"
                    ? "Running Whisper inference"
                    : "Initializing Whisper")}
              </p>
              {progressValue !== undefined && (
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-background">
                  <div
                    className="h-full rounded-full bg-primary transition-[width]"
                    style={{
                      width: `${Math.max(0, Math.min(100, progressValue))}%`,
                    }}
                  />
                </div>
              )}
              {progressValue !== undefined && (
                <p className="mt-2 text-xs text-muted-foreground">
                  {progressValue.toFixed(1)}%
                </p>
              )}
            </div>
          )}

          {error && (
            <p
              className="mt-5 rounded-lg bg-destructive/10 p-4 text-sm text-destructive"
              role="alert"
            >
              {error}
            </p>
          )}

          <dl className="mt-6 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <div className="rounded-lg border p-3">
              <dt className="text-xs text-muted-foreground">Recording</dt>
              <dd className="mt-1 font-mono font-medium tabular-nums">
                {formatRecordingDuration(recordingDuration)}
              </dd>
            </div>
            <div className="rounded-lg border p-3">
              <dt className="text-xs text-muted-foreground">Backend</dt>
              <dd className="mt-1 font-medium uppercase">{backend ?? "—"}</dd>
            </div>
            <div className="rounded-lg border p-3">
              <dt className="text-xs text-muted-foreground">Initialization</dt>
              <dd className="mt-1 font-medium">
                {formatDuration(initializationDuration)}
              </dd>
            </div>
            <div className="rounded-lg border p-3">
              <dt className="text-xs text-muted-foreground">Inference</dt>
              <dd className="mt-1 font-medium">
                {formatDuration(inferenceDuration)}
              </dd>
            </div>
          </dl>

          <label className="mt-6 block text-sm font-medium">
            Transcript
            <textarea
              className="mt-2 min-h-40 w-full resize-y rounded-lg border bg-background px-4 py-3 text-sm leading-6 outline-none focus:border-primary focus:ring-2 focus:ring-ring/20"
              value={transcript}
              onChange={(event) => setTranscript(event.target.value)}
              placeholder="The local transcript will appear here. You can edit it after transcription."
            />
          </label>

          <p className="mt-4 text-xs leading-5 text-muted-foreground">
            Whisper Tiny trades accuracy for download size and speed. Nepali and
            mixed-language results may be noticeably less accurate than clear
            English audio, especially with noise or overlapping voices.
          </p>
        </section>
        <GroqWhisperPoc />
      </div>
    </main>
  );
}
