import { z } from 'zod';
import { getPrisma } from '@/lib/prisma';
import { hashPassword, requireApiUser, verifyPassword } from '@/lib/auth';
import { formatZodError } from '@/lib/security/validation';

const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter').max(120, 'Nama maksimal 120 karakter'),
  currentPassword: z.string().optional().default(''),
  newPassword: z.string().optional().default('')
});

export async function GET() {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  try {
    const prisma = getPrisma();
    const profile = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            instagramAccounts: true,
            sessions: true
          }
        }
      }
    });

    if (!profile) {
      return Response.json({ error: 'Pengguna tidak ditemukan.' }, { status: 404 });
    }

    return Response.json({ user: profile });
  } catch (err) {
    return Response.json({ error: err?.message || 'Gagal memuat profil.' }, { status: 500 });
  }
}

export async function PUT(request) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json().catch(() => null);
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    const { name, currentPassword, newPassword } = parsed.data;
    const prisma = getPrisma();
    const existing = await prisma.user.findUnique({
      where: { id: user.id },
      select: { id: true, passwordHash: true }
    });

    if (!existing) {
      return Response.json({ error: 'Pengguna tidak ditemukan.' }, { status: 404 });
    }

    const updateData = { name };
    if (newPassword) {
      if (newPassword.length < 8 || newPassword.length > 128) {
        return Response.json({ error: 'Kata sandi baru minimal 8 karakter.' }, { status: 400 });
      }
      if (!currentPassword) {
        return Response.json({ error: 'Masukkan kata sandi saat ini terlebih dahulu.' }, { status: 400 });
      }
      const valid = await verifyPassword(currentPassword, existing.passwordHash);
      if (!valid) {
        return Response.json({ error: 'Kata sandi saat ini tidak cocok.' }, { status: 400 });
      }
      updateData.passwordHash = await hashPassword(newPassword);
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            instagramAccounts: true,
            sessions: true
          }
        }
      }
    });

    return Response.json({ user: updated });
  } catch (err) {
    return Response.json({ error: err?.message || 'Gagal memperbarui profil.' }, { status: 500 });
  }
}
