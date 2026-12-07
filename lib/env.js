import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';

let cachedFileEnv = null;
let cachedEnvPath = '';
let cachedEnvMtimeMs = 0;

function getCandidateEnvPaths() {
  const dirs = [
    globalThis.__CHRONOVYR_APP_DIR,
    process.cwd(),
    process.env.PWD,
    path.resolve(process.cwd(), '..'),
    path.resolve(process.cwd(), '..', 'repositories', 'templates')
  ].filter(Boolean);

  const uniqueDirs = [...new Set(dirs.map((d) => path.resolve(String(d))))];
  // Prefer directories that actually contain package.json (the app root).
  uniqueDirs.sort((a, b) => {
    const aHasPkg = fs.existsSync(path.join(a, 'package.json')) ? 1 : 0;
    const bHasPkg = fs.existsSync(path.join(b, 'package.json')) ? 1 : 0;
    return bHasPkg - aHasPkg;
  });

  return uniqueDirs.map((d) => path.join(d, '.env'));
}

/**
 * Reads `.env` from the app root when runtime hosts (e.g. LiteSpeed lsnode)
 * start Next.js route handlers with a different cwd or without reloading updated `.env`.
 */
export function ensureEnvLoaded() {
  if (process.env.NODE_ENV === 'test') {
    return { envFound: false, hasKey: Boolean((process.env.ZERNIO_API_KEY || '').trim()) };
  }

  try {
    const envPath = getCandidateEnvPaths().find((candidate) => fs.existsSync(candidate));
    if (!envPath) {
      return { envFound: false, hasKey: Boolean((process.env.ZERNIO_API_KEY || '').trim()) };
    }

    const stat = fs.statSync(envPath);
    if (!cachedFileEnv || cachedEnvPath !== envPath || stat.mtimeMs !== cachedEnvMtimeMs) {
      const raw = fs.readFileSync(envPath, 'utf8').replace(/^\uFEFF/, '');
      cachedFileEnv = dotenv.parse(raw);
      cachedEnvPath = envPath;
      cachedEnvMtimeMs = stat.mtimeMs;
    }

    for (const [key, value] of Object.entries(cachedFileEnv)) {
      if (typeof value === 'string' && value.trim() && !(process.env[key] || '').trim()) {
        process.env[key] = value.trim();
      }
    }

    return {
      envFound: true,
      hasKey: Boolean((process.env.ZERNIO_API_KEY || '').trim()),
      hasRedirect: Boolean((process.env.ZERNIO_REDIRECT_URI || '').trim()),
      parsedHasKey: Boolean((cachedFileEnv.ZERNIO_API_KEY || '').trim()),
      appDirSet: Boolean(globalThis.__CHRONOVYR_APP_DIR)
    };
  } catch (_) {
    return { envFound: false, hasKey: Boolean((process.env.ZERNIO_API_KEY || '').trim()) };
  }
}
