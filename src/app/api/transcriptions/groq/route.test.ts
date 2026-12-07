import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  requireAuthSession,
  SessionRequiredError,
} from "@/features/auth/server/session";
import { consumeJournalRateLimit } from "@/features/journal/server/journal-rate-limit";
import { POST } from "./route";

vi.mock("@/features/auth/server/session", () => ({
  SessionRequiredError: class SessionRequiredError extends Error {
    readonly status = 401;

    constructor() {
      super("A valid session is required.");
    }
  },
  requireAuthSession: vi.fn(),
}));

vi.mock(
  "@/features/journal/server/journal-rate-limit",
  async (importOriginal) => {
    const original =
      await importOriginal<
        typeof import("@/features/journal/server/journal-rate-limit")
      >();
    return { ...original, consumeJournalRateLimit: vi.fn() };
  },
);

const originalApiKey = process.env.GROQ_API_KEY;

function request(overrides?: {
  model?: string;
  language?: string;
  prompt?: string;
}) {
  const body = new FormData();
  body.append(
    "file",
    new File(["audio"], "sample.webm", { type: "audio/webm" }),
  );
  body.append("model", overrides?.model ?? "whisper-large-v3-turbo");
  body.append("language", overrides?.language ?? "ne");
  body.append("prompt", overrides?.prompt ?? "Romanized Nepali context");
  return new Request("http://localhost/api/transcriptions/groq", {
    method: "POST",
    body,
  });
}

describe("POST /api/transcriptions/groq", () => {
  beforeEach(() => {
    process.env.GROQ_API_KEY = "server-secret";
    vi.mocked(requireAuthSession).mockResolvedValue({
      user: { id: "anonymous-user", isAnonymous: true },
    } as Awaited<ReturnType<typeof requireAuthSession>>);
    vi.mocked(consumeJournalRateLimit).mockReturnValue({ allowed: true });
  });

  afterEach(() => {
    if (originalApiKey === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = originalApiKey;
    vi.restoreAllMocks();
  });

  it("forwards audio and fixed transcription settings without exposing the key", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(
        Response.json({ text: "Ke cha sathiharu?", language: "ne" }),
      );

    const response = await POST(request());

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      text: "Ke cha sathiharu?",
      language: "ne",
    });
    const [, options] = fetchMock.mock.calls[0];
    expect(options?.headers).toEqual({ Authorization: "Bearer server-secret" });
    const upstream = options?.body as FormData;
    expect(upstream.get("model")).toBe("whisper-large-v3-turbo");
    expect(upstream.get("language")).toBe("ne");
    expect(upstream.get("prompt")).toBe("Romanized Nepali context");
    expect(upstream.get("temperature")).toBe("0");
    expect(upstream.get("response_format")).toBe("verbose_json");
  });

  it("omits the language hint when automatic detection is selected", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(Response.json({ text: "hello" }));

    await POST(request({ language: "auto" }));

    const upstream = fetchMock.mock.calls[0][1]?.body as FormData;
    expect(upstream.has("language")).toBe(false);
  });

  it("rejects unsupported models before contacting Groq", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");

    const response = await POST(request({ model: "unsupported" }));

    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects unsupported file types before contacting Groq", async () => {
    const body = new FormData();
    body.append(
      "file",
      new File(["not audio"], "notes.txt", { type: "text/plain" }),
    );
    body.append("model", "whisper-large-v3-turbo");
    body.append("language", "auto");
    body.append("prompt", "");
    const fetchMock = vi.spyOn(globalThis, "fetch");

    const response = await POST(
      new Request("http://localhost/api/transcriptions/groq", {
        method: "POST",
        body,
      }),
    );

    expect(response.status).toBe(415);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reports missing server configuration without exposing details", async () => {
    delete process.env.GROQ_API_KEY;
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    const response = await POST(request());

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({
      error: "Transcription is temporarily unavailable. Please try again later.",
    });
  });

  it("does not pass through Groq API error details", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json(
        { error: { message: "Rate limit reached." } },
        { status: 429 },
      ),
    );

    const response = await POST(request());

    expect(response.status).toBe(429);
    await expect(response.json()).resolves.toEqual({
      error: "Transcription is busy right now. Please try again shortly.",
    });
  });

  it("requires a validated journal session", async () => {
    vi.mocked(requireAuthSession).mockRejectedValue(new SessionRequiredError());
    const fetchMock = vi.spyOn(globalThis, "fetch");

    const response = await POST(request());

    expect(response.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rate limits transcription before contacting Groq", async () => {
    vi.mocked(consumeJournalRateLimit).mockReturnValue({
      allowed: false,
      retryAfterSeconds: 25,
    });
    const fetchMock = vi.spyOn(globalThis, "fetch");

    const response = await POST(request());

    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("25");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
