// @vitest-environment jsdom

import { act, fireEvent, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useQuestionSpeech } from "@/features/journal/hooks/use-question-speech";
import type {
  QuestionSpeechProviderCallbacks,
  QuestionSpeechProviderFactory,
} from "@/features/journal/speech-synthesis/provider-types";

function setupProvider(isSupported = true) {
  let callbacks!: QuestionSpeechProviderCallbacks;
  const provider = {
    isSupported,
    prepare: vi.fn(async () => {
      callbacks.onStatusChange("loading");
      callbacks.onStatusChange("ready");
    }),
    speak: vi.fn(async () => {
      callbacks.onStatusChange("speaking");
    }),
    stop: vi.fn(() => callbacks.onStatusChange("idle")),
    dispose: vi.fn(),
  };
  const factory: QuestionSpeechProviderFactory = (nextCallbacks) => {
    callbacks = nextCallbacks;
    return provider;
  };
  return { callbacks: () => callbacks, factory, provider };
}

function setUserActivation(hasBeenActive: boolean) {
  Object.defineProperty(navigator, "userActivation", {
    configurable: true,
    value: { hasBeenActive },
  });
}

describe("useQuestionSpeech", () => {
  beforeEach(() => vi.useFakeTimers());

  afterEach(() => {
    Reflect.deleteProperty(navigator, "userActivation");
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("automatically plays a prepared question after browser activation", async () => {
    setUserActivation(true);
    const { factory, provider } = setupProvider();
    renderHook(() =>
      useQuestionSpeech({
        questionKey: "journal-1:1",
        questionText: "How are you feeling?",
        providerFactory: factory,
      }),
    );

    await act(async () => vi.runAllTimersAsync());

    expect(provider.prepare).toHaveBeenCalledOnce();
    expect(provider.speak).toHaveBeenCalledOnce();
  });

  it("plays on the first interaction when a restored page has no activation", async () => {
    setUserActivation(false);
    const { factory, provider } = setupProvider();
    renderHook(() =>
      useQuestionSpeech({
        questionKey: "journal-1:1",
        questionText: "How are you feeling?",
        providerFactory: factory,
      }),
    );
    await act(async () => vi.runAllTimersAsync());
    expect(provider.speak).not.toHaveBeenCalled();

    await act(async () => fireEvent.pointerDown(document.body));

    expect(provider.speak).toHaveBeenCalledOnce();
  });

  it("prepares each new question without autoplaying it", async () => {
    const { factory, provider } = setupProvider();
    const { result, rerender } = renderHook(
      ({ questionKey, questionText }) =>
        useQuestionSpeech({
          questionKey,
          questionText,
          providerFactory: factory,
        }),
      {
        initialProps: {
          questionKey: "journal-1:1",
          questionText: "How are you feeling today?",
        },
      },
    );

    await act(async () => vi.runAllTimersAsync());

    expect(result.current.isSupported).toBe(true);
    expect(provider.prepare).toHaveBeenCalledOnce();
    expect(provider.prepare).toHaveBeenCalledWith(
      "How are you feeling today?",
      undefined,
    );
    expect(provider.speak).not.toHaveBeenCalled();
    expect(result.current.isSpeaking).toBe(false);

    rerender({
      questionKey: "journal-1:1",
      questionText: "How are you feeling today?",
    });
    await act(async () => vi.runAllTimersAsync());
    expect(provider.prepare).toHaveBeenCalledOnce();
  });

  it("keeps the initial provider factory when its identity changes", () => {
    const createProvider = () => ({
      isSupported: true,
      prepare: vi.fn(async () => undefined),
      speak: vi.fn(async () => undefined),
      stop: vi.fn(),
      dispose: vi.fn(),
    });
    const firstProvider = createProvider();
    const secondProvider = createProvider();
    const firstFactory = vi.fn(() => firstProvider);
    const secondFactory = vi.fn(() => secondProvider);

    const { rerender } = renderHook(
      ({ factory }: { factory: QuestionSpeechProviderFactory }) =>
        useQuestionSpeech({
          questionKey: "journal-1:1",
          questionText: "How are you feeling?",
          providerFactory: factory,
        }),
      { initialProps: { factory: firstFactory } },
    );

    rerender({ factory: secondFactory });

    expect(firstFactory).toHaveBeenCalledOnce();
    expect(secondFactory).not.toHaveBeenCalled();
    expect(firstProvider.dispose).not.toHaveBeenCalled();
  });

  it("stops the previous question before speaking a new one", async () => {
    const { factory, provider } = setupProvider();
    const { rerender } = renderHook(
      ({ questionKey, questionText }) =>
        useQuestionSpeech({
          questionKey,
          questionText,
          providerFactory: factory,
        }),
      {
        initialProps: {
          questionKey: "journal-1:1",
          questionText: "Question one?",
        },
      },
    );
    await act(async () => vi.runAllTimersAsync());
    const stopCount = provider.stop.mock.calls.length;

    rerender({
      questionKey: "journal-1:2",
      questionText: "Question two?",
    });
    await act(async () => vi.runAllTimersAsync());

    expect(provider.stop.mock.calls.length).toBeGreaterThan(stopCount);
    expect(provider.prepare).toHaveBeenCalledTimes(2);
  });

  it("supports replay and stopping playback", async () => {
    const { factory, provider } = setupProvider();
    const { result } = renderHook(() =>
      useQuestionSpeech({
        questionKey: "journal-1:1",
        questionText: "How are you feeling?",
        providerFactory: factory,
      }),
    );
    await act(async () => vi.runAllTimersAsync());

    await act(async () => result.current.replay());
    expect(provider.speak).toHaveBeenCalledOnce();

    act(() => result.current.stop());
    expect(result.current.isSpeaking).toBe(false);
    expect(provider.stop).toHaveBeenCalled();
  });

  it("reports provider errors and allows retry", async () => {
    const { callbacks, factory, provider } = setupProvider();
    const { result } = renderHook(() =>
      useQuestionSpeech({
        questionKey: "journal-1:1",
        questionText: "How are you feeling?",
        providerFactory: factory,
      }),
    );
    await act(async () => vi.runAllTimersAsync());

    act(() => callbacks().onError("Natural voice unavailable."));
    expect(result.current.speechError).toBe("Natural voice unavailable.");

    await act(async () => result.current.replay());
    expect(result.current.speechError).toBeNull();
    expect(provider.speak).toHaveBeenCalledOnce();
  });

  it("gracefully reports unsupported browsers", async () => {
    const { factory, provider } = setupProvider(false);
    const { result } = renderHook(() =>
      useQuestionSpeech({
        questionKey: "journal-1:1",
        questionText: "How are you feeling?",
        providerFactory: factory,
      }),
    );
    await act(async () => vi.runAllTimersAsync());

    expect(result.current.isSupported).toBe(false);
    expect(provider.prepare).not.toHaveBeenCalled();
    expect(provider.speak).not.toHaveBeenCalled();
  });
});
