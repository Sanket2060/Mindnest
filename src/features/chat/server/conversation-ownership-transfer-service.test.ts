import { beforeEach, describe, expect, it, vi } from "vitest";

import { ConversationRepository } from "./conversation-repository";
import { transferAnonymousConversations } from "./conversation-ownership-transfer-service";

vi.mock("./conversation-repository", () => ({
  ConversationRepository: { transferForUser: vi.fn() },
}));

describe("transferAnonymousConversations", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("moves every guest conversation to the linked account", async () => {
    vi.mocked(ConversationRepository.transferForUser).mockResolvedValue([
      { id: "conversation-1" },
      { id: "conversation-2" },
    ]);

    await expect(
      transferAnonymousConversations("anonymous-user", "registered-user"),
    ).resolves.toEqual({ transferredCount: 2 });
    expect(ConversationRepository.transferForUser).toHaveBeenCalledWith(
      "anonymous-user",
      "registered-user",
    );
  });

  it("is a no-op when the source and destination users are identical", async () => {
    await expect(
      transferAnonymousConversations("same-user", "same-user"),
    ).resolves.toEqual({ transferredCount: 0 });
    expect(ConversationRepository.transferForUser).not.toHaveBeenCalled();
  });

  it("is retry-safe after there are no guest conversations left", async () => {
    vi.mocked(ConversationRepository.transferForUser).mockResolvedValue([]);

    await expect(
      transferAnonymousConversations("anonymous-user", "registered-user"),
    ).resolves.toEqual({ transferredCount: 0 });
  });
});
