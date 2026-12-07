import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';

let cachedFileEnv = null;
let cachedEnvMtimeMs = 0;

/**
 * Reads `.env` from the current working directory when runtime hosts (e.g. LiteSpeed lsnode)
 * start Next.js route handlers without pre-populating updated `.env` values into `process.env`.
 */
export function ensureEnvLoaded() {
  if (process.env.NODE_ENV === 'test') return;

  try {
    const envPath = path.resolve(process.cwd(), '.env');
    if (!fs.existsSync(envPath)) return;

    const stat = fs.statSync(envPath);
    if (!cachedFileEnv || stat.mtimeMs !== cachedEnvMtimeMs) {
      cachedFileEnv = dotenv.parse(fs.readFileSync(envPath, 'utf8'));
      cachedEnvMtimeMs = stat.mtimeMs;
    }

    for (const [key, value] of Object.entries(cachedFileEnv)) {
      if (value && !(process.env[key] || '').trim()) {
        process.env[key] = value;
      }
    }
  } catch (_) {
    // Best-effort fallback; ignore filesystem errors in edge/sandboxed runtimes.
  }
}
