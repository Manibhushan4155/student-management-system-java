const crypto = require('node:crypto');
const { promisify } = require('node:util');
const { getDb } = require('./db');
const { sendJson } = require('./http');

const scrypt = promisify(crypto.scrypt);
const COOKIE_NAME = 'campusdesk_session';
const SESSION_SECONDS = 60 * 60 * 8;

function sessionSecret() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error('SESSION_SECRET must be at least 32 characters.');
  return secret;
}

function validPassword(password) {
  return typeof password === 'string' && password.length >= 12 && password.length <= 128;
}

async function hashPassword(password) {
  if (!validPassword(password)) throw new Error('Password must be 12 to 128 characters.');
  const salt = crypto.randomBytes(16).toString('hex');
  const digest = await scrypt(password, salt, 64);
  return { salt, hash: digest.toString('hex') };
}

async function verifyPassword(password, salt, expectedHex) {
  if (typeof password !== 'string') return false;
  const usableSalt = typeof salt === 'string' && /^[a-f0-9]{32}$/i.test(salt);
  const usableHash = typeof expectedHex === 'string' && /^[a-f0-9]{128}$/i.test(expectedHex);
  const actual = await scrypt(password, usableSalt ? salt : '0'.repeat(32), 64);
  const expected = Buffer.from(usableHash ? expectedHex : '0'.repeat(128), 'hex');
  const matches = actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
  return usableSalt && usableHash && matches;
}

function signature(payload) {
  return crypto.createHmac('sha256', sessionSecret()).update(payload).digest('base64url');
}

function createToken(userId, sessionVersion) {
  const payload = `${userId}.${sessionVersion}.${Math.floor(Date.now() / 1000) + SESSION_SECONDS}`;
  return `${Buffer.from(payload).toString('base64url')}.${signature(payload)}`;
}

function parseCookies(req) {
  const cookies = {};
  for (const part of String(req.headers.cookie || '').split(';')) {
    const at = part.indexOf('=');
    if (at < 0) continue;
    const name = part.slice(0, at).trim();
    try { cookies[name] = decodeURIComponent(part.slice(at + 1).trim()); } catch { /* Ignore malformed cookie values. */ }
  }
  return cookies;
}

function cookieHeader(value, maxAge) {
  const secure = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1' ? '; Secure' : '';
  return `${COOKIE_NAME}=${encodeURIComponent(value)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${secure}`;
}

function setSessionCookie(res, userId, sessionVersion) {
  res.setHeader('Set-Cookie', cookieHeader(createToken(userId, sessionVersion), SESSION_SECONDS));
}

function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', cookieHeader('', 0));
}

function decodeToken(token) {
  if (typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  try {
    const payload = Buffer.from(parts[0], 'base64url').toString();
    const [idText, versionText, expiresText] = payload.split('.');
    const userId = Number(idText);
    const sessionVersion = Number(versionText);
    const expires = Number(expiresText);
    if (!Number.isSafeInteger(userId) || userId < 1 || !Number.isSafeInteger(sessionVersion) || sessionVersion < 0 || !Number.isSafeInteger(expires) || expires < Math.floor(Date.now() / 1000)) return null;
    const expected = Buffer.from(signature(payload));
    const provided = Buffer.from(parts[1]);
    if (expected.length !== provided.length || !crypto.timingSafeEqual(expected, provided)) return null;
    return { userId, sessionVersion };
  } catch { return null; }
}

let bootstrapAdminPromise = null;

async function ensureBootstrapAdmin() {
  if (!bootstrapAdminPromise) {
    bootstrapAdminPromise = createBootstrapAdmin().catch((error) => {
      bootstrapAdminPromise = null;
      throw error;
    });
  }
  return bootstrapAdminPromise;
}

async function createBootstrapAdmin() {
  const email = String(process.env.BOOTSTRAP_ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD || '';
  if (!email || !password) return;
  if (!validPassword(password)) throw new Error('BOOTSTRAP_ADMIN_PASSWORD must be 12 to 128 characters.');

  const db = getDb();
  const [admins] = await db.execute("SELECT user_id FROM users WHERE role = 'admin' LIMIT 1");
  if (admins.length) return;

  const [existing] = await db.execute('SELECT user_id, role FROM users WHERE email = ? LIMIT 1', [email]);
  if (existing.length) {
    if (existing[0].role === 'admin') return;
    throw new Error('BOOTSTRAP_ADMIN_EMAIL already belongs to a non-admin account. Choose a different private admin email.');
  }

  const credentials = await hashPassword(password);
  try {
    await db.execute(
      "INSERT INTO users (email, password_salt, password_hash, role) VALUES (?, ?, ?, 'admin')",
      [email, credentials.salt, credentials.hash],
    );
  } catch (error) {
    if (error.code !== 'ER_DUP_ENTRY') throw error;
  }
}

async function getCurrentUser(req) {
  await ensureBootstrapAdmin();
  const token = decodeToken(parseCookies(req)[COOKIE_NAME]);
  if (!token) return null;
  const [rows] = await getDb().execute(
    'SELECT user_id, email, role, display_name, student_id, is_active, session_version FROM users WHERE user_id = ? LIMIT 1',
    [token.userId],
  );
  if (!rows.length || !rows[0].is_active || Number(rows[0].session_version) !== token.sessionVersion) return null;
  return rows[0];
}

async function requireRole(req, res, roles) {
  const user = await getCurrentUser(req);
  if (!user) {
    sendJson(res, 401, { error: 'Please sign in to continue.' });
    return null;
  }
  if (roles && !roles.includes(user.role)) {
    sendJson(res, 403, { error: 'You do not have permission to do that.' });
    return null;
  }
  return user;
}

module.exports = {
  COOKIE_NAME, SESSION_SECONDS, validPassword, hashPassword, verifyPassword,
  setSessionCookie, clearSessionCookie, ensureBootstrapAdmin, getCurrentUser, requireRole,
};
