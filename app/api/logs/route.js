import { requireApiUser } from '@/lib/auth';
import { getPrisma } from '@/lib/prisma';

export async function GET(request) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  const prisma = getPrisma();
  const { searchParams } = new URL(request.url);
  const accountId = searchParams.get('accountId') || '';
  const type = searchParams.get('type') || 'all';
  const page = Math.max(1, Number(searchParams.get('page') || 1));
  const pageSize = Math.min(50, Math.max(10, Number(searchParams.get('pageSize') || 25)));

  const ownedAccounts = await prisma.instagramAccount.findMany({
    where: { userId: user.id },
    select: { id: true, username: true }
  });
  const ownedIds = ownedAccounts.map((a) => a.id);

  if (ownedIds.length === 0) {
    return Response.json({ logs: [], webhookEvents: [], total: 0, page, pageSize });
  }

  const scopedIds = accountId && ownedIds.includes(accountId) ? [accountId] : ownedIds;

  const logWhere = {
    instagramAccountId: { in: scopedIds }
  };
  if (type !== 'all') {
    logWhere.activityType = { startsWith: type };
  }

  const [logs, total, webhookEvents] = await Promise.all([
    prisma.botActivityLog.findMany({
      where: logWhere,
      include: {
        instagramAccount: { select: { id: true, username: true } }
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize
    }),
    prisma.botActivityLog.count({ where: logWhere }),
    prisma.webhookEvent.findMany({
      where: { instagramAccountId: { in: scopedIds } },
      orderBy: { createdAt: 'desc' },
      take: 20,
      select: {
        id: true,
        eventKey: true,
        eventType: true,
        processingStatus: true,
        errorMessage: true,
        payloadSummary: true,
        processedAt: true,
        createdAt: true
      }
    })
  ]);

  return Response.json({ logs, webhookEvents, total, page, pageSize });
}
