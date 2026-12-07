import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

process.env.SESSION_SECRET = 'test_session_secret_at_least_32_characters_long_1234';
process.env.ENCRYPTION_KEY = crypto.randomBytes(32).toString('hex');

const { hashPassword, verifyPassword, verifySignedTokenFormat } = await import('../lib/security/sessionCrypto.js');
const { encryptSecret, decryptSecret, maskToken } = await import('../lib/encryption.js');
const { registerSchema, loginSchema, ruleSchema, normalizeKeywords } = await import('../lib/security/validation.js');
const { createOAuthStateToken, verifyOAuthStateToken, buildInstagramAuthorizeUrl } = await import('../lib/instagram/oauth.js');

test('password hashing uses bcrypt and verifies correctly', async () => {
  const hash = await hashPassword('SuperSecretPass123!');
  assert.notEqual(hash, 'SuperSecretPass123!');
  assert.equal(hash.startsWith('$2'), true);

  assert.equal(await verifyPassword('SuperSecretPass123!', hash), true);
  assert.equal(await verifyPassword('WrongPassword', hash), false);
});

test('signed session cookie rejects tampered signatures', () => {
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const sig = crypto.createHmac('sha256', process.env.SESSION_SECRET).update(rawToken).digest('base64url');
  const validCookie = `${rawToken}.${sig}`;

  assert.equal(verifySignedTokenFormat(validCookie), rawToken);
  assert.equal(verifySignedTokenFormat(`${rawToken}.tampered_sig`), null);
  assert.equal(verifySignedTokenFormat('invalid'), null);
});

test('AES-256-GCM encryption protects Instagram access tokens and detects tampering', () => {
  const token = 'IGQWRP_example_access_token_value_987654321';
  const encrypted = encryptSecret(token);

  assert.notEqual(encrypted, token);
  assert.equal(encrypted.split(':').length, 3);
  assert.equal(decryptSecret(encrypted), token);

  const [iv, tag, data] = encrypted.split(':');
  const tampered = `${iv}:${tag}:${data.slice(0, -2)}00`;
  assert.throws(() => decryptSecret(tampered));
  assert.equal(maskToken(token), 'IGQW...4321');
});

test('validation schemas normalize keywords and reject invalid inputs', () => {
  assert.equal(registerSchema.safeParse({ name: 'A', email: 'bad', password: '123' }).success, false);
  assert.equal(
    registerSchema.safeParse({ name: 'Budi', email: 'BUDI@Example.com', password: 'Password123' }).data.email,
    'budi@example.com'
  );
  assert.equal(loginSchema.safeParse({ email: 'admin@test.com', password: 'secret' }).success, true);

  assert.deepEqual(normalizeKeywords(' Harga, CATALOG , harga ,  '), ['harga', 'catalog']);
  assert.equal(
    ruleSchema.safeParse({
      instagramAccountId: 'acc_1',
      name: 'Rule Harga',
      keywords: ['harga'],
      replyText: 'Daftar harga tersedia.'
    }).success,
    true
  );
});

test('Meta OAuth state token binds to userId and authorize URL requests Instagram Messaging scopes', () => {
  process.env.META_APP_ID = '1234567890';
  process.env.META_APP_SECRET = 'secret_value';
  process.env.META_REDIRECT_URI = 'https://bot.example.com/api/instagram/callback';

  const state = createOAuthStateToken('user_42');
  assert.equal(verifyOAuthStateToken(state, 'user_42'), true);
  assert.equal(verifyOAuthStateToken(state, 'other_user'), false);
  assert.equal(verifyOAuthStateToken(`${state}tamper`, 'user_42'), false);

  const authUrl = new URL(buildInstagramAuthorizeUrl(state));
  assert.equal(authUrl.origin, 'https://www.instagram.com');
  assert.equal(authUrl.pathname, '/oauth/authorize');
  assert.equal(authUrl.searchParams.get('scope'), 'instagram_business_basic,instagram_business_manage_messages');
  assert.equal(authUrl.searchParams.get('state'), state);
});
