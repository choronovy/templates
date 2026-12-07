import { requireApiUser } from '@/lib/auth';
import { getPrisma } from '@/lib/prisma';
import { getOwnedAccount } from '@/lib/security/permissions';
import { formatZodError, quickReplySchema } from '@/lib/security/validation';

export async function GET(request) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  const prisma = getPrisma();
  const { searchParams } = new URL(request.url);
  const accountId = searchParams.get('accountId') || '';

  const where = {
    instagramAccount: { userId: user.id }
  };
  if (accountId) where.instagramAccountId = accountId;

  const quickReplies = await prisma.quickReply.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      instagramAccount: { select: { id: true, username: true } }
    }
  });

  return Response.json({ quickReplies });
}

export async function POST(request) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  const body = await request.json().catch(() => null);
  const parsed = quickReplySchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: formatZodError(parsed.error) }, { status: 400 });
  }

  const account = await getOwnedAccount(user.id, parsed.data.instagramAccountId);
  if (!account) {
    return Response.json({ error: 'Akun Instagram tidak ditemukan.' }, { status: 403 });
  }

  const prisma = getPrisma();
  const quickReply = await prisma.quickReply.create({
    data: {
      instagramAccountId: account.id,
      title: parsed.data.title,
      message: parsed.data.message
    }
  });

  return Response.json({ quickReply }, { status: 201 });
}
