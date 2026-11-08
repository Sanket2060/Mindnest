"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { Mic, Square, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface VoiceRecorderProps {
  onTranscript: (text: string) => void;
  disabled?: boolean;
}

type RecorderState = "idle" | "recording" | "processing";

export function VoiceRecorder({ onTranscript, disabled }: VoiceRecorderProps) {
  const [state, setState] = useState<RecorderState>("idle");
  const [duration, setDuration] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mediaRef = useRef<MediaRecorder | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animFrameRef = useRef<number>(0);
  const timerRef = useRef<ReturnType<typeof setInterval>>(undefined);
  const chunksRef = useRef<Blob[]>([]);

  const stopRecording = useCallback(() => {
    if (mediaRef.current?.state === "recording") {
      mediaRef.current.stop();
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = undefined;
    }
    cancelAnimationFrame(animFrameRef.current);
    setState("processing");

    // Simulate transcription processing
    setTimeout(() => {
      const mockTranscripts = [
        "Today was mostly about finishing a project I have been working on for a while. It felt really good to finally cross that off my list and see it come together.",
        "I spent some time with family today and it was nice to just slow down and be present with them. We had a simple dinner and talked about nothing in particular.",
        "There was a moment today where I felt a bit overwhelmed with everything on my plate, but I took a few deep breaths and it passed. I am learning to manage it better.",
        "I went for a walk this afternoon and the weather was perfect. Sometimes the simplest things make the biggest difference in how the day feels.",
        "I want to remember that feeling of quiet satisfaction from today. It was not a big moment, but it felt important and real.",
      ];
      const randomIndex = Math.floor(Math.random() * mockTranscripts.length);
      onTranscript(mockTranscripts[randomIndex]);
      setState("idle");
      setDuration(0);
    }, 1800);
  }, [onTranscript]);

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      const audioCtx = new AudioContext();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      mediaRef.current = mediaRecorder;
      analyserRef.current = analyser;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.start();
      setState("recording");
      setDuration(0);

      timerRef.current = setInterval(() => {
        setDuration((prev) => prev + 1);
      }, 1000);

      // Draw waveform
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          const bufferLength = analyser.frequencyBinCount;
          const dataArray = new Uint8Array(bufferLength);

          const draw = () => {
            animFrameRef.current = requestAnimationFrame(draw);
            analyser.getByteFrequencyData(dataArray);

            const width = canvas.width;
            const height = canvas.height;
            ctx.clearRect(0, 0, width, height);

            const barCount = 40;
            const barWidth = Math.max(2, (width / barCount) * 0.6);
            const gap = (width - barCount * barWidth) / (barCount - 1);
            const step = Math.floor(bufferLength / barCount);

            for (let i = 0; i < barCount; i++) {
              const value = dataArray[i * step] || 0;
              const barHeight = Math.max(2, (value / 255) * height * 0.8);
              const x = i * (barWidth + gap);
              const y = (height - barHeight) / 2;

              ctx.fillStyle =
                getComputedStyle(document.documentElement)
                  .getPropertyValue("color-scheme") === "dark"
                  ? "rgba(0.65, 0.65, 0.65, 0.5)"
                  : "rgba(0.45, 0.55, 0.50, 0.4)";
              ctx.beginPath();
              ctx.roundRect(x, y, barWidth, barHeight, 1);
              ctx.fill();
            }
          };

          draw();
        }
      }
    } catch {
      setState("idle");
    }
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      cancelAnimationFrame(animFrameRef.current);
      if (mediaRef.current?.stream) {
        mediaRef.current.stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const handleClick = () => {
    if (disabled) return;
    if (state === "recording") {
      stopRecording();
    } else if (state === "idle") {
      startRecording();
    }
  };

  const formatDuration = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  return (
    <div className="flex flex-col items-center gap-5">
      {/* Waveform canvas */}
      <div
        className={cn(
          "w-full max-w-[320px] h-12 transition-opacity duration-300",
          state === "recording" ? "opacity-100" : "opacity-0"
        )}
      >
        <canvas
          ref={canvasRef}
          width={320}
          height={48}
          className="w-full h-full"
        />
      </div>

      {/* Duration display */}
      {state === "recording" && (
        <p className="text-sm text-muted-foreground tabular-nums">
          {formatDuration(duration)}
        </p>
      )}

      {/* Main mic button */}
      <button
        onClick={handleClick}
        disabled={disabled}
        className={cn(
          "relative flex items-center justify-center rounded-full transition-all duration-200 outline-none focus-visible:ring-4 focus-visible:ring-ring/30",
          state === "idle"
            ? "size-24 bg-primary text-primary-foreground hover:bg-primary/90 active:scale-95"
            : "size-28 bg-destructive text-white hover:bg-destructive/90 active:scale-95",
          state === "processing" && "pointer-events-none opacity-60",
          disabled && "pointer-events-none opacity-40"
        )}
        aria-label={state === "recording" ? "Stop recording" : "Start recording"}
      >
        {/* Pulse rings when recording */}
        {state === "recording" && (
          <>
            <span className="absolute inset-0 rounded-full bg-destructive/20 animate-journal-pulse" />
            <span className="absolute inset-0 rounded-full bg-destructive/10 animate-journal-pulse [animation-delay:0.6s]" />
          </>
        )}

        {/* Icon */}
        <span className="relative z-10">
          {state === "recording" ? (
            <Square className="size-7" fill="currentColor" />
          ) : state === "processing" ? (
            <Pencil className="size-7 animate-pulse" />
          ) : (
            <Mic className="size-7" />
          )}
        </span>
      </button>

      {/* Helper text */}
      <p className="text-sm text-muted-foreground text-center">
        {state === "idle" && "Tap to answer"}
        {state === "recording" && "Tap to stop"}
        {state === "processing" && "Thinking about what you shared..."}
      </p>
    </div>
  );
}
