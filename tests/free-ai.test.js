import test from 'node:test';
import assert from 'node:assert/strict';
import {FREE_ONLINE_MODEL, FREE_ONLINE_PROVIDER} from '../app/free-ai.js';
import {DEFAULT_AI_SETTINGS, savedChoiceFallsToFree} from '../app/ai-defaults.js';
import {askConnected, discover} from '../app/connection.js';

test('the free provider is keyless and uses the public Pollinations endpoint', () => {
  assert.equal(FREE_ONLINE_PROVIDER.id, 'free');
  assert.equal(FREE_ONLINE_PROVIDER.baseUrl, 'https://text.pollinations.ai/v1');
  assert.equal(FREE_ONLINE_MODEL, 'openai-fast');
  assert.match(FREE_ONLINE_PROVIDER.note, /rate-limited|45 seconds/i);
  assert.equal('apiKey' in FREE_ONLINE_PROVIDER, false);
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

test('the free provider discovers its fixed model without a key', async () => {
  const result = await discover({provider: 'free', baseUrl: FREE_ONLINE_PROVIDER.baseUrl, model: FREE_ONLINE_MODEL});
  assert.equal(result.ok, true);
  assert.deepEqual(result.models, [FREE_ONLINE_MODEL]);
});

test('a free request sends no Authorization header', async () => {
  const original = globalThis.fetch;
  let request;
  globalThis.fetch = async (url, init) => {
    request = {url: String(url), init};
    return new Response(JSON.stringify({choices: [{message: {content: 'Use a hash map.'}}]}), {status: 200, headers: {'Content-Type': 'application/json'}});
  };
  try {
    const text = await askConnected({provider: 'free', baseUrl: FREE_ONLINE_PROVIDER.baseUrl, model: FREE_ONLINE_MODEL, messages: [{role: 'user', content: 'Which structure?'}]});
    assert.equal(text, 'Use a hash map.');
    assert.equal(request.url, 'https://text.pollinations.ai/v1/chat/completions');
    assert.equal(request.init.headers.Authorization, undefined);
    assert.equal(request.init.headers['Content-Type'], 'application/json');
  } finally {
    globalThis.fetch = original;
  }
});