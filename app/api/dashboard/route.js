import { requireApiUser } from '@/lib/auth';
import { getPrisma } from '@/lib/prisma';

export async function GET(request) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  try {
    const prisma = getPrisma();
    const { searchParams } = new URL(request.url);
    const accountId = searchParams.get('accountId') || '';

    const accounts = await prisma.instagramAccount.findMany({
      where: { userId: user.id },
      select: {
        id: true,
        username: true,
        accountType: true,
        connectionStatus: true,
        tokenExpiresAt: true,
        botSetting: true
      },
      orderBy: { createdAt: 'desc' }
    });

    const ownedAccountIds = accounts.map((a) => a.id);
    const scopedAccountIds =
      accountId && ownedAccountIds.includes(accountId) ? [accountId] : ownedAccountIds;

    if (scopedAccountIds.length === 0) {
      return Response.json({
        accounts: [],
        stats: {
          connectedAccounts: 0,
          activeRules: 0,
          incomingMessages: 0,
          outgoingMessages: 0,
          activeAutomationAccounts: 0
        },
        weekly: [],
        recentConversations: [],
        recentLogs: []
      });
    }

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setHours(0, 0, 0, 0);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

    const [activeRules, incomingMessages, outgoingMessages, recentMessages, recentConversations, recentLogs] =
      await Promise.all([
        prisma.autoReplyRule.count({
          where: { instagramAccountId: { in: scopedAccountIds }, isActive: true }
        }),
        prisma.message.count({
          where: {
            direction: 'INCOMING',
            conversation: { instagramAccountId: { in: scopedAccountIds } }
          }
        }),
        prisma.message.count({
          where: {
            direction: 'OUTGOING',
            deliveryStatus: { in: ['SENT', 'DELIVERED', 'READ'] },
            conversation: { instagramAccountId: { in: scopedAccountIds } }
          }
        }),
        prisma.message.findMany({
          where: {
            createdAt: { gte: sevenDaysAgo },
            conversation: { instagramAccountId: { in: scopedAccountIds } }
          },
          select: {
            direction: true,
            createdAt: true
          }
        }),
        prisma.conversation.findMany({
          where: { instagramAccountId: { in: scopedAccountIds } },
          orderBy: { lastMessageAt: 'desc' },
          take: 5,
          select: {
            id: true,
            participantId: true,
            participantUsername: true,
            lastMessageAt: true,
            lastMessagePreview: true,
            handoverStatus: true,
            unreadCount: true
          }
        }),
        prisma.botActivityLog.findMany({
          where: { instagramAccountId: { in: scopedAccountIds } },
          orderBy: { createdAt: 'desc' },
          take: 8,
          select: {
            id: true,
            activityType: true,
            description: true,
            createdAt: true,
            instagramAccountId: true
          }
        })
      ]);

    // Build 7-day real message aggregation
    const dayLabels = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    const buckets = new Map();
    for (let i = 0; i < 7; i += 1) {
      const d = new Date(sevenDaysAgo);
      d.setDate(sevenDaysAgo.getDate() + i);
      const key = d.toISOString().slice(0, 10);
      buckets.set(key, {
        date: key,
        day: dayLabels[d.getDay()],
        incoming: 0,
        outgoing: 0,
        total: 0
      });
    }

    for (const msg of recentMessages) {
      const key = new Date(msg.createdAt).toISOString().slice(0, 10);
      const bucket = buckets.get(key);
      if (!bucket) continue;
      if (msg.direction === 'INCOMING') bucket.incoming += 1;
      else bucket.outgoing += 1;
      bucket.total += 1;
    }

    const connectedAccounts = accounts.filter((a) => a.connectionStatus === 'CONNECTED').length;
    const activeAutomationAccounts = accounts.filter(
      (a) => a.connectionStatus === 'CONNECTED' && a.botSetting?.isBotEnabled && a.botSetting?.isAutoReplyEnabled
    ).length;

    return Response.json({
      accounts,
      stats: {
        connectedAccounts,
        activeRules,
        incomingMessages,
        outgoingMessages,
        activeAutomationAccounts
      },
      weekly: Array.from(buckets.values()),
      recentConversations,
      recentLogs
    });
  } catch (err) {
    return Response.json({ error: err?.message || 'Gagal memuat data dashboard.' }, { status: 500 });
  }
}
