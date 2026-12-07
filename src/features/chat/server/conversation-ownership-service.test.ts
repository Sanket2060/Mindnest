import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ConversationRecord, MessageRecord } from "@/db/schema";
import { ConversationRepository } from "./conversation-repository";
import {
  ConversationNotFoundError,
  ConversationOwnershipService,
} from "./conversation-ownership-service";

vi.mock("./conversation-repository", () => ({
  ConversationRepository: {
    createForUser: vi.fn(),
    listForUser: vi.fn(),
    findByIdForUser: vi.fn(),
    getMessages: vi.fn(),
    addMessageForUser: vi.fn(),
    markCriticalForUser: vi.fn(),
    deleteForUser: vi.fn(),
  },
}));

const conversation: ConversationRecord = {
  id: "11111111-1111-1111-1111-111111111111",
  userId: "registered-user",
  title: "A difficult afternoon",
  status: "active",
  createdAt: new Date("2026-12-07T10:00:00Z"),
  updatedAt: new Date("2026-12-07T10:00:00Z"),
};

const message: MessageRecord = {
  id: "22222222-2222-2222-2222-222222222222",
  conversationId: conversation.id,
  role: "user",
  content: "I want to talk about my day.",
  createdAt: new Date("2026-12-07T10:01:00Z"),
  updatedAt: new Date("2026-12-07T10:01:00Z"),
};

describe("ConversationOwnershipService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("creates and lists conversations only for the supplied session user", async () => {
    vi.mocked(ConversationRepository.createForUser).mockResolvedValue(
      conversation,
    );
    vi.mocked(ConversationRepository.listForUser).mockResolvedValue([
      conversation,
    ]);

    await expect(
      ConversationOwnershipService.create(
        "registered-user",
        "A difficult afternoon",
      ),
    ).resolves.toEqual(conversation);
    await expect(
      ConversationOwnershipService.list("registered-user"),
    ).resolves.toEqual([conversation]);
    expect(ConversationRepository.createForUser).toHaveBeenCalledWith(
      "registered-user",
      "A difficult afternoon",
    );
    expect(ConversationRepository.listForUser).toHaveBeenCalledWith(
      "registered-user",
    );
  });

  it("loads messages only after the conversation ownership check succeeds", async () => {
    vi.mocked(ConversationRepository.findByIdForUser).mockResolvedValue(
      conversation,
    );
    vi.mocked(ConversationRepository.getMessages).mockResolvedValue([message]);

    await expect(
      ConversationOwnershipService.get("registered-user", conversation.id),
    ).resolves.toEqual({ ...conversation, messages: [message] });
    expect(ConversationRepository.findByIdForUser).toHaveBeenCalledWith(
      conversation.id,
      "registered-user",
    );
  });

  it("does not query messages when ownership does not match", async () => {
    vi.mocked(ConversationRepository.findByIdForUser).mockResolvedValue(null);

    await expect(
      ConversationOwnershipService.get("different-user", conversation.id),
    ).rejects.toBeInstanceOf(ConversationNotFoundError);
    expect(ConversationRepository.getMessages).not.toHaveBeenCalled();
  });

  it("rejects cross-user message writes", async () => {
    vi.mocked(ConversationRepository.addMessageForUser).mockResolvedValue(null);

    await expect(
      ConversationOwnershipService.addMessage(
        "different-user",
        conversation.id,
        { role: "user", content: "Private message" },
      ),
    ).rejects.toBeInstanceOf(ConversationNotFoundError);
  });

  it.each([
    ["critical update", "markCriticalForUser", "markCritical"],
    ["deletion", "deleteForUser", "delete"],
  ] as const)(
    "rejects cross-user %s",
    async (_label, repositoryMethod, serviceMethod) => {
      vi.mocked(ConversationRepository[repositoryMethod]).mockResolvedValue(
        false,
      );

      await expect(
        ConversationOwnershipService[serviceMethod](
          "different-user",
          conversation.id,
        ),
      ).rejects.toBeInstanceOf(ConversationNotFoundError);
    },
  );
});
