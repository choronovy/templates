import { getPrisma } from '@/lib/prisma';
import { createUserSession, hashPassword } from '@/lib/auth';
import { formatZodError, registerSchema } from '@/lib/security/validation';
import { checkRateLimit, getClientIp } from '@/lib/security/rateLimit';

export async function POST(request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`register:${ip}`, { limit: 10, windowMs: 15 * 60_000 });
    if (!rl.allowed) {
      return Response.json(
        { error: 'Terlalu banyak percobaan registrasi. Coba lagi beberapa menit lagi.' },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    const prisma = getPrisma();
    const { name, email, password } = parsed.data;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return Response.json({ error: 'Email sudah terdaftar. Silakan login.' }, { status: 409 });
    }

    const userCount = await prisma.user.count();
    const passwordHash = await hashPassword(password);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: userCount === 0 ? 'ADMIN' : 'USER'
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true
      }
    });

    await createUserSession(user.id, {
      remember: true,
      userAgent: request.headers.get('user-agent') || ''
    });

    return Response.json({ user }, { status: 201 });
  } catch (err) {
    console.error('[auth/register] Error:', err?.message || err);
    return Response.json(
      { error: 'Gagal memproses registrasi. Pastikan koneksi database MySQL aktif.' },
      { status: 500 }
    );
  }
}
