import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createSyncClient, SYNC_SESSION_KEY} from '../app/account-sync-api.js';

const PROJECT_URL = 'https://demo-project.supabase.co';
const KEY = 'sb_publishable_test_key_1234567890';

function memoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key),
    dump: () => Object.fromEntries(values)
  };
}

function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {'Content-Type': 'application/json', ...headers}
  });
}

function session(overrides = {}) {
  return {
    access_token: 'access-1',
    refresh_token: 'refresh-1',
    expires_at: 4_102_444_800,
    user: {id: 'user-1', email: 'learner@example.com'},
    ...overrides
  };
}

test('sync client is disabled without a public project URL and key', async () => {
  const client = createSyncClient({url: '', anonKey: '', storage: memoryStorage()});
  assert.equal(client.configured, false);
  await assert.rejects(() => client.sendLink('learner@example.com', 'https://codefield.example/app/'), error => {
    assert.equal(error.status, 503);
    assert.match(error.message, /not set up/i);
    return true;
  });
});

test('email link, session, pull and push use the public Supabase API', async () => {
  const storage = memoryStorage();
  const calls = [];
  const client = createSyncClient({
    url: PROJECT_URL,
    anonKey: KEY,
    storage,
    fetchImpl: async (url, options) => {
      calls.push({url, options});
      if (url.includes('/auth/v1/otp')) return json({});
      if (url.endsWith('/auth/v1/verify')) return json(session());
      if (url.includes('/rest/v1/sync_items')) {
        return json([{item_key: 'playground.draft.ruby', value: 'puts 1', updated_at: 1000}], 200, {
          date: 'Wed, 13 Dec 2026 12:00:00 GMT'
        });
      }
      if (url.endsWith('/rest/v1/rpc/push_sync_items')) {
        return json([{item_key: 'playground.draft.ruby', value: 'puts 2', updated_at: 1001}]);
      }
      if (url.includes('/auth/v1/logout')) return new Response(null, {status: 204});
      throw new Error('Unexpected URL ' + url);
    }
  });

  assert.equal(client.configured, true);
  const sent = await client.sendLink('Learner@Example.com', 'https://codefield.example/app/index.html');
  assert.equal(sent.email, 'learner@example.com');
  assert.match(calls[0].url, /^https:\/\/demo-project\.supabase\.co\/auth\/v1\/otp\?redirect_to=/);
  assert.equal(new URL(calls[0].url).searchParams.get('redirect_to'), 'https://codefield.example/app/');
  assert.equal(calls[0].options.headers.apikey, KEY);
  assert.equal(calls[0].options.headers.Authorization, undefined);
  assert.deepEqual(JSON.parse(calls[0].options.body), {
    email: 'learner@example.com',
    create_user: true,
    gotrue_meta_security: {}
  });

  const user = await client.verifyLink(
    'https://demo-project.supabase.co/auth/v1/verify?token=token-1&type=magiclink&redirect_to=https%3A%2F%2Fcodefield.example%2Fapp%2F'
  );
  assert.deepEqual(user, {id: 'user-1', email: 'learner@example.com'});
  assert.equal(calls[1].url, PROJECT_URL + '/auth/v1/verify');
  assert.deepEqual(JSON.parse(calls[1].options.body), {
    token_hash: 'token-1',
    type: 'magiclink'
  });
  assert.ok(storage.getItem(SYNC_SESSION_KEY));
  assert.equal(client.currentUser().id, 'user-1');

  const pulled = await client.pull();
  assert.equal(pulled.userId, 'user-1');
  assert.equal(pulled.serverTime, Date.parse('Wed, 13 Dec 2026 12:00:00 GMT'));
  assert.deepEqual(pulled.items, [{key: 'playground.draft.ruby', value: 'puts 1', updatedAt: 1000}]);
  assert.equal(calls[2].options.headers.Authorization, 'Bearer access-1');

  const pushed = await client.push([{key: 'playground.draft.ruby', value: 'puts 2', updatedAt: 1001}]);
  assert.deepEqual(pushed.items, [{key: 'playground.draft.ruby', value: 'puts 2', updatedAt: 1001}]);
  assert.deepEqual(JSON.parse(calls[3].options.body), {
    items: [{key: 'playground.draft.ruby', value: 'puts 2', updatedAt: 1001}]
  });

  assert.equal(await client.signOut(), true);
  assert.equal(storage.getItem(SYNC_SESSION_KEY), null);
  assert.equal(client.currentUser(), null);
});

test('an expired session refreshes before a pull and stores the new tokens', async () => {
  const storage = memoryStorage({
    [SYNC_SESSION_KEY]: JSON.stringify({
      accessToken: 'old-access',
      refreshToken: 'old-refresh',
      expiresAt: 1,
      user: {id: 'user-1', email: 'learner@example.com'}
    })
  });
  const calls = [];
  const client = createSyncClient({
    url: PROJECT_URL,
    anonKey: KEY,
    storage,
    fetchImpl: async (url, options) => {
      calls.push({url, options});
      if (url.includes('/auth/v1/token?grant_type=refresh_token')) {
        return json(session({access_token: 'new-access', refresh_token: 'new-refresh'}));
      }
      if (url.includes('/rest/v1/sync_items')) return json([]);
      throw new Error('Unexpected URL ' + url);
    }
  });

  const pulled = await client.pull();
  assert.deepEqual(pulled.items, []);
  assert.equal(calls[0].url, PROJECT_URL + '/auth/v1/token?grant_type=refresh_token');
  assert.deepEqual(JSON.parse(calls[0].options.body), {refresh_token: 'old-refresh'});
  assert.equal(calls[1].options.headers.Authorization, 'Bearer new-access');
  const stored = JSON.parse(storage.getItem(SYNC_SESSION_KEY));
  assert.equal(stored.accessToken, 'new-access');
  assert.equal(stored.refreshToken, 'new-refresh');
});

test('a magic-link redirect stores the session and a bad link is rejected', async () => {
  const storage = memoryStorage();
  const calls = [];
  const client = createSyncClient({
    url: PROJECT_URL,
    anonKey: KEY,
    storage,
    fetchImpl: async (url, options) => {
      calls.push({url, options});
      if (url.endsWith('/auth/v1/user')) return json({id: 'user-1', email: 'learner@example.com'});
      throw new Error('Unexpected URL ' + url);
    }
  });

  const user = await client.consumeRedirect(
    'https://codefield.example/app/#access_token=access-2&refresh_token=refresh-2&expires_at=4102444800&type=magiclink'
  );
  assert.deepEqual(user, {id: 'user-1', email: 'learner@example.com'});
  assert.equal(calls[0].url, PROJECT_URL + '/auth/v1/user');
  assert.equal(calls[0].options.headers.Authorization, 'Bearer access-2');
  const stored = JSON.parse(storage.getItem(SYNC_SESSION_KEY));
  assert.equal(stored.accessToken, 'access-2');
  assert.equal(stored.refreshToken, 'refresh-2');
  assert.equal(stored.expiresAt, 4102444800000);
  assert.equal(client.currentUser().id, 'user-1');

  assert.equal(await client.consumeRedirect('https://codefield.example/app/'), null);
  await assert.rejects(
    () => client.consumeRedirect('https://codefield.example/app/#error=access_denied&error_description=Email+link+is+invalid+or+has+expired'),
    error => {
      assert.match(error.message, /did not work/i);
      return true;
    }
  );
});

test('a pasted app link with hash tokens signs in through the redirect path', async () => {
  const storage = memoryStorage();
  const client = createSyncClient({
    url: PROJECT_URL,
    anonKey: KEY,
    storage,
    fetchImpl: async url => {
      if (url.endsWith('/auth/v1/user')) return json({id: 'user-3', email: 'learner@example.com'});
      throw new Error('Unexpected URL ' + url);
    }
  });

  const user = await client.verifyLink(
    'https://codefield.example/app/#access_token=access-3&refresh_token=refresh-3&expires_at=4102444800'
  );
  assert.deepEqual(user, {id: 'user-3', email: 'learner@example.com'});
  assert.equal(JSON.parse(storage.getItem(SYNC_SESSION_KEY)).accessToken, 'access-3');
  await assert.rejects(
    () => client.verifyLink('https://codefield.example/app/'),
    error => {
      assert.match(error.message, /does not contain/i);
      return true;
    }
  );
});

test('a magic-link rejection uses link copy, not the old code copy', async () => {
  const client = createSyncClient({
    url: PROJECT_URL,
    anonKey: KEY,
    storage: memoryStorage(),
    fetchImpl: async () => json({
      error: 'invalid_grant',
      error_description: 'Token has expired or is invalid'
    }, 400)
  });

  await assert.rejects(
    () => client.verifyLink('https://demo-project.supabase.co/auth/v1/verify?token=expired&type=magiclink'),
    error => {
      assert.match(error.message, /sign-in link/i);
      assert.doesNotMatch(error.message, /\bcode\b/i);
      return true;
    }
  );
});

test('a push over 100 items keeps every batch row', async () => {
  const storage = memoryStorage({
    [SYNC_SESSION_KEY]: JSON.stringify({
      accessToken: 'access-1',
      refreshToken: 'refresh-1',
      expiresAt: 4_102_444_800_000,
      user: {id: 'user-1', email: 'learner@example.com'}
    })
  });
  const batches = [];
  const client = createSyncClient({
    url: PROJECT_URL,
    anonKey: KEY,
    storage,
    fetchImpl: async (url, options) => {
      if (!url.endsWith('/rest/v1/rpc/push_sync_items')) throw new Error('Unexpected URL ' + url);
      const {items} = JSON.parse(options.body);
      batches.push(items);
      return json(items.map(item => ({
        item_key: item.key,
        value: item.value,
        updated_at: item.updatedAt
      })));
    }
  });
  const items = Array.from({length: 101}, (_, index) => ({
    key: `playground.draft.${index}`,
    value: `value-${index}`,
    updatedAt: index + 1
  }));

  const pushed = await client.push(items);
  assert.equal(batches.length, 2);
  assert.equal(batches[0].length, 100);
  assert.equal(batches[1].length, 1);
  assert.equal(pushed.items.length, 101);
  assert.equal(pushed.items[0].key, 'playground.draft.0');
  assert.equal(pushed.items[100].key, 'playground.draft.100');
});

test('sync validation errors keep their cause', async () => {
  const storage = memoryStorage({
    [SYNC_SESSION_KEY]: JSON.stringify({
      accessToken: 'access-1',
      refreshToken: 'refresh-1',
      expiresAt: 4_102_444_800_000,
      user: {id: 'user-1', email: 'learner@example.com'}
    })
  });
  let message = 'One sync item has a future timestamp.';
  const client = createSyncClient({
    url: PROJECT_URL,
    anonKey: KEY,
    storage,
    fetchImpl: async url => {
      if (!url.endsWith('/rest/v1/rpc/push_sync_items')) throw new Error('Unexpected URL ' + url);
      return json({message}, 400);
    }
  });
  const item = {key: 'playground.draft.ruby', value: 'puts 1', updatedAt: 1};
  await assert.rejects(() => client.push([item]), /clock/i);
  message = 'This sync batch is too large.';
  await assert.rejects(() => client.push([item]), /too large/i);
});

test('the browser config never contains a service-role key', async () => {
  const config = await readFile(new URL('../app/account-sync-config.js', import.meta.url), 'utf8');
  assert.doesNotMatch(config, /service[_-]?role\s*[:=]/i);
  assert.doesNotMatch(config, /SUPABASE_SERVICE_ROLE_KEY\s*=/);
});
