import test from 'node:test';
import assert from 'node:assert/strict';

import {
  HELP_STALL_TIMEOUT_MS,
  BUILT_IN_SOURCE_LABEL,
  LOCAL_SOURCE_LABEL,
  shouldFallbackToOffline,
  helpFailureReason,
  helpFallbackNotice,
  helpFallbackLabel
} from '../app/ai-fallback.js';
import {chatResponse, helpTimeoutMs} from '../app/connection.js';
import {inlineFallbackPlan} from '../app/editor-help.js';

test('a stalled help request has one bounded timeout contract', () => {
  assert.equal(HELP_STALL_TIMEOUT_MS, 18000);
  assert.equal(helpTimeoutMs(), HELP_STALL_TIMEOUT_MS);
  assert.equal(helpTimeoutMs(120), 120);
  assert.equal(helpTimeoutMs(0), HELP_STALL_TIMEOUT_MS);
  assert.equal(helpTimeoutMs('nope'), HELP_STALL_TIMEOUT_MS);
});

test('failure reasons separate timeout, rate limit, offline, network and auth', () => {
  assert.equal(helpFailureReason({error: 'The model request timed out.'}), 'timeout');
  assert.equal(helpFailureReason({error: 'The operation was aborted due to timeout'}), 'timeout');
  assert.equal(helpFailureReason({error: 'HTTP 429: Usage limit reached.'}), 'rate-limit');
  assert.equal(helpFailureReason({error: 'No free AI service answered. Super: Free service is busy. Try another agent. (+7 more)'}), 'rate-limit');
  assert.equal(helpFailureReason({offline: true, error: 'Failed to fetch'}), 'offline');
  assert.equal(helpFailureReason({error: 'Failed to fetch'}), 'network');
  assert.equal(helpFailureReason({error: 'HTTP 401: Access denied. Check the API key.'}), 'auth');
  assert.equal(helpFailureReason({error: 'HTTP 401: Access denied.', offline: true}), 'offline');
  assert.equal(helpFailureReason({error: 'The model request timed out.', aborted: true}), 'stopped');
});

test('fallback decisions keep keyed auth visible, but cover every stall and offline mode', () => {
  for (const provider of ['free', 'ambient', 'gemini', 'hosted', 'custom', 'nvidia', 'nemotron']) {
    assert.equal(shouldFallbackToOffline({provider, error: 'The model request timed out.'}), true, provider + ' timeout');
    assert.equal(shouldFallbackToOffline({provider, error: 'HTTP 429: Usage limit reached.'}), true, provider + ' 429');
    assert.equal(shouldFallbackToOffline({provider, error: 'Failed to fetch'}), true, provider + ' network');
    assert.equal(shouldFallbackToOffline({provider, error: 'Failed to fetch', offline: true}), true, provider + ' offline');
  }
  assert.equal(shouldFallbackToOffline({provider: 'gemini', error: 'HTTP 401: Access denied.'}), false);
  assert.equal(shouldFallbackToOffline({provider: 'hosted', error: 'HTTP 403: Access denied.'}), false);
  assert.equal(shouldFallbackToOffline({provider: 'free', error: 'HTTP 429', aborted: true}), false);
  assert.equal(shouldFallbackToOffline({provider: 'free', error: 'HTTP 429', answer: 'A partial reply'}), false);
  assert.equal(shouldFallbackToOffline({provider: 'offline', error: 'HTTP 429'}), false);
});

test('built-in notices and labels name the failure and its source without setup prompts', () => {
  assert.equal(BUILT_IN_SOURCE_LABEL, 'Offline coach · built-in guidance');
  assert.equal(LOCAL_SOURCE_LABEL, 'Offline coach · local only');
  for (const reason of ['offline', 'rate-limit', 'timeout', 'network', 'unavailable', 'auth']) {
    const notice = helpFallbackNotice(reason);
    assert.match(notice, /built-in offline coach/i, reason);
    assert.match(helpFallbackLabel(reason), /Offline coach/i, reason);
    assert.match(helpFallbackLabel(reason), /built-in/i, reason);
    assert.doesNotMatch(notice + ' ' + helpFallbackLabel(reason), /Paste your key|Choose a model|Open Connection/i);
  }
  assert.match(helpFallbackNotice('timeout'), /did not answer in time/i);
  assert.match(helpFallbackNotice('rate-limit'), /rate-limited/i);
  assert.match(helpFallbackNotice('offline'), /offline/i);
  assert.equal(helpFallbackNotice('stopped'), '');
  assert.equal(helpFallbackLabel('stopped'), '');
  assert.equal(helpFallbackLabel('local'), LOCAL_SOURCE_LABEL);
  assert.equal(helpFallbackLabel('offline-explicit'), LOCAL_SOURCE_LABEL);
});

test('inline help plans an automatic built-in answer with a visible source for each stall mode', () => {
  const connection = {provider: 'gemini', model: 'gemini-3.5-flash-lite'};
  const timeout = inlineFallbackPlan({connection, error: 'The model request timed out.', online: true});
  assert.equal(timeout.local, true);
  assert.equal(timeout.reason, 'timeout');
  assert.equal(timeout.status, BUILT_IN_SOURCE_LABEL);
  assert.match(timeout.notice, /did not answer in time/i);

  const limited = inlineFallbackPlan({connection, error: 'HTTP 429: Usage limit reached.', online: true});
  assert.equal(limited.reason, 'rate-limit');
  assert.equal(limited.status, BUILT_IN_SOURCE_LABEL);
  assert.match(limited.notice, /rate-limited/i);

  const offline = inlineFallbackPlan({connection, online: false});
  assert.equal(offline.reason, 'offline');
  assert.equal(offline.status, BUILT_IN_SOURCE_LABEL);
  assert.match(offline.notice, /offline/i);

  const explicit = inlineFallbackPlan({offline: true, connection});
  assert.equal(explicit.local, true);
  assert.equal(explicit.status, 'Offline coach · in this browser');
  assert.equal(explicit.notice, '');

  const stopped = inlineFallbackPlan({connection, error: 'Stopped.', aborted: true});
  assert.equal(stopped.local, false);
  assert.equal(stopped.reason, 'stopped');
});

function hangingFetch(t) {
  return t.mock.method(globalThis, 'fetch', (url, init) => new Promise((resolve, reject) => {
    const signal = init?.signal;
    if (!signal) return;
    if (signal.aborted) reject(signal.reason);
    else signal.addEventListener('abort', () => reject(signal.reason), {once: true});
  }));
}

test('a direct provider that never answers times out at the help bound', async t => {
  hangingFetch(t);
  await assert.rejects(
    chatResponse({
      provider: 'gemini',
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
      apiKey: 'test-key',
      model: 'gemini-3.5-flash-lite',
      messages: [{role: 'user', content: 'Help'}],
      timeoutMs: 40
    }),
    /timed out/i
  );
});

test('the server ambient route and hosted bridge also time out at the help bound', async t => {
  hangingFetch(t);
  await assert.rejects(
    chatResponse({
      provider: 'ambient',
      model: 'server-model',
      ambientTask: 'hint',
      messages: [{role: 'user', content: 'Help'}],
      timeoutMs: 40
    }),
    /timed out/i
  );
  await assert.rejects(
    chatResponse({
      provider: 'nemotron',
      backend: true,
      apiKey: 'test-key',
      model: 'nvidia/nemotron-3.5-lightning-30b-a3b',
      messages: [{role: 'user', content: 'Help'}],
      timeoutMs: 40
    }),
    /timed out/i
  );
});

test('a user stop stays a cancellation, not a timeout fallback', async t => {
  hangingFetch(t);
  const controller = new AbortController();
  const pending = chatResponse({
    provider: 'ambient',
    model: 'server-model',
    ambientTask: 'hint',
    messages: [{role: 'user', content: 'Help'}],
    signal: controller.signal,
    timeoutMs: 5000
  });
  controller.abort();
  await assert.rejects(pending, error => error.name === 'AbortError');
});

test('a keyed provider rate limit produces an automatic built-in fallback', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json(
    {error: {message: 'Rate limit reached for this model.'}},
    {status: 429}
  ));
  let message = '';
  try {
    await chatResponse({
      provider: 'gemini',
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
      apiKey: 'test-key',
      model: 'gemini-3.5-flash-lite',
      messages: [{role: 'user', content: 'Help'}],
      timeoutMs: 500
    });
  } catch (error) {
    message = error.message;
  }
  assert.match(message, /HTTP 429/i);
  assert.equal(shouldFallbackToOffline({provider: 'gemini', error: message}), true);
  assert.equal(helpFailureReason({error: message}), 'rate-limit');
  assert.equal(helpFallbackLabel(helpFailureReason({error: message})), BUILT_IN_SOURCE_LABEL);
});
