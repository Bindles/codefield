import {createHash, randomBytes, randomInt, scryptSync, timingSafeEqual} from 'node:crypto';
import {chmodSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {maskEmail, redactSensitiveText} from '../app/redact.js';

/*
 * Small account service for the local Codefield server.
 *
 * Email delivery is intentionally pluggable: set CODEFIELD_SIGNIN_WEBHOOK to an
 * HTTPS endpoint that accepts {to, subject, text}. Without a webhook, a loopback
 * request logs the code in the server window (and only returns the code when
 * CODEFIELD_SIGNIN_DEV=1, for automated checks). A LAN or public request without
 * a webhook fails closed.
 *
 * Account data lives in .cache/account-sync/accounts.json (gitignored). Codes
 * and session tokens are stored only as hashes. Cookies are HttpOnly and
 * SameSite=Lax; they are Secure when the request is HTTPS.
 */

export const SESSION_COOKIE = 'codefield_session';
const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const CODE_TTL_MS = 10 * 60 * 1000;
const CODE_COOLDOWN_MS = 60 * 1000;
const MAX_ATTEMPTS = 5;
const MAX_SESSIONS_PER_ACCOUNT = 10;
const MAX_ITEMS = 100;
const MAX_ITEM_BYTES = 512 * 1024;
const MAX_TOTAL_BYTES = 900 * 1024;
const MAX_FUTURE_MS = 10 * 60 * 1000;
const SIGNIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_SIGNIN_PER_IP = 10;
const KEY_PATTERN = /^[a-z0-9][a-z0-9._:-]{0,95}$/;

export class AccountError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = 'AccountError';
    this.status = status;
  }
}

let cachedDatabase = null;
let cachedPath = '';
const signInAttempts = new Map();

function emptyDatabase() {
  return {
    version: 1,
    accounts: Object.create(null),
    challenges: Object.create(null),
    sessions: Object.create(null)
  };
}

function databasePath() {
  const directory = process.env.CODEFIELD_ACCOUNT_DIR || join(ROOT, '.cache', 'account-sync');
  return join(directory, 'accounts.json');
}

function validItem(item, key = item?.key) {
  return Boolean(item
    && typeof key === 'string'
    && KEY_PATTERN.test(key)
    && item.key === key
    && typeof item.value === 'string'
    && Number.isSafeInteger(item.updatedAt)
    && item.updatedAt >= 1);
}

function normalizeDatabase(raw) {
  const database = emptyDatabase();
  if (!raw || typeof raw !== 'object' || raw.version !== 1) return database;

  for (const [id, account] of Object.entries(raw.accounts || {})) {
    if (!account || account.id !== id || typeof account.email !== 'string') continue;
    const items = Object.create(null);
    for (const [key, item] of Object.entries(account.items || {})) {
      if (validItem(item, key)) items[key] = {key, value: item.value, updatedAt: item.updatedAt};
    }
    database.accounts[id] = {
      id,
      email: account.email,
      createdAt: Number.isFinite(account.createdAt) ? account.createdAt : 0,
      items
    };
  }

  for (const challenge of Object.values(raw.challenges || {})) {
    if (!challenge
      || typeof challenge.email !== 'string'
      || typeof challenge.hash !== 'string'
      || typeof challenge.salt !== 'string'
      || !Number.isFinite(challenge.expiresAt)
      || !Number.isFinite(challenge.lastSentAt)) continue;
    database.challenges[challenge.email] = {
      email: challenge.email,
      hash: challenge.hash,
      salt: challenge.salt,
      expiresAt: challenge.expiresAt,
      attempts: Number.isInteger(challenge.attempts) ? Math.max(0, challenge.attempts) : 0,
      lastSentAt: challenge.lastSentAt
    };
  }

  for (const [hash, session] of Object.entries(raw.sessions || {})) {
    if (!session
      || !database.accounts[session.accountId]
      || !Number.isFinite(session.expiresAt)
      || !Number.isFinite(session.createdAt)) continue;
    database.sessions[hash] = {
      accountId: session.accountId,
      createdAt: session.createdAt,
      expiresAt: session.expiresAt
    };
  }

  prune(database, Date.now());
  return database;
}

function prune(database, now) {
  for (const [email, challenge] of Object.entries(database.challenges)) {
    if (!challenge || challenge.expiresAt <= now || challenge.attempts >= MAX_ATTEMPTS) delete database.challenges[email];
  }
  for (const [hash, session] of Object.entries(database.sessions)) {
    if (!session || session.expiresAt <= now) delete database.sessions[hash];
  }
}

function loadDatabase() {
  const path = databasePath();
  if (cachedDatabase && cachedPath === path) return cachedDatabase;
  cachedPath = path;
  let raw = null;
  try {
    raw = JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    if (error?.code !== 'ENOENT') console.error('[account] Could not read the account store:', redactSensitiveText(error.message));
  }
  cachedDatabase = normalizeDatabase(raw);
  return cachedDatabase;
}

function persist(database) {
  const path = databasePath();
  const directory = dirname(path);
  mkdirSync(directory, {recursive: true, mode: 0o700});
  const content = JSON.stringify(database);
  const temporary = `${path}.${process.pid}.tmp`;
  writeFileSync(temporary, content, {encoding: 'utf8', mode: 0o600});
  try {
    renameSync(temporary, path);
  } catch {
    // Windows can refuse replacing an existing file with rename. The server is
    // single-process, so a direct write is still safe and keeps the update.
    writeFileSync(path, content, {encoding: 'utf8', mode: 0o600});
    rmSync(temporary, {force: true});
  }
  try { chmodSync(path, 0o600); } catch {}
}

function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

function normalizeEmail(value) {
  const email = String(value ?? '').trim().toLowerCase();
  if (!email
    || email.length > 254
    || /[\u0000-\u001f\u007f]/.test(email)
    || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AccountError('Enter a valid email address.', 400);
  }
  return email;
}

function codeHash(code, salt) {
  return scryptSync(String(code), salt, 32).toString('hex');
}

function sameHash(left, right) {
  const a = Buffer.from(String(left), 'hex');
  const b = Buffer.from(String(right), 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}

function readCookie(req, name) {
  const raw = String(req?.headers?.cookie || '');
  for (const part of raw.split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    if (part.slice(0, index).trim() !== name) continue;
    return part.slice(index + 1).trim();
  }
  return '';
}

function isSecureRequest(req) {
  const forwarded = String(req?.headers?.['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
  return Boolean(req?.socket?.encrypted) || forwarded === 'https';
}

function sessionCookie(token, req) {
  const secure = isSecureRequest(req) ? '; Secure' : '';
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}${secure}`;
}

export function clearedSessionCookie(req) {
  const secure = isSecureRequest(req) ? '; Secure' : '';
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}

function accountId(email) {
  return `acct_${createHash('sha256').update(email).digest('hex').slice(0, 32)}`;
}

function publicAccount(account) {
  return {id: account.id, email: account.email};
}

function sessionAccount(req, {persistExpired = true} = {}) {
  const token = readCookie(req, SESSION_COOKIE);
  if (!token) return null;
  const database = loadDatabase();
  const hash = hashToken(token);
  const session = database.sessions[hash];
  if (!session) return null;
  if (session.expiresAt <= Date.now()) {
    delete database.sessions[hash];
    if (persistExpired) persist(database);
    return null;
  }
  const account = database.accounts[session.accountId];
  if (!account) {
    delete database.sessions[hash];
    if (persistExpired) persist(database);
    return null;
  }
  return account;
}

function createSession(database, account) {
  const now = Date.now();
  const token = randomBytes(32).toString('base64url');
  database.sessions[hashToken(token)] = {
    accountId: account.id,
    createdAt: now,
    expiresAt: now + SESSION_TTL_MS
  };
  const sessions = Object.entries(database.sessions)
    .filter(([, session]) => session.accountId === account.id)
    .sort((left, right) => left[1].createdAt - right[1].createdAt);
  while (sessions.length > MAX_SESSIONS_PER_ACCOUNT) {
    const [hash] = sessions.shift();
    delete database.sessions[hash];
  }
  return token;
}

function limitSignIn(ip) {
  const key = String(ip || 'local');
  const now = Date.now();
  const recent = (signInAttempts.get(key) || []).filter(time => now - time < SIGNIN_WINDOW_MS);
  if (recent.length >= MAX_SIGNIN_PER_IP) {
    throw new AccountError('Too many sign-in attempts. Wait a few minutes and try again.', 429);
  }
  recent.push(now);
  signInAttempts.set(key, recent);
  if (signInAttempts.size > 500) {
    for (const [candidate, times] of signInAttempts) {
      if (!times.length || now - times.at(-1) > SIGNIN_WINDOW_MS) signInAttempts.delete(candidate);
    }
  }
}

function webhookUrl() {
  const value = String(process.env.CODEFIELD_SIGNIN_WEBHOOK || '').trim();
  if (!value) return null;
  let url;
  try { url = new URL(value); } catch { throw new AccountError('Email delivery is not configured safely.', 503); }
  const loopbackHttp = url.protocol === 'http:'
    && process.env.CODEFIELD_SIGNIN_WEBHOOK_ALLOW_HTTP === '1'
    && ['127.0.0.1', '::1', 'localhost'].includes(url.hostname);
  if (url.protocol !== 'https:' && !loopbackHttp) {
    throw new AccountError('Email delivery must use an HTTPS webhook.', 503);
  }
  return url;
}

async function deliverEmail(url, email, code) {
  const response = await fetch(url, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
      to: email,
      subject: 'Your Codefield sign-in code',
      text: `Your Codefield sign-in code is ${code}. It expires in 10 minutes. If you did not request it, you can ignore this email.`
    }),
    redirect: 'error',
    signal: AbortSignal.timeout(8000)
  }).catch(() => {
    throw new AccountError('Could not reach the email delivery service.', 502);
  });
  if (!response.ok) throw new AccountError('The email delivery service did not accept the code.', 502);
}

/** Request a six-digit code. The response never reveals whether an account exists. */
export async function startSignIn(input, {isLoopback = false, ip = ''} = {}) {
  const email = normalizeEmail(input);
  const now = Date.now();
  limitSignIn(ip);
  const database = loadDatabase();
  prune(database, now);
  const previous = database.challenges[email];
  if (previous && now - previous.lastSentAt < CODE_COOLDOWN_MS) {
    throw new AccountError('Wait a minute before asking for another code.', 429);
  }

  const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
  const salt = randomBytes(16).toString('hex');
  database.challenges[email] = {
    email,
    hash: codeHash(code, salt),
    salt,
    expiresAt: now + CODE_TTL_MS,
    attempts: 0,
    lastSentAt: now
  };
  persist(database);

  let url;
  try {
    url = webhookUrl();
  } catch (error) {
    delete database.challenges[email];
    persist(database);
    throw error;
  }
  if (url) {
    try {
      await deliverEmail(url, email, code);
    } catch (error) {
      delete database.challenges[email];
      persist(database);
      if (error instanceof AccountError) throw error;
      console.error('[account] Email delivery failed:', redactSensitiveText(error?.message || String(error)));
      throw new AccountError('Could not send the sign-in email. Try again.', 502);
    }
    return {ok: true, email, delivery: 'email', expiresIn: Math.floor(CODE_TTL_MS / 1000)};
  }

  if (!isLoopback) {
    delete database.challenges[email];
    persist(database);
    throw new AccountError('Email delivery is not configured on this server.', 503);
  }

  console.info(`[account] sign-in code for ${maskEmail(email)}: ${code} (expires in 10 minutes)`);
  const result = {ok: true, email, delivery: 'console', expiresIn: Math.floor(CODE_TTL_MS / 1000)};
  // Only an explicit development flag exposes the code in a response.
  if (process.env.CODEFIELD_SIGNIN_DEV === '1') result.devCode = code;
  return result;
}

/** Verify a code and create one session for this browser. */
export function verifySignIn(input, codeInput, req) {
  const email = normalizeEmail(input);
  const code = String(codeInput ?? '').trim();
  const database = loadDatabase();
  prune(database, Date.now());
  const challenge = database.challenges[email];
  if (!challenge) throw new AccountError('That code is not valid. Request a new one.', 400);
  if (!/^\d{6}$/.test(code) || !sameHash(codeHash(code, challenge.salt), challenge.hash)) {
    challenge.attempts += 1;
    if (challenge.attempts >= MAX_ATTEMPTS) delete database.challenges[email];
    persist(database);
    throw new AccountError('That code is not valid.', 400);
  }

  delete database.challenges[email];
  const id = accountId(email);
  let account = database.accounts[id];
  if (!account) {
    account = {id, email, createdAt: Date.now(), items: Object.create(null)};
    database.accounts[id] = account;
  }
  const token = createSession(database, account);
  persist(database);
  return {account: publicAccount(account), cookie: sessionCookie(token, req)};
}

export function accountForRequest(req) {
  const account = sessionAccount(req);
  return account ? publicAccount(account) : null;
}

export function signOut(req) {
  const token = readCookie(req, SESSION_COOKIE);
  if (!token) return false;
  const database = loadDatabase();
  const hash = hashToken(token);
  if (!database.sessions[hash]) return false;
  delete database.sessions[hash];
  persist(database);
  return true;
}

function currentAccount(req) {
  const account = sessionAccount(req);
  if (!account) throw new AccountError('Sign in to sync your work.', 401);
  return account;
}

function requireSelectedAccount(account, expectedAccountId) {
  if (typeof expectedAccountId !== 'string' || !expectedAccountId) {
    throw new AccountError('The account context is missing. Reload the page and try again.', 400);
  }
  if (expectedAccountId !== account.id) {
    throw new AccountError('The account changed in another tab. Your local work is still here.', 409);
  }
  return account;
}

function sortedItems(account) {
  return Object.values(account.items).sort((left, right) => left.key.localeCompare(right.key));
}

export function pullSync(req, expectedAccountId) {
  const account = requireSelectedAccount(currentAccount(req), expectedAccountId);
  return {accountId: account.id, items: sortedItems(account), serverTime: Date.now()};
}

export function pushSync(req, inputItems, expectedAccountId) {
  const account = requireSelectedAccount(currentAccount(req), expectedAccountId);
  if (!Array.isArray(inputItems) || inputItems.length > MAX_ITEMS) {
    throw new AccountError('Send between 0 and 100 sync items.', 400);
  }

  const now = Date.now();
  const incoming = [];
  let totalBytes = 0;
  for (const item of inputItems) {
    if (!validItem(item)) throw new AccountError('One of the sync items is not valid.', 400);
    if (item.updatedAt > now + MAX_FUTURE_MS) {
      throw new AccountError('One of the sync items has a future timestamp.', 400);
    }
    const bytes = Buffer.byteLength(item.value, 'utf8');
    if (bytes > MAX_ITEM_BYTES) throw new AccountError('A sync item is too large.', 413);
    totalBytes += bytes;
    if (totalBytes > MAX_TOTAL_BYTES) throw new AccountError('This sync batch is too large.', 413);
    incoming.push({key: item.key, value: item.value, updatedAt: item.updatedAt});
  }

  const accepted = [];
  for (const item of incoming) {
    const current = account.items[item.key];
    // Last write wins. On an exact tie the server keeps its current item, so
    // every device converges on the same value after a pull.
    if (!current || item.updatedAt > current.updatedAt) {
      account.items[item.key] = item;
      accepted.push(item.key);
    }
  }
  if (accepted.length) persist(loadDatabase());
  return {accountId: account.id, items: sortedItems(account), accepted, serverTime: now};
}

/** Tests use a fresh in-memory cache and rate limiter. */
export function resetAccountStoreForTests() {
  cachedDatabase = null;
  cachedPath = '';
  signInAttempts.clear();
}
