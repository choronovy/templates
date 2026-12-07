import 'dotenv/config';
import { runRetentionCleanup } from '../lib/services/cleanup.js';
import { getPrisma } from '../lib/prisma.js';

async function main() {
  try {
    const result = await runRetentionCleanup();
    console.log('[cleanup] Completed:', JSON.stringify(result));
    process.exitCode = 0;
  } catch (err) {
    console.error('[cleanup] Error:', err?.message || err);
    process.exitCode = 1;
  } finally {
    try {
      await getPrisma().$disconnect();
    } catch (_) {}
  }
}

main();
