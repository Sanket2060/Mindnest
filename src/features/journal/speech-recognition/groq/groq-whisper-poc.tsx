"use client";

import { useEffect, useRef, useState } from "react";
import { Cloud, FileAudio, LoaderCircle, Mic, MicOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AudioCapture,
  getMicrophoneErrorMessage,
} from "@/features/journal/speech-recognition/audio/audio-capture";
import {
  DEFAULT_GROQ_PROMPT,
  GROQ_TRANSCRIPTION_MODELS,
  GROQ_TRANSCRIPTION_ROUTE,
  type GroqTranscriptionModel,
} from "@/features/journal/speech-recognition/groq/constants";

type Language = "auto" | "ne" | "en";

function formatDuration(durationMs: number | null) {
  return durationMs === null ? "—" : `${(durationMs / 1_000).toFixed(2)} s`;
}

function formatRecordingDuration(durationMs: number | null) {
  if (durationMs === null) return "—";
  const totalTenths = Math.floor(durationMs / 100);
  const minutes = Math.floor(totalTenths / 600);
  const seconds = Math.floor((totalTenths % 600) / 10);
  return `${minutes.toString().padStart(2, "0")}:${seconds
    .toString()
    .padStart(2, "0")}.${totalTenths % 10}`;
}

function recordingFileName(type: string) {
  return type.includes("mp4") ? "live-recording.m4a" : "live-recording.webm";
}

const EMPTY_WAVEFORM = Array.from({ length: 32 }, () => 0);

export function GroqWhisperPoc() {
  const audioCaptureRef = useRef<AudioCapture | null>(null);
  const recordingStartedAtRef = useRef<number | null>(null);
  const recordingTimerRef = useRef<number | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [recording, setRecording] = useState<Blob | null>(null);
  const [model, setModel] = useState<GroqTranscriptionModel>(
    "whisper-large-v3-turbo",
  );
  const [language, setLanguage] = useState<Language>("auto");
  const [prompt, setPrompt] = useState(DEFAULT_GROQ_PROMPT);
  const [transcript, setTranscript] = useState("");
  const [duration, setDuration] = useState<number | null>(null);
  const [detectedLanguage, setDetectedLanguage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState<number | null>(
    null,
  );
  const [waveform, setWaveform] = useState(EMPTY_WAVEFORM);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      audioCaptureRef.current?.cancel();
      if (recordingTimerRef.current !== null) {
        window.clearInterval(recordingTimerRef.current);
      }
    };
  }, []);

  const submit = async (source?: Blob) => {
    const audio = source ?? recording ?? file;
    if (!audio || isLoading) return;

    const body = new FormData();
    body.append(
      "file",
      audio,
      audio instanceof File ? audio.name : recordingFileName(audio.type),
    );
    body.append("model", model);
    body.append("language", language);
    body.append("prompt", prompt);

    setIsLoading(true);
    setError(null);
    setTranscript("");
    setDuration(null);
    setDetectedLanguage(null);
    const startedAt = performance.now();

    try {
      const response = await fetch(GROQ_TRANSCRIPTION_ROUTE, {
        method: "POST",
        body,
      });
      const payload = (await response.json()) as {
        text?: string;
        language?: string | null;
        error?: string;
      };
      if (!response.ok) {
        throw new Error(payload.error ?? "Groq transcription failed.");
      }

      setTranscript(payload.text ?? "");
      setDetectedLanguage(payload.language ?? null);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Groq transcription failed.",
      );
    } finally {
      setDuration(performance.now() - startedAt);
      setIsLoading(false);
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
    setRecording(null);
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
      setIsRecording(true);
    } catch (caught) {
      capture.cancel();
      audioCaptureRef.current = null;
      setError(getMicrophoneErrorMessage(caught));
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
    setIsRecording(false);

    try {
      const completedRecording = await capture.stop();
      audioCaptureRef.current = null;
      setRecording(completedRecording);
      await submit(completedRecording);
    } catch (caught) {
      capture.cancel();
      audioCaptureRef.current = null;
      setError(getMicrophoneErrorMessage(caught));
    }
  };

  const selectedModel = GROQ_TRANSCRIPTION_MODELS.find(
    (option) => option.id === model,
  );

  return (
    <section className="mt-8 rounded-2xl border bg-card p-5 shadow-sm sm:p-8">
      <div className="flex items-start gap-3">
        <span className="rounded-lg bg-primary/10 p-2 text-primary">
          <Cloud className="size-5" />
        </span>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            Cloud comparison test
          </p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight">
            Groq Whisper Transcription Test
          </h2>
        </div>
      </div>

      <p className="mt-3 text-sm leading-6 text-muted-foreground">
        Test whether Whisper preserves spoken English words while writing Nepali
        speech in Romanized Nepali. Unlike the local test above, this sends the
        selected audio and prompt to Groq for processing.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium sm:col-span-2">
          Audio file
          <span className="mt-2 flex min-h-20 cursor-pointer items-center justify-center gap-3 rounded-xl border border-dashed bg-background px-4 text-center text-sm text-muted-foreground hover:border-primary/60">
            <FileAudio className="size-5 text-primary" />
            {file ? file.name : "Choose an audio file up to 25 MB"}
            <input
              className="sr-only"
              type="file"
              accept="audio/*,.mp4"
              disabled={isLoading || isRecording}
              onChange={(event) => {
                setFile(event.target.files?.[0] ?? null);
                setRecording(null);
                setRecordingDuration(null);
              }}
            />
          </span>
        </label>

        <label className="text-sm font-medium">
          Groq model
          <select
            className="mt-2 h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-ring/20"
            value={model}
            disabled={isLoading || isRecording}
            onChange={(event) =>
              setModel(event.target.value as GroqTranscriptionModel)
            }
          >
            {GROQ_TRANSCRIPTION_MODELS.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
          <span className="mt-1 block text-xs font-normal text-muted-foreground">
            {selectedModel?.description}
          </span>
        </label>

        <label className="text-sm font-medium">
          Language
          <select
            className="mt-2 h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-ring/20"
            value={language}
            disabled={isLoading || isRecording}
            onChange={(event) => setLanguage(event.target.value as Language)}
          >
            <option value="auto">Automatic</option>
            <option value="ne">Nepali (ne)</option>
            <option value="en">English (en)</option>
          </select>
        </label>

        <label className="text-sm font-medium sm:col-span-2">
          Optional style prompt
          <textarea
            className="mt-2 min-h-24 w-full resize-y rounded-lg border bg-background px-3 py-2 text-sm leading-6 outline-none focus:border-primary focus:ring-2 focus:ring-ring/20"
            value={prompt}
            maxLength={1_000}
            disabled={isLoading || isRecording}
            onChange={(event) => setPrompt(event.target.value)}
          />
          <span className="mt-1 block text-xs font-normal leading-5 text-muted-foreground">
            This guides spelling and style; it does not guarantee Romanized
            output and does not use a separate transliteration model.
          </span>
        </label>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Button
          type="button"
          size="lg"
          disabled={(!file && !recording) || isLoading || isRecording}
          onClick={() => void submit()}
        >
          {isLoading && <LoaderCircle className="animate-spin" />}
          {isLoading ? "Sending to Groq…" : "Transcribe with Groq"}
        </Button>
        <span className="text-xs font-medium uppercase text-muted-foreground">
          or
        </span>
        <Button
          type="button"
          size="lg"
          variant={isRecording ? "destructive" : "outline"}
          disabled={isLoading}
          aria-pressed={isRecording}
          onClick={() =>
            void (isRecording ? stopRecording() : startRecording())
          }
        >
          {isRecording ? <MicOff /> : <Mic />}
          {isRecording ? "Stop and send to Groq" : "Record voice for Groq"}
        </Button>
      </div>

      {isRecording && (
        <div
          className="mt-4 rounded-lg bg-destructive/10 p-4"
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
            className="mt-3 flex h-12 items-center gap-1 rounded-md bg-background/70 px-3"
            aria-hidden="true"
          >
            {waveform.map((level, index) => (
              <span
                key={index}
                className="min-h-1 flex-1 rounded-full bg-destructive/80 transition-[height] duration-75"
                style={{ height: `${Math.max(8, level * 100)}%` }}
              />
            ))}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Audio stays local while recording. Press stop to upload the
            completed recording to Groq and transcribe it once.
          </p>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-4">
        <p className="text-sm text-muted-foreground">
          Total request:{" "}
          <strong className="text-foreground">
            {formatDuration(duration)}
          </strong>
          {detectedLanguage ? ` · Detected: ${detectedLanguage}` : ""}
        </p>
        {recordingDuration !== null && (
          <p className="text-sm text-muted-foreground">
            Recording: {formatRecordingDuration(recordingDuration)}
          </p>
        )}
      </div>

      {error && (
        <p
          className="mt-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive"
          role="alert"
        >
          {error}
        </p>
      )}

      <label className="mt-5 block text-sm font-medium">
        Groq transcript
        <textarea
          className="mt-2 min-h-32 w-full resize-y rounded-lg border bg-background px-4 py-3 text-sm leading-6 outline-none focus:border-primary focus:ring-2 focus:ring-ring/20"
          value={transcript}
          onChange={(event) => setTranscript(event.target.value)}
          placeholder="The Groq transcription will appear here and remain editable."
        />
      </label>
    </section>
  );
}
