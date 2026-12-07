'use strict';

const fs = require('node:fs');
const path = require('node:path');
const dotenv = require('dotenv');

const rootDir = path.resolve(__dirname, '..');
const envPath = path.join(rootDir, '.env');

console.log('=== cPanel Diagnose ===');
console.log('cwd:', process.cwd());
console.log('rootDir:', rootDir);
console.log('envExists:', fs.existsSync(envPath));

if (fs.existsSync(envPath)) {
  const raw = fs.readFileSync(envPath, 'utf8').replace(/^\uFEFF/, '');
  const parsed = dotenv.parse(raw);
  console.log('envKeys:', Object.keys(parsed).join(', '));
  console.log('hasZernioKey:', Boolean((parsed.ZERNIO_API_KEY || '').trim()));
  console.log('hasZernioRedirect:', Boolean((parsed.ZERNIO_REDIRECT_URI || '').trim()));
  console.log('hasZernioWebhookSecret:', Boolean((parsed.ZERNIO_WEBHOOK_SECRET || '').trim()));
}

const chunksDir = path.join(rootDir, '.next', 'server', 'chunks');
if (fs.existsSync(chunksDir)) {
  const files = fs.readdirSync(chunksDir).filter((f) => f.endsWith('.js'));
  const hasDiagChunk = files.some((f) =>
    fs.readFileSync(path.join(chunksDir, f), 'utf8').includes('X-Zernio-Diag')
  );
  console.log('nextBuildHasDiagHeader:', hasDiagChunk);
} else {
  console.log('nextBuildHasDiagHeader: false (.next/server/chunks missing)');
}

const foundWorkers = [];
const killed = [];
if (fs.existsSync('/proc')) {
  for (const entry of fs.readdirSync('/proc')) {
    if (!/^\d+$/.test(entry)) continue;
    const pid = Number.parseInt(entry, 10);
    if (pid === process.pid || pid === process.ppid) continue;
    try {
      const cmd = fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8').replace(/\0/g, ' ').trim();
      if (!cmd) continue;
      if (/\b(node|lsnode)\b|server\.cjs|start\.cjs/i.test(cmd)) {
        foundWorkers.push({ pid, cmd: cmd.slice(0, 120) });
      }
      if (
        (cmd.includes('server.cjs') || cmd.includes('start.cjs') || /\blsnode\b/i.test(cmd)) &&
        !cmd.includes('diagnose') &&
        !cmd.includes('npm')
      ) {
        process.kill(pid, 'SIGKILL');
        killed.push(pid);
      }
    } catch (_) {
      // Ignore processes we cannot inspect or signal.
    }
  }
}

console.log('foundWorkers:', JSON.stringify(foundWorkers));
console.log('killedWorkers:', JSON.stringify(killed));
