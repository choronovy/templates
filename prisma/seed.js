import 'dotenv/config';
import { getPrisma } from '../lib/prisma.js';
import { hashPassword } from '../lib/security/sessionCrypto.js';

async function upsertAccount({ name, email, password, role }) {
  const prisma = getPrisma();
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !password || password.length < 8) {
    throw new Error(`Invalid seed credentials for role ${role}: email and password (min 8 chars) are required.`);
  }

  const passwordHash = await hashPassword(password);
  return prisma.user.upsert({
    where: { email: cleanEmail },
    update: {
      name,
      role,
      passwordHash
    },
    create: {
      name,
      email: cleanEmail,
      passwordHash,
      role
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true
    }
  });
}

async function main() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL;
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const userEmail = process.env.SEED_USER_EMAIL;
  const userPassword = process.env.SEED_USER_PASSWORD;

  if (!adminEmail || !adminPassword || !userEmail || !userPassword) {
    throw new Error(
      'Set SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD, SEED_USER_EMAIL, and SEED_USER_PASSWORD environment variables before running seed.'
    );
  }

  const admin = await upsertAccount({
    name: process.env.SEED_ADMIN_NAME || 'Administrator',
    email: adminEmail,
    password: adminPassword,
    role: 'ADMIN'
  });

  const standardUser = await upsertAccount({
    name: process.env.SEED_USER_NAME || 'Pengguna Bot',
    email: userEmail,
    password: userPassword,
    role: 'USER'
  });

  console.log('Seeded accounts:', JSON.stringify({ admin, user: standardUser }, null, 2));
}

main()
  .catch((err) => {
    console.error('[seed] Error:', err?.message || err);
    process.exitCode = 1;
  })
  .finally(async () => {
    try {
      await getPrisma().$disconnect();
    } catch (_) {}
  });
