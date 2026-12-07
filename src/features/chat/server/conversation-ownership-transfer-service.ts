import { ConversationRepository } from "./conversation-repository";

export async function transferAnonymousConversations(
  anonymousUserId: string,
  registeredUserId: string,
) {
  if (anonymousUserId === registeredUserId) {
    return { transferredCount: 0 };
  }

  const transferred = await ConversationRepository.transferForUser(
    anonymousUserId,
    registeredUserId,
  );

  return { transferredCount: transferred.length };
}
