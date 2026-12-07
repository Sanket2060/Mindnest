import { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  ensureAppSession: vi.fn(),
  create: vi.fn(),
}));

vi.mock("@/features/auth/client/ensure-app-session", () => ({
  ensureAppSession: mocks.ensureAppSession,
}));

vi.mock("@/services/conversation", () => ({
  ConversationService: {
    create: mocks.create,
  },
}));

import { createConversation } from "./mutations";

describe("createConversation", () => {
  const mutationContext = {
    client: new QueryClient(),
    meta: undefined,
    mutationKey: ["conversations", "create"],
  };

  beforeEach(() => {
    mocks.ensureAppSession.mockReset();
    mocks.create.mockReset();
  });

  it("waits for session initialization before creating a conversation", async () => {
    let finishSessionInitialization:
      | ((identity: {
          userId: string;
          kind: "anonymous";
          created: true;
        }) => void)
      | undefined;
    mocks.ensureAppSession.mockReturnValue(
      new Promise((resolve) => {
        finishSessionInitialization = resolve;
      }),
    );
    mocks.create.mockResolvedValue({ id: "conversation-id" });
    const mutation = createConversation();

    const request = mutation.mutationFn?.(
      "A thoughtful title",
      mutationContext,
    );
    expect(request).toBeDefined();
    expect(mocks.create).not.toHaveBeenCalled();

    finishSessionInitialization?.({
      userId: "anonymous-user-id",
      kind: "anonymous",
      created: true,
    });
    await expect(request).resolves.toEqual({ id: "conversation-id" });
    expect(mocks.create).toHaveBeenCalledWith("A thoughtful title");
    expect(mocks.ensureAppSession.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.create.mock.invocationCallOrder[0],
    );
  });

  it("does not call the conversation endpoint when session initialization fails", async () => {
    const error = new Error("Anonymous session unavailable");
    mocks.ensureAppSession.mockRejectedValue(error);
    const mutation = createConversation();

    await expect(
      mutation.mutationFn?.("Unsaved title", mutationContext),
    ).rejects.toBe(error);
    expect(mocks.create).not.toHaveBeenCalled();
  });
});
