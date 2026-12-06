import { beforeEach, describe, expect, it, vi } from "vitest";
import { QueryClient } from "@tanstack/react-query";

const mocks = vi.hoisted(() => ({
  ensureJournalSession: vi.fn(),
  startOrResume: vi.fn(),
}));

vi.mock("@/features/auth/client/ensure-journal-session", () => ({
  ensureJournalSession: mocks.ensureJournalSession,
}));

vi.mock("@/services/journal", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/services/journal")>();
  return {
    ...original,
    JournalService: {
      ...original.JournalService,
      startOrResume: mocks.startOrResume,
    },
  };
});

import { startOrResumeJournalMutation } from "./mutations";

describe("startOrResumeJournalMutation", () => {
  const mutationContext = {
    client: new QueryClient(),
    meta: undefined,
    mutationKey: ["journals", "start-or-resume"],
  };

  beforeEach(() => {
    mocks.ensureJournalSession.mockReset();
    mocks.startOrResume.mockReset();
  });

  it("waits for session initialization before starting the journal", async () => {
    let finishSessionInitialization:
      | ((identity: {
          userId: string;
          kind: "anonymous";
          created: true;
        }) => void)
      | undefined;
    mocks.ensureJournalSession.mockReturnValue(
      new Promise((resolve) => {
        finishSessionInitialization = resolve;
      }),
    );
    mocks.startOrResume.mockResolvedValue({ journal: { id: "journal-id" } });
    const mutation = startOrResumeJournalMutation();

    const request = mutation.mutationFn?.(undefined, mutationContext);
    expect(request).toBeDefined();
    expect(mocks.startOrResume).not.toHaveBeenCalled();

    finishSessionInitialization?.({
      userId: "anonymous-user-id",
      kind: "anonymous",
      created: true,
    });
    await expect(request).resolves.toEqual({ journal: { id: "journal-id" } });
    expect(mocks.startOrResume).toHaveBeenCalledOnce();
    expect(mocks.ensureJournalSession.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.startOrResume.mock.invocationCallOrder[0],
    );
  });

  it("does not call the journal endpoint when session initialization fails", async () => {
    mocks.ensureJournalSession.mockRejectedValue(
      new Error("Anonymous session unavailable"),
    );
    const mutation = startOrResumeJournalMutation();

    await expect(
      mutation.mutationFn?.(undefined, mutationContext),
    ).rejects.toMatchObject({
      name: "JournalApiError",
      code: "UNAUTHORIZED",
      message: "Failed to initialize a journal session.",
    });
    expect(mocks.startOrResume).not.toHaveBeenCalled();
  });
});
