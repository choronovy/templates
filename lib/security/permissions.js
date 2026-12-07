import { getPrisma } from '../prisma.js';

/**
 * Verifies that an InstagramAccount belongs to the authenticated user.
 * Enforces strict account-level data isolation.
 */
export async function getOwnedAccount(userId, instagramAccountId) {
  if (!userId || !instagramAccountId) return null;
  const prisma = getPrisma();
  return prisma.instagramAccount.findFirst({
    where: {
      id: instagramAccountId,
      userId
    }
  });
}

export async function getOwnedRule(userId, ruleId) {
  if (!userId || !ruleId) return null;
  const prisma = getPrisma();
  return prisma.autoReplyRule.findFirst({
    where: {
      id: ruleId,
      instagramAccount: { userId }
    },
    include: {
      conditions: true,
      instagramAccount: true
    }
  });
}

export async function getOwnedConversation(userId, conversationId) {
  if (!userId || !conversationId) return null;
  const prisma = getPrisma();
  return prisma.conversation.findFirst({
    where: {
      id: conversationId,
      instagramAccount: { userId }
    },
    include: {
      instagramAccount: true
    }
  });
}

export async function getOwnedQuickReply(userId, quickReplyId) {
  if (!userId || !quickReplyId) return null;
  const prisma = getPrisma();
  return prisma.quickReply.findFirst({
    where: {
      id: quickReplyId,
      instagramAccount: { userId }
    }
  });
}
