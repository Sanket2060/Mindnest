// @vitest-environment jsdom

import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useQuestionSpeech } from "@/features/journal/hooks/use-question-speech";

class FakeSpeechSynthesisUtterance {
  text: string;
  lang = "";
  rate = 1;
  pitch = 1;
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;

  constructor(text: string) {
    this.text = text;
  }
}

const speak = vi.fn();
const cancel = vi.fn();

function installSpeechSynthesis() {
  vi.stubGlobal("SpeechSynthesisUtterance", FakeSpeechSynthesisUtterance);
  vi.stubGlobal("speechSynthesis", {
    speak,
    cancel,
    pause: vi.fn(),
    resume: vi.fn(),
    getVoices: vi.fn(() => []),
    pending: false,
    speaking: false,
    paused: false,
    onvoiceschanged: null,
  });
}

describe("useQuestionSpeech", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    speak.mockClear();
    cancel.mockClear();
    installSpeechSynthesis();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("attempts to speak each new question once", () => {
    const { result, rerender } = renderHook(
      ({ questionKey, questionText }) =>
        useQuestionSpeech({ questionKey, questionText }),
      {
        initialProps: {
          questionKey: "journal-1:1",
          questionText: "How are you feeling today?",
        },
      },
    );

    act(() => vi.runAllTimers());

    expect(result.current.isSupported).toBe(true);
    expect(speak).toHaveBeenCalledOnce();
    expect(speak.mock.calls[0][0]).toMatchObject({
      text: "How are you feeling today?",
      lang: "en-US",
      rate: 0.95,
    });

    rerender({
      questionKey: "journal-1:1",
      questionText: "How are you feeling today?",
    });
    act(() => vi.runAllTimers());
    expect(speak).toHaveBeenCalledOnce();
  });

  it("stops the previous question before speaking a new one", () => {
    const { rerender } = renderHook(
      ({ questionKey, questionText }) =>
        useQuestionSpeech({ questionKey, questionText }),
      {
        initialProps: {
          questionKey: "journal-1:1",
          questionText: "Question one?",
        },
      },
    );
    act(() => vi.runAllTimers());
    const cancellationCount = cancel.mock.calls.length;

    rerender({
      questionKey: "journal-1:2",
      questionText: "Question two?",
    });
    act(() => vi.runAllTimers());

    expect(cancel.mock.calls.length).toBeGreaterThan(cancellationCount);
    expect(speak).toHaveBeenCalledTimes(2);
    expect(speak.mock.calls[1][0]).toMatchObject({ text: "Question two?" });
  });

  it("supports replay and stopping playback", () => {
    const { result } = renderHook(() =>
      useQuestionSpeech({
        questionKey: "journal-1:1",
        questionText: "How are you feeling?",
      }),
    );
    act(() => vi.runAllTimers());

    act(() => result.current.replay());
    expect(speak).toHaveBeenCalledTimes(2);
    expect(result.current.isSpeaking).toBe(true);

    act(() => result.current.stop());
    expect(result.current.isSpeaking).toBe(false);
    expect(cancel).toHaveBeenCalled();
  });

  it("returns to idle when the utterance finishes", () => {
    const { result } = renderHook(() =>
      useQuestionSpeech({
        questionKey: "journal-1:1",
        questionText: "How are you feeling?",
      }),
    );
    act(() => vi.runAllTimers());
    const utterance = speak.mock.calls[0][0] as FakeSpeechSynthesisUtterance;

    act(() => utterance.onend?.());

    expect(result.current.isSpeaking).toBe(false);
  });

  it("gracefully reports unsupported browsers", () => {
    vi.unstubAllGlobals();

    const { result } = renderHook(() =>
      useQuestionSpeech({
        questionKey: "journal-1:1",
        questionText: "How are you feeling?",
      }),
    );

    expect(result.current.isSupported).toBe(false);
    expect(speak).not.toHaveBeenCalled();
  });
});
