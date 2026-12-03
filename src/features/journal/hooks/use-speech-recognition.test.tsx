// @vitest-environment jsdom

import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useSpeechRecognition } from "@/features/journal/hooks/use-speech-recognition";
import { createWebSpeechProvider } from "@/features/journal/speech-recognition/providers/web-speech-provider";
import type {
  SpeechRecognitionProviderCallbacks,
  SpeechRecognitionProviderFactory,
} from "@/features/journal/speech-recognition/provider-types";

class FakeSpeechRecognition {
  static instances: FakeSpeechRecognition[] = [];

  continuous = false;
  interimResults = false;
  lang = "";
  start = vi.fn();
  stop = vi.fn();
  onresult: ((event: never) => void) | null = null;
  onend: (() => void) | null = null;
  onerror: ((event: never) => void) | null = null;

  constructor() {
    FakeSpeechRecognition.instances.push(this);
  }
}

describe("useSpeechRecognition", () => {
  beforeEach(() => {
    FakeSpeechRecognition.instances = [];
    window.SpeechRecognition = FakeSpeechRecognition as unknown as NonNullable<
      typeof window.SpeechRecognition
    >;
    delete window.webkitSpeechRecognition;
  });

  afterEach(() => {
    delete window.SpeechRecognition;
    delete window.webkitSpeechRecognition;
  });

  it("reports unsupported browsers without preventing typed input", async () => {
    delete window.SpeechRecognition;
    const onTranscriptChange = vi.fn();
    const { result } = renderHook(() =>
      useSpeechRecognition({
        transcript: "",
        onTranscriptChangeAction: onTranscriptChange,
        resetKey: "question-1",
        providerFactory: createWebSpeechProvider,
      }),
    );

    await act(async () => result.current.start());

    expect(result.current.isSupported).toBe(false);
    expect(result.current.speechError).toContain("not available");
  });

  it("combines final and interim speech with the existing transcript", async () => {
    const onTranscriptChange = vi.fn();
    const { result } = renderHook(() =>
      useSpeechRecognition({
        transcript: "Typed beginning.",
        onTranscriptChangeAction: onTranscriptChange,
        resetKey: "question-1",
        providerFactory: createWebSpeechProvider,
      }),
    );

    await act(async () => result.current.start());
    const recognition = FakeSpeechRecognition.instances[0];
    act(() => {
      recognition.onresult?.({
        results: [
          { isFinal: true, 0: { transcript: "I felt calm." } },
          { isFinal: false, 0: { transcript: "Then I went outside" } },
        ],
      } as never);
    });

    expect(onTranscriptChange).toHaveBeenLastCalledWith(
      "Typed beginning. I felt calm. Then I went outside",
    );
    expect(result.current.interimTranscript).toBe("Then I went outside");
    expect(result.current.isListening).toBe(true);
  });

  it("stops recognition before applying a typed correction", async () => {
    const onTranscriptChange = vi.fn();
    const { result } = renderHook(() =>
      useSpeechRecognition({
        transcript: "Voice draft",
        onTranscriptChangeAction: onTranscriptChange,
        resetKey: "question-1",
        providerFactory: createWebSpeechProvider,
      }),
    );

    await act(async () => result.current.start());
    const recognition = FakeSpeechRecognition.instances[0];
    act(() => result.current.updateTranscript("Corrected typed draft"));

    expect(recognition.stop).toHaveBeenCalledOnce();
    expect(onTranscriptChange).toHaveBeenLastCalledWith(
      "Corrected typed draft",
    );
    expect(result.current.isListening).toBe(false);
  });

  it("stops and cleans up when the question changes", async () => {
    const onTranscriptChange = vi.fn();
    const { result, rerender } = renderHook(
      ({ resetKey }) =>
        useSpeechRecognition({
          transcript: "Draft",
          onTranscriptChangeAction: onTranscriptChange,
          resetKey,
          providerFactory: createWebSpeechProvider,
        }),
      { initialProps: { resetKey: "question-1" } },
    );

    await act(async () => result.current.start());
    const recognition = FakeSpeechRecognition.instances[0];
    rerender({ resetKey: "question-2" });

    expect(recognition.stop).toHaveBeenCalledOnce();
    expect(result.current.isListening).toBe(false);
  });

  it("reports microphone permission errors", async () => {
    const { result } = renderHook(() =>
      useSpeechRecognition({
        transcript: "",
        onTranscriptChangeAction: vi.fn(),
        resetKey: "question-1",
        providerFactory: createWebSpeechProvider,
      }),
    );

    await act(async () => result.current.start());
    const recognition = FakeSpeechRecognition.instances[0];
    act(() => recognition.onerror?.({ error: "not-allowed" } as never));

    expect(result.current.isListening).toBe(false);
    expect(result.current.speechError).toContain("permission");
  });

  it("preserves manual edits made while final transcription is pending", async () => {
    let callbacks!: SpeechRecognitionProviderCallbacks;
    const providerFactory: SpeechRecognitionProviderFactory = (nextCallbacks) => {
      callbacks = nextCallbacks;
      return {
        isSupported: true,
        start: vi.fn(async () => callbacks.onStatusChange("recording")),
        stop: vi.fn(async () => callbacks.onStatusChange("transcribing")),
        cancel: vi.fn(),
        dispose: vi.fn(),
      };
    };
    const onTranscriptChange = vi.fn();
    const { result } = renderHook(() =>
      useSpeechRecognition({
        transcript: "Typed beginning.",
        onTranscriptChangeAction: onTranscriptChange,
        resetKey: "question-1",
        providerFactory,
      }),
    );

    await act(async () => result.current.start());
    await act(async () => result.current.stop());
    act(() => result.current.updateTranscript("Manually corrected."));
    act(() => callbacks.onFinalTranscript("Aaja ramailo bhayo."));

    expect(onTranscriptChange).toHaveBeenLastCalledWith(
      "Manually corrected. Aaja ramailo bhayo.",
    );
  });

  it("ignores results emitted by a provider from an earlier question", () => {
    const providerCallbacks: SpeechRecognitionProviderCallbacks[] = [];
    const providerFactory: SpeechRecognitionProviderFactory = (callbacks) => {
      providerCallbacks.push(callbacks);
      return {
        isSupported: true,
        start: vi.fn(async () => undefined),
        stop: vi.fn(async () => undefined),
        cancel: vi.fn(),
        dispose: vi.fn(),
      };
    };
    const onTranscriptChange = vi.fn();
    const { rerender } = renderHook(
      ({ resetKey }) =>
        useSpeechRecognition({
          transcript: "Current text.",
          onTranscriptChangeAction: onTranscriptChange,
          resetKey,
          providerFactory,
        }),
      { initialProps: { resetKey: "question-1" } },
    );

    rerender({ resetKey: "question-2" });
    act(() => providerCallbacks[0].onFinalTranscript("Stale result."));

    expect(onTranscriptChange).not.toHaveBeenCalled();
  });
});
