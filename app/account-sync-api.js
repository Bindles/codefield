/*
 * Supabase transport for account sync.
 *
 * Only the public project URL and publishable (anon) key belong here. The
 * service-role key is never sent to a browser. Auth sessions live in local
 * storage because this is a static app; the database still enforces ownership
 * with row-level security and a server-side last-write-wins function.
 */
export const SYNC_SESSION_KEY = 'codefield.sync.session.v1';
const REFRESH_MARGIN_MS = 60_000;
const REQUEST_TIMEOUT_MS = 12_000;
const MAX_ITEMS_PER_PUSH = 100;

export class SyncApiError extends Error {
  constructor(message, status = 0, code = '') {
    super(message);
    this.name = 'SyncApiError';
    this.status = status;
    this.code = code;
  }
}

function cleanUrl(value) {
  return String(value || '').trim().replace(/\/+$/, '');
}

function isConfigured(url, key) {
  return /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url)
    && typeof key === 'string'
    && key.length > 20;
}

function readJson(text) {
  if (!text) return null;
  try { return JSON.parse(text); } catch { return null; }
}

function rawMessage(data) {
  const value = data?.msg || data?.message || data?.error_description || data?.error;
  return typeof value === 'string' ? value.slice(0, 240) : '';
}

function responseMessage(status, data) {
  const raw = rawMessage(data);
  if (status === 429) return 'Too many emails or sign-in links. Wait a minute and try again.';
  if (status === 400 || status === 422) {
    if (/future timestamp/i.test(raw)) return 'This device clock is ahead. Set the clock and try again.';
    if (/too large|100 sync items|batch/i.test(raw)) return 'This sync batch is too large. Delete a few old versions and try again.';
    if (/rate limit|too many/i.test(raw)) return 'Too many emails or sign-in links. Wait a minute and try again.';
    if (/email/i.test(raw)) return 'Enter a valid email address.';
    if (/token|otp|code|expired/i.test(raw)) return 'That sign-in link is not valid or has expired.';
    return 'The sign-in details were not accepted.';
  }
  if (status === 401) return 'Your sign-in ended. Sign in again.';
  if (status === 403) return 'The sign-in details were not accepted.';
  if (status === 404) return 'The sync service is not ready. Try again later.';
  if (status === 413) return 'This change is too large to sync.';
  if (status >= 500) return 'The sync service had a problem. Try again.';
  return 'The sync service did not answer.';
}

function normalizeSession(payload, previous = null) {
  const accessToken = payload?.access_token;
  if (typeof accessToken !== 'string' || !accessToken) return null;
  const rawUser = payload?.user || previous?.user;
  const id = rawUser?.id;
  const email = rawUser?.email || previous?.user?.email;
  if (typeof id !== 'string' || !id || typeof email !== 'string' || !email) return null;

  let expiresAt = Number(payload?.expires_at);
  if (Number.isFinite(expiresAt) && expiresAt > 0) {
    expiresAt = expiresAt > 10_000_000_000 ? expiresAt : expiresAt * 1000;
  } else {
    const lifetime = Number(payload?.expires_in);
    expiresAt = Date.now() + (Number.isFinite(lifetime) && lifetime > 0 ? lifetime : 3600) * 1000;
  }
  const refreshToken = typeof payload?.refresh_token === 'string'
    ? payload.refresh_token
    : (typeof previous?.refreshToken === 'string' ? previous.refreshToken : '');
  return {
    accessToken,
    refreshToken,
    expiresAt,
    user: {id, email}
  };
}

function validStoredSession(value) {
  return Boolean(value
    && typeof value.accessToken === 'string'
    && value.accessToken
    && typeof value.refreshToken === 'string'
    && typeof value.expiresAt === 'number'
    && Number.isFinite(value.expiresAt)
    && typeof value.user?.id === 'string'
    && value.user.id
    && typeof value.user?.email === 'string'
    && value.user.email);
}

function mapRows(rows) {
  return (Array.isArray(rows) ? rows : []).flatMap(row => {
    const key = row?.item_key;
    const value = row?.value;
    const updatedAt = Number(row?.updated_at);
    if (typeof key !== 'string' || typeof value !== 'string' || !Number.isSafeInteger(updatedAt) || updatedAt < 1) return [];
    return [{key, value, updatedAt}];
  });
}

function dateFrom(response) {
  const parsed = Date.parse(response?.headers?.get?.('date') || '');
  return Number.isFinite(parsed) ? parsed : Date.now();
}

export function createSyncClient({
  url = '',
  anonKey = '',
  fetchImpl = globalThis.fetch,
  storage = globalThis.localStorage,
  now = () => Date.now()
} = {}) {
  const baseUrl = cleanUrl(url);
  const publicKey = typeof anonKey === 'string' ? anonKey.trim() : '';
  const configured = isConfigured(baseUrl, publicKey);
  const doFetch = typeof fetchImpl === 'function' ? fetchImpl.bind(globalThis) : null;
  let session = readStoredSession();
  let refreshing = null;

  function readStoredSession() {
    try {
      const parsed = JSON.parse(storage?.getItem(SYNC_SESSION_KEY) || 'null');
      return validStoredSession(parsed)
        ? {accessToken: parsed.accessToken, refreshToken: parsed.refreshToken, expiresAt: parsed.expiresAt, user: {id: parsed.user.id, email: parsed.user.email}}
        : null;
    } catch {
      return null;
    }
  }

  function storeSession(next) {
    if (!next) return;
    try { storage?.setItem(SYNC_SESSION_KEY, JSON.stringify(next)); } catch {}
  }

  function clearStoredSession() {
    try { storage?.removeItem(SYNC_SESSION_KEY); } catch {}
  }

  function readSession() {
    const stored = readStoredSession();
    if (stored) session = stored;
    else if (session) {
      // A local-only clear (for example another tab signing out) wins.
      session = null;
    }
    return session
      ? {accessToken: session.accessToken, refreshToken: session.refreshToken, expiresAt: session.expiresAt, user: {...session.user}}
      : null;
  }

  function clearSession() {
    session = null;
    clearStoredSession();
  }

  async function request(path, {method = 'GET', body, token} = {}) {
    if (!configured || !doFetch) {
      throw new SyncApiError('Account sync is not set up yet.', 503, 'not_configured');
    }
    const headers = {apikey: publicKey};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = `Bearer ${token}`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    let response;
    try {
      response = await doFetch(baseUrl + path, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        cache: 'no-store',
        credentials: 'omit',
        signal: controller.signal
      });
    } catch (error) {
      throw new SyncApiError(
        error?.name === 'AbortError'
          ? 'The sync service took too long to answer.'
          : 'Could not reach the sync service.',
        0,
        'network'
      );
    } finally {
      clearTimeout(timeout);
    }

    const text = await response.text().catch(() => '');
    const data = readJson(text);
    if (!response.ok) {
      const status = Number(response.status) || 0;
      throw new SyncApiError(
        responseMessage(status, data),
        status,
        data?.error_code || data?.code || ''
      );
    }
    return {data, response};
  }

  async function refreshSession(force = false) {
    const current = readSession();
    if (!current) throw new SyncApiError('Sign in to sync your work.', 401, 'not_signed_in');
    if (!force && current.expiresAt > now() + REFRESH_MARGIN_MS) return current;
    if (refreshing) return refreshing;

    refreshing = (async () => {
      if (!current.refreshToken) {
        throw new SyncApiError('Your sign-in ended. Sign in again.', 401, 'session_expired');
      }
      const {data} = await request('/auth/v1/token?grant_type=refresh_token', {
        method: 'POST',
        body: {refresh_token: current.refreshToken}
      });
      const next = normalizeSession(data, current);
      if (!next) throw new SyncApiError('The sync service did not return a session.', 401, 'session_expired');
      session = next;
      storeSession(next);
      return next;
    })();

    try {
      return await refreshing;
    } finally {
      refreshing = null;
    }
  }

  async function ensureSession() {
    return refreshSession(false);
  }

  async function validate() {
    if (!session && !readSession()) return null;
    try {
      return await ensureSession();
    } catch (error) {
      if (error.status === 400 || error.status === 401) clearSession();
      throw error;
    }
  }

  async function authed(path, options) {
    let current;
    try {
      current = await ensureSession();
    } catch (error) {
      if (error.status === 400 || error.status === 401) clearSession();
      throw error;
    }
    try {
      return await request(path, {...options, token: current.accessToken});
    } catch (error) {
      if (error.status !== 401) throw error;
      let next;
      try {
        next = await refreshSession(true);
      } catch {
        clearSession();
        throw new SyncApiError('Your sign-in ended. Sign in again.', 401, 'session_expired');
      }
      try {
        return await request(path, {...options, token: next.accessToken});
      } catch (second) {
        if (second.status === 401) clearSession();
        throw second;
      }
    }
  }

  async function sendLink(email, redirectTo) {
    if (!configured) throw new SyncApiError('Account sync is not set up yet.', 503, 'not_configured');
    const clean = String(email || '').trim().toLowerCase();
    if (!clean || clean.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      throw new SyncApiError('Enter a valid email address.', 400, 'invalid_email');
    }
    let target;
    try {
      const url = new URL(String(redirectTo || ''));
      if (!/^https?:$/.test(url.protocol)) throw new Error('bad protocol');
      // The app is reachable at /app/ and /app/index.html. Supabase's allow
      // list should hold one stable return path, so always use the directory.
      url.pathname = url.pathname.replace(/\/index\.html$/, '/');
      url.hash = '';
      url.search = '';
      target = url.toString();
    } catch {
      throw new SyncApiError('The sign-in page address is not valid.', 400, 'invalid_redirect');
    }
    const query = new URLSearchParams({redirect_to: target});
    await request('/auth/v1/otp?' + query.toString(), {
      method: 'POST',
      body: {email: clean, create_user: true, gotrue_meta_security: {}}
    });
    return {email: clean};
  }

  async function consumeRedirect(url = globalThis.location?.href || '') {
    let parsed;
    try { parsed = new URL(String(url || '')); } catch { return null; }
    const hash = new URLSearchParams(parsed.hash.replace(/^#/, ''));
    const error = hash.get('error_description') || hash.get('error');
    if (error) {
      throw new SyncApiError('That sign-in link did not work. Request a new one.', 400, 'link_error');
    }
    const accessToken = hash.get('access_token');
    const refreshToken = hash.get('refresh_token');
    if (!accessToken || !refreshToken) return null;
    const {data: user} = await request('/auth/v1/user', {token: accessToken});
    const next = normalizeSession({
      access_token: accessToken,
      refresh_token: refreshToken,
      expires_at: hash.get('expires_at'),
      expires_in: hash.get('expires_in'),
      user
    });
    if (!next) throw new SyncApiError('Sign-in did not return a session.', 502, 'invalid_session');
    session = next;
    storeSession(next);
    return {...next.user};
  }

  async function verifyLink(link) {
    let parsed;
    try { parsed = new URL(String(link || '').trim()); } catch {
      throw new SyncApiError('Paste the full sign-in link from the email.', 400, 'invalid_link');
    }
    const token = parsed.searchParams.get('token') || parsed.searchParams.get('token_hash');
    const type = parsed.searchParams.get('type') || 'magiclink';
    if (!token) {
      const user = await consumeRedirect(parsed.toString());
      if (user) return user;
      throw new SyncApiError('That link does not contain a sign-in token.', 400, 'invalid_link');
    }
    const {data} = await request('/auth/v1/verify', {
      method: 'POST',
      body: {token_hash: token, type}
    });
    const next = normalizeSession(data);
    if (!next) throw new SyncApiError('Sign-in did not return a session.', 502, 'invalid_session');
    session = next;
    storeSession(next);
    return {...next.user};
  }

  async function signOut() {
    const current = session || readSession();
    clearSession();
    if (!current?.accessToken) return false;
    try {
      await request('/auth/v1/logout?scope=local', {method: 'POST', token: current.accessToken});
      return true;
    } catch {
      return false;
    }
  }

  async function pull() {
    const {data, response} = await authed(
      '/rest/v1/sync_items?select=item_key,value,updated_at&order=item_key.asc'
    );
    return {
      items: mapRows(data),
      serverTime: dateFrom(response),
      userId: session?.user?.id || ''
    };
  }

  async function push(items) {
    if (!Array.isArray(items) || !items.length) {
      return {items: [], serverTime: now(), userId: session?.user?.id || ''};
    }
    let rows = [];
    let response = null;
    for (let index = 0; index < items.length; index += MAX_ITEMS_PER_PUSH) {
      const batch = items.slice(index, index + MAX_ITEMS_PER_PUSH);
      const result = await authed('/rest/v1/rpc/push_sync_items', {
        method: 'POST',
        body: {items: batch}
      });
      rows.push(...(Array.isArray(result.data) ? result.data : []));
      response = result.response;
    }
    return {
      items: mapRows(rows),
      serverTime: dateFrom(response),
      userId: session?.user?.id || ''
    };
  }

  return {
    configured,
    readSession,
    getSession: () => session ? {expiresAt: session.expiresAt, user: {...session.user}} : null,
    currentUser: () => session ? {...session.user} : null,
    validate,
    sendLink,
    verifyLink,
    consumeRedirect,
    signOut,
    pull,
    push,
    clear: clearSession
  };
}
