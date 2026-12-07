import { getPrisma } from '../prisma.js';
import { recordActivityLog } from './activityLog.js';

/**
 * Cleans up expired temporary records while preserving permanent rules,
 * bot settings, connected accounts, quick replies, and active conversations.
 *
 * When `instagramAccountId` is provided (e.g. triggered from user dashboard),
 * cleanup is scoped strictly to that account.
 */
export async function runRetentionCleanup({ now = new Date(), instagramAccountId = null } = {}) {
  const prisma = getPrisma();

  // 1. Delete expired messages first (respects FK constraints before conversation deletion)
  const messageWhere = instagramAccountId
    ? { deleteAfter: { lte: now }, conversation: { instagramAccountId } }
    : { deleteAfter: { lte: now } };

  const deletedMessages = await prisma.message.deleteMany({
    where: messageWhere
  });

  // 2. Delete expired conversations that have no remaining unexpired messages
  const convWhere = instagramAccountId
    ? { instagramAccountId, expiresAt: { lte: now }, messages: { none: {} } }
    : { expiresAt: { lte: now }, messages: { none: {} } };

  const expiredConvCandidates = await prisma.conversation.findMany({
    where: convWhere,
    select: { id: true }
  });

  let deletedConversationsCount = 0;
  if (expiredConvCandidates.length > 0) {
    const res = await prisma.conversation.deleteMany({
      where: {
        id: { in: expiredConvCandidates.map((c) => c.id) }
      }
    });
    deletedConversationsCount = res.count;
  }

  // 3. Delete expired webhook event records
  const webhookWhere = instagramAccountId
    ? { instagramAccountId, expiresAt: { lte: now } }
    : { expiresAt: { lte: now } };

  const deletedWebhookEvents = await prisma.webhookEvent.deleteMany({
    where: webhookWhere
  });

  // 4. Delete expired activity logs
  const logWhere = instagramAccountId
    ? { instagramAccountId, expiresAt: { lte: now } }
    : { expiresAt: { lte: now } };

  const deletedActivityLogs = await prisma.botActivityLog.deleteMany({
    where: logWhere
  });

  // 5. Delete expired/revoked user sessions only during global cleanup
  let deletedSessionsCount = 0;
  if (!instagramAccountId) {
    const sessionCutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const deletedSessions = await prisma.userSession.deleteMany({
      where: {
        OR: [{ expiresAt: { lte: now } }, { revokedAt: { lte: sessionCutoff } }]
      }
    });
    deletedSessionsCount = deletedSessions.count;
  }

  const summary = {
    executedAt: now.toISOString(),
    deletedMessages: deletedMessages.count,
    deletedConversations: deletedConversationsCount,
    deletedWebhookEvents: deletedWebhookEvents.count,
    deletedActivityLogs: deletedActivityLogs.count,
    deletedSessions: deletedSessionsCount
  };

  await recordActivityLog({
    instagramAccountId,
    activityType: 'RETENTION_CLEANUP',
    description: `Pembersihan otomatis selesai: ${summary.deletedMessages} pesan, ${summary.deletedConversations} percakapan, ${summary.deletedWebhookEvents} webhook event, ${summary.deletedActivityLogs} log.`,
    metadata: summary
  });

  return summary;
}
