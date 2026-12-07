import { requireApiUser } from '@/lib/auth';
import { getPrisma } from '@/lib/prisma';
import { ensureEnvLoaded } from '@/lib/env';
import { getZernioConfig } from '@/lib/zernio/client';

export const dynamic = 'force-dynamic';

export async function GET() {
  ensureEnvLoaded();
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  try {
    const prisma = getPrisma();
    const now = new Date();

    // Proactively mark accounts whose stored tokenExpiresAt has passed
    await prisma.instagramAccount.updateMany({
      where: {
        userId: user.id,
        connectionStatus: 'CONNECTED',
        tokenExpiresAt: { lte: now }
      },
      data: {
        connectionStatus: 'EXPIRED',
        lastError: 'Access token telah kedaluwarsa. Silakan perbarui token atau hubungkan ulang via Meta OAuth.'
      }
    });

    const accounts = await prisma.instagramAccount.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        provider: true,
        instagramUserId: true,
        externalAccountId: true,
        externalProfileId: true,
        username: true,
        accountType: true,
        tokenType: true,
        scopes: true,
        tokenExpiresAt: true,
        connectionStatus: true,
        lastError: true,
        lastSyncedAt: true,
        createdAt: true,
        updatedAt: true,
        botSetting: true,
        _count: {
          select: {
            rules: true,
            conversations: true
          }
        }
      }
    });

    const zernio = getZernioConfig();

    return Response.json(
      {
        accounts,
        oauthConfigured: Boolean(
          process.env.META_APP_ID && process.env.META_APP_SECRET && process.env.META_REDIRECT_URI
        ),
        zernioConfigured: zernio.isConfigured
      },
      {
        headers: {
          'Cache-Control': 'no-store, max-age=0'
        }
      }
    );
  } catch (err) {
    return Response.json({ error: err?.message || 'Gagal memuat daftar akun.' }, { status: 500 });
  }
}
