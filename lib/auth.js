import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getPrisma } from './prisma.js';
import {
  hashPassword,
  verifyPassword,
  signTokenValue,
  verifySignedTokenFormat,
  hashSessionToken
} from './security/sessionCrypto.js';

export { hashPassword, verifyPassword, verifySignedTokenFormat };

export const SESSION_COOKIE_NAME = 'chronovyr_session';
const DEFAULT_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
const REMEMBER_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

export async function createUserSession(userId, { remember = true, userAgent = '' } = {}) {
  const prisma = getPrisma();
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const tokenHash = hashSessionToken(rawToken);
  const ttlSeconds = remember ? REMEMBER_TTL_SECONDS : DEFAULT_TTL_SECONDS;
  const expiresAt = new Date(Date.now() + ttlSeconds * 1000);

  await prisma.userSession.create({
    data: {
      userId,
      tokenHash,
      userAgent: userAgent ? String(userAgent).slice(0, 250) : null,
      expiresAt
    }
  });

  const signedCookieValue = signTokenValue(rawToken);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, signedCookieValue, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: ttlSeconds
  });

  return { expiresAt };
}

export async function revokeCurrentSession() {
  const cookieStore = await cookies();
  const cookieVal = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const rawToken = verifySignedTokenFormat(cookieVal);

  if (rawToken) {
    try {
      const prisma = getPrisma();
      await prisma.userSession.updateMany({
        where: { tokenHash: hashSessionToken(rawToken), revokedAt: null },
        data: { revokedAt: new Date() }
      });
    } catch (_) {
      // Still clear browser cookie even if DB cleanup fails
    }
  }

  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getCurrentUser() {
  try {
    const cookieStore = await cookies();
    const cookieVal = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    const rawToken = verifySignedTokenFormat(cookieVal);
    if (!rawToken) return null;

    const prisma = getPrisma();
    const session = await prisma.userSession.findUnique({
      where: { tokenHash: hashSessionToken(rawToken) },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            createdAt: true
          }
        }
      }
    });

    if (!session || session.revokedAt || session.expiresAt <= new Date()) {
      return null;
    }

    return session.user;
  } catch (_) {
    return null;
  }
}

export async function requirePageUser() {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }
  return user;
}

export async function requireApiUser() {
  const user = await getCurrentUser();
  if (!user) {
    return {
      user: null,
      errorResponse: Response.json({ error: 'Unauthorized. Silakan login terlebih dahulu.' }, { status: 401 })
    };
  }
  return { user, errorResponse: null };
}
