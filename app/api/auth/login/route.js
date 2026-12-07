import { getPrisma } from '@/lib/prisma';
import { createUserSession, verifyPassword } from '@/lib/auth';
import { formatZodError, loginSchema } from '@/lib/security/validation';
import { checkRateLimit, getClientIp } from '@/lib/security/rateLimit';

export async function POST(request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`login:${ip}`, { limit: 15, windowMs: 15 * 60_000 });
    if (!rl.allowed) {
      return Response.json(
        { error: 'Terlalu banyak percobaan login. Silakan tunggu sebentar.' },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    const prisma = getPrisma();
    const { email, password, remember } = parsed.data;

    const user = await prisma.user.findUnique({ where: { email } });
    const valid = user ? await verifyPassword(password, user.passwordHash) : false;

    if (!valid || !user) {
      return Response.json({ error: 'Email atau kata sandi salah.' }, { status: 401 });
    }

    await createUserSession(user.id, {
      remember,
      userAgent: request.headers.get('user-agent') || ''
    });

    return Response.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) {
    console.error('[auth/login] Error:', err?.message || err);
    return Response.json(
      { error: 'Gagal memproses login. Pastikan database MySQL & SESSION_SECRET sudah dikonfigurasi.' },
      { status: 500 }
    );
  }
}
