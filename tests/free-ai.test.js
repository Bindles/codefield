import test from 'node:test';
import assert from 'node:assert/strict';
import {FREE_ONLINE_MODEL, FREE_ONLINE_MODELS, FREE_ONLINE_PROVIDER, FREE_ONLINE_ROUTES} from '../app/free-ai.js';
import {DEFAULT_AI_SETTINGS, savedChoiceFallsToFree} from '../app/ai-defaults.js';
import {askConnected, discover} from '../app/connection.js';
import {askFree, resetFreeRoutes} from '../app/free-ai-rotate.js';

test('the free provider is keyless and rotates across public services', () => {
  assert.equal(FREE_ONLINE_PROVIDER.id, 'free');
  assert.equal(FREE_ONLINE_PROVIDER.baseUrl, 'https://api.free.ai/v1');
  assert.equal(FREE_ONLINE_MODEL, 'auto-coding');
  assert.ok(FREE_ONLINE_ROUTES.length >= 3, 'several keyless routes are available');
  assert.ok(FREE_ONLINE_ROUTES.some(route => route.baseUrl === 'https://text.pollinations.ai/v1'), 'Pollinations stays as a route');
  assert.equal(FREE_ONLINE_ROUTES.some(route => 'apiKey' in route), false);
  assert.equal(new Set(FREE_ONLINE_ROUTES.map(route => route.id)).size, FREE_ONLINE_ROUTES.length, 'route ids are distinct');
  assert.ok(FREE_ONLINE_MODELS.includes(FREE_ONLINE_MODEL));
  assert.match(FREE_ONLINE_PROVIDER.note, /rate-limited/i);
  assert.match(FREE_ONLINE_PROVIDER.note, /rotate/i);
});

test('the coach starts on the free keyless model with code sharing off', () => {
  assert.equal(DEFAULT_AI_SETTINGS.provider, 'free');
  assert.equal(DEFAULT_AI_SETTINGS.model, '', 'an empty model lets a ready server model win');
  assert.equal(DEFAULT_AI_SETTINGS.baseUrl, FREE_ONLINE_PROVIDER.baseUrl);
  assert.equal(DEFAULT_AI_SETTINGS.apiKey, '');
  assert.equal(DEFAULT_AI_SETTINGS.includeCode, false);
  assert.equal(DEFAULT_AI_SETTINGS.offlinePinned, false);
});

test('a saved server choice falls to free only while the server is gone', () => {
  assert.equal(savedChoiceFallsToFree({provider: 'ambient'}), true);
  assert.equal(savedChoiceFallsToFree({provider: 'ambient', hasKey: true}), true, 'a stale key cannot restart the server');
  assert.equal(savedChoiceFallsToFree({provider: 'ambient', serverReady: true}), false, 'a ready server keeps its choice');
});

test('the free fallback keeps keys and a pinned offline choice', () => {
  assert.equal(savedChoiceFallsToFree({provider: 'gemini', hasKey: true}), false);
  assert.equal(savedChoiceFallsToFree({provider: 'hosted', hasKey: true}), false);
  assert.equal(savedChoiceFallsToFree({provider: 'ollama'}), false);
  assert.equal(savedChoiceFallsToFree({provider: 'offline', offlinePinned: true}), false);
  assert.equal(savedChoiceFallsToFree({provider: 'offline'}), true);
  assert.equal(savedChoiceFallsToFree({provider: ''}), true);
  assert.equal(savedChoiceFallsToFree({provider: 'gemini'}), true);
  assert.equal(savedChoiceFallsToFree({provider: 'hosted'}), true);
  assert.equal(savedChoiceFallsToFree({provider: 'free'}), true);
});

test('the free provider discovers its route models without a key', async () => {
  const result = await discover({provider: 'free', baseUrl: FREE_ONLINE_PROVIDER.baseUrl, model: FREE_ONLINE_MODEL});
  assert.equal(result.ok, true);
  assert.deepEqual(result.models, [FREE_ONLINE_MODEL]);
});

test('a free request sends no Authorization header', async () => {
  resetFreeRoutes();
  const original = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (url, init) => {
    requests.push({url: String(url), init});
    return new Response(JSON.stringify({choices: [{message: {content: 'Use a hash map.'}}]}), {status: 200, headers: {'Content-Type': 'application/json'}});
  };
  try {
    const text = await askConnected({provider: 'free', baseUrl: FREE_ONLINE_PROVIDER.baseUrl, model: FREE_ONLINE_MODEL, messages: [{role: 'user', content: 'Which structure?'}]});
    assert.equal(text, 'Use a hash map.');
    assert.equal(requests.length, 1);
    assert.equal(requests[0].url, 'https://api.free.ai/v1/chat/completions');
    assert.equal(requests[0].init.headers.Authorization, undefined);
    assert.equal(requests[0].init.headers['Content-Type'], 'application/json');
    assert.deepEqual(JSON.parse(requests[0].init.body), {model: FREE_ONLINE_MODEL, messages: [{role: 'user', content: 'Which structure?'}], stream: false});
  } finally {
    globalThis.fetch = original;
    resetFreeRoutes();
  }
});

test('a failed free route rotates to the next service and stays there', async () => {
  resetFreeRoutes();
  const original = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url, init) => {
    urls.push(String(url));
    if (String(url).startsWith('https://api.free.ai/')) {
      return new Response(JSON.stringify({error: {message: 'upstream busy'}}), {status: 503, headers: {'Content-Type': 'application/json'}});
    }
    return new Response(JSON.stringify({choices: [{message: {content: 'Second route answered.'}}]}), {status: 200, headers: {'Content-Type': 'application/json'}});
  };
  try {
    const first = await askConnected({provider: 'free', model: FREE_ONLINE_MODEL, messages: [{role: 'user', content: 'First'}]});
    assert.equal(first, 'Second route answered.');
    assert.deepEqual(urls, ['https://api.free.ai/v1/chat/completions', 'https://api.apiaifree.com/v1/chat/completions']);
    const second = await askConnected({provider: 'free', model: FREE_ONLINE_MODEL, messages: [{role: 'user', content: 'Second'}]});
    assert.equal(second, 'Second route answered.');
    assert.equal(urls.length, 3, 'the healthy route is tried first next time');
    assert.equal(urls.at(-1), 'https://api.apiaifree.com/v1/chat/completions');
  } finally {
    globalThis.fetch = original;
    resetFreeRoutes();
  }
});

test('a hanging free route times out and the next route answers', async () => {
  resetFreeRoutes();
  const original = globalThis.fetch;
  const urls = [];
  globalThis.fetch = (url, init) => {
    urls.push(String(url));
    if (String(url).startsWith('https://api.free.ai/')) {
      return new Promise((resolve, reject) => {
        init.signal.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), {name: 'AbortError'})), {once: true});
      });
    }
    return Promise.resolve(new Response(JSON.stringify({choices: [{message: {content: 'The next route answered.'}}]}), {status: 200, headers: {'Content-Type': 'application/json'}}));
  };
  try {
    const result = await askFree([{role: 'user', content: 'Hello'}], {timeoutMs: 1600, totalMs: 6000});
    assert.equal(result.text, 'The next route answered.');
    assert.equal(result.route.id, 'apiaifree');
    assert.deepEqual(urls, ['https://api.free.ai/v1/chat/completions', 'https://api.apiaifree.com/v1/chat/completions']);
  } finally {
    globalThis.fetch = original;
    resetFreeRoutes();
  }
});

test('every free route failing reports one clear error', async () => {
  resetFreeRoutes();
  const original = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({error: {message: 'busy'}}), {status: 503, headers: {'Content-Type': 'application/json'}});
  try {
    await assert.rejects(
      () => askConnected({provider: 'free', model: FREE_ONLINE_MODEL, messages: [{role: 'user', content: 'Hello'}]}),
      /No free AI service answered/
    );
  } finally {
    globalThis.fetch = original;
    resetFreeRoutes();
  }
});
