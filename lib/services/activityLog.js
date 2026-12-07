import { getPrisma } from '../prisma.js';

const DEFAULT_LOG_RETENTION_DAYS = 14;

/**
 * Records a structured activity log entry without exposing tokens or secrets.
 */
export async function recordActivityLog({
  instagramAccountId = null,
  activityType,
  description,
  metadata = null,
  retentionDays = DEFAULT_LOG_RETENTION_DAYS
}) {
  try {
    const prisma = getPrisma();
    const days = Math.max(1, Number(retentionDays) || DEFAULT_LOG_RETENTION_DAYS);
    const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

    await prisma.botActivityLog.create({
      data: {
        instagramAccountId,
        activityType: String(activityType || 'SYSTEM').slice(0, 64),
        description: String(description || ''),
        metadata: metadata || undefined,
        expiresAt
      }
    });
  } catch (err) {
    console.error('[activityLog] Failed to record activity:', err?.message || err);
  }
}
