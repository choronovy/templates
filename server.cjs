'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { createServer } = require('node:http');
const dotenv = require('dotenv');
const next = require('next');

process.chdir(__dirname);
globalThis.__CHRONOVYR_APP_DIR = __dirname;

const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  const result = dotenv.config({ path: envPath, override: true });
  if (result.error) {
    console.error('[server.cjs] Failed loading .env:', result.error.message);
  }
}

console.error(
  `[server.cjs] pid=${process.pid} cwd=${process.cwd()} dir=${__dirname} envExists=${fs.existsSync(envPath)} hasZernioKey=${Boolean(
    (process.env.ZERNIO_API_KEY || '').trim()
  )} hasZernioRedirect=${Boolean((process.env.ZERNIO_REDIRECT_URI || '').trim())}`
);

const port = Number.parseInt(process.env.PORT || '3000', 10);
const dev = process.env.NODE_ENV === 'development';
const app = next({ dev, dir: __dirname });
const handle = app.getRequestHandler();

app
  .prepare()
  .then(() => {
    const server = createServer((req, res) => handle(req, res));
    server.listen(port, () => {
      console.log(`> Ready on port ${port} (${dev ? 'development' : 'production'})`);
    });
  })
  .catch((err) => {
    console.error('Failed to start Next.js server:', err);
    process.exit(1);
  });
