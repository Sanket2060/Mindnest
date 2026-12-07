import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  RegisteredAccountRequiredError,
  requireRegisteredSession,
  SessionRequiredError,
} from "@/features/auth/server/session";
import { listJournalHistory } from "@/features/journal/server/journal-history-service";
import { GET } from "./route";

vi.mock("@/features/auth/server/session", () => ({
  SessionRequiredError: class SessionRequiredError extends Error {
    readonly status = 401;
    constructor() {
      super("A valid session is required.");
    }
  },
  RegisteredAccountRequiredError: class RegisteredAccountRequiredError extends Error {
    readonly status = 403;
    constructor() {
      super("A registered account is required.");
    }
  },
  requireRegisteredSession: vi.fn(),
}));

vi.mock("@/features/journal/server/journal-history-service", () => ({
  listJournalHistory: vi.fn(),
}));

const request = new Request("http://localhost/api/journals/history");

describe("GET /api/journals/history", () => {
  beforeEach(() => {
    vi.mocked(requireRegisteredSession).mockReset();
    vi.mocked(listJournalHistory).mockReset();
  });

  it("returns only the registered user's history", async () => {
    vi.mocked(requireRegisteredSession).mockResolvedValue({
      user: { id: "registered-user", isAnonymous: false },
    } as Awaited<ReturnType<typeof requireRegisteredSession>>);
    vi.mocked(listJournalHistory).mockResolvedValue([]);

    const response = await GET(request);

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ history: [] });
    expect(listJournalHistory).toHaveBeenCalledWith("registered-user");
  });

  it.each([new SessionRequiredError(), new RegisteredAccountRequiredError()])(
    "rejects visitors without a registered session",
    async (error) => {
      vi.mocked(requireRegisteredSession).mockRejectedValue(error);

      const response = await GET(request);

      expect(response.status).toBe(error.status);
      expect(listJournalHistory).not.toHaveBeenCalled();
    },
  );
});
