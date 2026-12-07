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
const originalVoice = process.env.GROQ_TTS_VOICE;

function request(text: unknown = "What made you smile today?") {
  return new Request("http://localhost/api/speech/question", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
}

describe("POST /api/speech/question", () => {
  beforeEach(() => {
    process.env.GROQ_API_KEY = "server-secret";
    delete process.env.GROQ_TTS_VOICE;
    vi.mocked(requireAuthSession).mockResolvedValue({
      user: { id: "anonymous-user", isAnonymous: true },
    } as Awaited<ReturnType<typeof requireAuthSession>>);
    vi.mocked(consumeJournalRateLimit).mockReturnValue({ allowed: true });
  });

  afterEach(() => {
    if (originalApiKey === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = originalApiKey;
    if (originalVoice === undefined) delete process.env.GROQ_TTS_VOICE;
    else process.env.GROQ_TTS_VOICE = originalVoice;
    vi.restoreAllMocks();
  });

  it("returns Groq Orpheus audio without exposing the API key", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(new Uint8Array([1, 2, 3]), {
        headers: { "Content-Type": "audio/wav" },
      }),
    );

    const response = await POST(request());

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("audio/wav");
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.groq.com/openai/v1/audio/speech");
    expect(options?.headers).toEqual({
      Authorization: "Bearer server-secret",
      "Content-Type": "application/json",
    });
    expect(JSON.parse(options?.body as string)).toEqual({
      model: "canopylabs/orpheus-v1-english",
      voice: "autumn",
      input: "What made you smile today?",
      response_format: "wav",
    });
  });

  it("supports a configured voice and rejects invalid input", async () => {
    process.env.GROQ_TTS_VOICE = "hannah";
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(new Uint8Array([1])));

    await POST(request("A short question?"));
    expect(JSON.parse(fetchMock.mock.calls[0][1]?.body as string).voice).toBe(
      "hannah",
    );

    const invalidResponse = await POST(request("x".repeat(501)));
    expect(invalidResponse.status).toBe(400);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("handles missing configuration and upstream failures safely", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    delete process.env.GROQ_API_KEY;
    const configurationResponse = await POST(request());
    expect(configurationResponse.status).toBe(503);
    await expect(configurationResponse.json()).resolves.toEqual({
      error: "The natural question voice is unavailable right now.",
    });

    process.env.GROQ_API_KEY = "server-secret";
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json({ error: "provider details" }, { status: 500 }),
    );
    const response = await POST(request());
    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({
      error: "The natural question voice is unavailable right now.",
    });
  });

  it("does not expose provider activation details", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json(
        {
          error: {
            code: "model_terms_required",
            message: "accept terms at a private console URL",
          },
        },
        { status: 400 },
      ),
    );

    const response = await POST(request());

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({
      error: "The natural question voice is unavailable right now.",
    });
  });

  it("requires a validated journal session", async () => {
    vi.mocked(requireAuthSession).mockRejectedValue(new SessionRequiredError());
    const fetchMock = vi.spyOn(globalThis, "fetch");

    const response = await POST(request());

    expect(response.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rate limits question audio generation", async () => {
    vi.mocked(consumeJournalRateLimit).mockReturnValue({
      allowed: false,
      retryAfterSeconds: 15,
    });
    const fetchMock = vi.spyOn(globalThis, "fetch");

    const response = await POST(request());

    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("15");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
