// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GroqWhisperPoc } from "@/features/journal/speech-recognition/groq/groq-whisper-poc";
import { DEFAULT_GROQ_PROMPT } from "@/features/journal/speech-recognition/groq/constants";

const audioCaptureMock = vi.hoisted(() => ({
  start: vi.fn(async () => undefined),
  stop: vi.fn(async () => new Blob(["recording"], { type: "audio/webm" })),
  cancel: vi.fn(),
}));

vi.mock("@/features/journal/speech-recognition/audio/audio-capture", () => ({
  AudioCapture: class AudioCapture {
    start = audioCaptureMock.start;
    stop = audioCaptureMock.stop;
    cancel = audioCaptureMock.cancel;
  },
  getMicrophoneErrorMessage: () => "Microphone error.",
}));

describe("GroqWhisperPoc", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("submits the selected settings and displays an editable transcript", async () => {
    let resolveRequest!: (response: Response) => void;
    const fetchMock = vi.spyOn(globalThis, "fetch").mockReturnValue(
      new Promise<Response>((resolve) => {
        resolveRequest = resolve;
      }),
    );
    const { container } = render(<GroqWhisperPoc />);
    const fileInput =
      container.querySelector<HTMLInputElement>('input[type="file"]');
    expect(fileInput).not.toBeNull();
    fireEvent.change(fileInput!, {
      target: {
        files: [new File(["audio"], "nepali.webm", { type: "audio/webm" })],
      },
    });

    expect(screen.getByLabelText(/Optional style prompt/)).toHaveValue(
      DEFAULT_GROQ_PROMPT,
    );
    fireEvent.change(screen.getByLabelText(/Groq model/), {
      target: { value: "whisper-large-v3" },
    });
    fireEvent.change(screen.getByLabelText("Language"), {
      target: { value: "ne" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Transcribe with Groq" }),
    );

    expect(
      screen.getByRole("button", { name: "Sending to Groq…" }),
    ).toBeDisabled();
    resolveRequest(
      Response.json({
        text: "Aaja office ma meeting thiyo.",
        language: "ne",
      }),
    );
    await waitFor(() =>
      expect(screen.getByLabelText("Groq transcript")).toHaveValue(
        "Aaja office ma meeting thiyo.",
      ),
    );
    const body = fetchMock.mock.calls[0][1]?.body as FormData;
    expect(body.get("model")).toBe("whisper-large-v3");
    expect(body.get("language")).toBe("ne");
    expect(body.get("prompt")).toBe(DEFAULT_GROQ_PROMPT);
  });

  it("shows a safe error returned by the server route", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json({ error: "Rate limit reached." }, { status: 429 }),
    );
    const { container } = render(<GroqWhisperPoc />);
    const fileInput =
      container.querySelector<HTMLInputElement>('input[type="file"]');
    fireEvent.change(fileInput!, {
      target: {
        files: [new File(["audio"], "sample.wav", { type: "audio/wav" })],
      },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Transcribe with Groq" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Rate limit reached.",
    );
  });

  it("records live voice and uploads it after stopping", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(Response.json({ text: "Ke cha?", language: "ne" }));
    render(<GroqWhisperPoc />);

    fireEvent.click(
      screen.getByRole("button", { name: "Record voice for Groq" }),
    );
    const stopButton = await screen.findByRole("button", {
      name: "Stop and send to Groq",
    });
    fireEvent.click(stopButton);

    await waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
    expect(audioCaptureMock.start).toHaveBeenCalledOnce();
    expect(audioCaptureMock.stop).toHaveBeenCalledOnce();
    const body = fetchMock.mock.calls[0][1]?.body as FormData;
    const uploadedRecording = body.get("file") as File;
    expect(uploadedRecording.name).toBe("live-recording.webm");
    expect(uploadedRecording.size).toBeGreaterThan(0);
  });
});
