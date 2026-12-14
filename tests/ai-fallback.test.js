import test from 'node:test';
import assert from 'node:assert/strict';
import {shouldFallbackToOffline} from '../app/ai-fallback.js';

test('any free-model failure falls back to the offline coach', () => {
  for (const error of ['HTTP 429: Usage limit reached.', 'HTTP 403: Access denied.', 'Connection failed.', 'The model returned no text.']) {
    assert.equal(shouldFallbackToOffline({provider: 'free', error}), true, error);
  }
});

test('a keyed provider keeps an authentication error visible', () => {
  assert.equal(shouldFallbackToOffline({provider: 'gemini', error: 'HTTP 401: Access denied.'}), false);
  assert.equal(shouldFallbackToOffline({provider: 'hosted', error: 'The model server rejected the API key.'}), false);
  assert.equal(shouldFallbackToOffline({provider: 'custom', error: 'HTTP 401: Access denied.'}), false);
});

test('a keyed provider falls back on a quota or connection failure', () => {
  assert.equal(shouldFallbackToOffline({provider: 'gemini', error: 'HTTP 429: Usage limit reached.'}), true);
  assert.equal(shouldFallbackToOffline({provider: 'ollama', error: 'Connection failed.'}), true);
});

test('the server model and local servers fall back even on a 403', () => {
  assert.equal(shouldFallbackToOffline({provider: 'ambient', error: 'HTTP 403: Forbidden'}), true);
  assert.equal(shouldFallbackToOffline({provider: 'ollama', error: 'HTTP 403: Forbidden'}), true);
});

test('a stopped request, an existing answer or the offline coach does not fall back', () => {
  assert.equal(shouldFallbackToOffline({provider: 'free', aborted: true, error: 'Stopped.'}), false);
  assert.equal(shouldFallbackToOffline({provider: 'free', answer: 'A partial answer', error: 'HTTP 429'}), false);
  assert.equal(shouldFallbackToOffline({provider: 'offline', error: 'HTTP 429'}), false);
});
