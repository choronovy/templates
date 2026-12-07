# Deployment & Meta Configuration Guide — chronovyr IG-Bot

## 1. Requirements
- **Node.js:** `v20.x`, `v22.x`, or `v24.x` LTS
- **Database:** MySQL `8.0+` or MariaDB `10.6+`
- **HTTPS:** Required by Meta for OAuth Redirect URI and Instagram Webhooks

---

## 2. Environment Variables (`.env`)
Copy `.env.example` to `.env` on the server and configure all values:

- `DATABASE_URL`: MySQL connection string (`mysql://USER:PASSWORD@HOST:3306/DB_NAME`)
- `APP_URL`: Public HTTPS origin (e.g. `https://bot.yourdomain.com`)
- `SESSION_SECRET`: Random secret (>= 32 chars) used to sign HTTP-only session cookies & OAuth state
- `ENCRYPTION_KEY`: 64-char hex string (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`) used for AES-256-GCM encryption of Meta access tokens
- `META_APP_ID`: App ID from Meta for Developers
- `META_APP_SECRET`: App Secret from Meta for Developers (used for OAuth & `X-Hub-Signature-256` webhook verification)
- `META_REDIRECT_URI`: Exact callback URL (`https://bot.yourdomain.com/api/instagram/callback`)
- `META_WEBHOOK_VERIFY_TOKEN`: Custom random verify token matching your Meta Webhook configuration
- `META_GRAPH_API_VERSION`: Graph API version (e.g. `v21.0`)
- `CRON_SECRET`: Secret token for authenticating `POST /api/cron/cleanup`

---

## 3. Instagram Connection Setup (Zernio or Direct Meta)

### Option A: Using Zernio (Recommended — No Meta App Review Required)
1. Create an account at **zernio.com** (first 2 connected accounts are free) and generate an API key.
2. Add to `.env`:
   - `ZERNIO_API_KEY`: Your Zernio Bearer API key
   - `ZERNIO_REDIRECT_URI`: `https://bot.yourdomain.com/api/zernio/callback`
   - `ZERNIO_WEBHOOK_SECRET`: Secret configured in Zernio Webhooks
   - `ZERNIO_PROFILE_ID`: Optional (auto-created per user workspace if left empty)
3. In Zernio Webhooks dashboard, register:
   - Callback URL: `https://bot.yourdomain.com/api/zernio/webhook`
   - Events: `message.received`, `message.sent`, `account.disconnected`

### Option B: Direct Meta Developer App Setup (Manual Configuration)
1. Create or open your App in **Meta for Developers**.
2. Add **Instagram** product (**Instagram API with Instagram Login**).
3. Under **Instagram Login -> Business Login settings**:
   - Add Valid OAuth Redirect URI: `https://bot.yourdomain.com/api/instagram/callback`
   - Request scopes: `instagram_business_basic`, `instagram_business_manage_messages`
4. Under **Webhooks**:
   - Callback URL: `https://bot.yourdomain.com/api/instagram/webhook`
   - Verify Token: exact value of `META_WEBHOOK_VERIFY_TOKEN`
   - Subscribe to field: `messages`
5. Ensure connected Instagram accounts are **Professional (Business or Creator)** accounts and complete Meta App Review for live external users.

---

## 4. Database Setup & Build Commands
```bash
npm install
npx prisma generate
npx prisma db push   # or: npx prisma migrate deploy
npm run build
npm run test
```

---

## 5. cPanel Deployment Notes
- Standard cPanel **Setup Node.js App** (Passenger) runs a persistent Node.js server:
  - Set **Application startup file** to `server.cjs` (CommonJS entrypoint compatible with Phusion Passenger and Next.js 16).
  - Note: Some shared cPanel hosts restrict Next.js native binary/memory usage during `next build`. If `next build` fails due to low RAM on shared hosting, build locally or in CI (`.next` + `generated/prisma`) and upload the built artifact, or deploy on a VPS/cloud Node host.
- **Automated Retention Cleanup (cPanel Cron Job):**
  Configure a daily cPanel Cron Job (do not use `setInterval` inside Next.js):
  ```bash
  0 3 * * * cd /home/USERNAME/bot-instagram && /opt/alt/alt-nodejs22/root/usr/bin/node scripts/cleanup.js >> /home/USERNAME/cleanup.log 2>&1
  ```
  Alternatively, trigger via HTTP cron with your `CRON_SECRET`:
  ```bash
  0 3 * * * curl -s -X POST https://bot.yourdomain.com/api/cron/cleanup -H "Authorization: Bearer YOUR_CRON_SECRET" > /dev/null
  ```
