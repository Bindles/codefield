import test from 'node:test';
import assert from 'node:assert/strict';
import {
  RUNTIME_FAILURE_KINDS,
  classifyRuntimeFailure,
  createRuntimeRecovery,
  retryRuntimeLoad,
  runtimeAssetUrl
} from '../app/runtime-loader.js';

test('failure classification covers missing WASM, blocked CDN, bad cache, offline and unknown', () => {
  assert.deepEqual(RUNTIME_FAILURE_KINDS, ['missing-wasm', 'blocked-cdn', 'bad-cache', 'offline', 'unknown']);

  const wasm = classifyRuntimeFailure(new Error('WebAssembly.instantiate(): magic word not found in pyodide.asm.wasm'));
  assert.equal(wasm.kind, 'missing-wasm');
  assert.equal(wasm.retryable, true);
  assert.match(wasm.message, /WebAssembly file is missing/);

  const cdn = classifyRuntimeFailure('Failed to fetch https://cdn.jsdelivr.net/npm/@ruby/wasm-wasi');
  assert.equal(cdn.kind, 'blocked-cdn');
  assert.equal(cdn.retryable, true);
  assert.match(cdn.message, /CDN was blocked/);

  const cache = classifyRuntimeFailure('HTTP 404 Not Found for ./python-worker.js?v=old');
  assert.equal(cache.kind, 'bad-cache');
  assert.equal(cache.retryable, true);
  assert.match(cache.message, /cache is out of date/);

  const offline = classifyRuntimeFailure('TypeError: Failed to fetch (offline)');
  assert.equal(offline.kind, 'offline');
  assert.equal(offline.retryable, true);
  assert.match(offline.message, /offline/);

  const unknown = classifyRuntimeFailure('Worker stopped for an unknown reason');
  assert.equal(unknown.kind, 'unknown');
  assert.equal(unknown.retryable, true);
  assert.match(unknown.message, /Run again to retry/);
});

test('runtimeAssetUrl adds a retry parameter and keeps existing query and hash', () => {
  assert.equal(runtimeAssetUrl('./python-worker.js?v=1', 0), './python-worker.js?v=1');
  assert.equal(runtimeAssetUrl('./python-worker.js?v=1', 1), './python-worker.js?v=1&retry=1');
  assert.equal(runtimeAssetUrl('./python-worker.js?v=1#boot', 2), './python-worker.js?v=1&retry=2#boot');
  assert.equal(runtimeAssetUrl('https://example.test/worker.js?x=1', 1), 'https://example.test/worker.js?x=1&retry=1');
  assert.equal(runtimeAssetUrl('', 1), '');
});

test('runtime recovery records failures, plans a cache-busted retry and clears state', () => {
  let clock = 100;
  const recovery = createRuntimeRecovery({now: () => clock, waitForOnline: async () => true});
  const entry = recovery.recordFailure({
    runtime: 'python',
    url: './python-worker.js?v=1',
    error: 'WebAssembly compile error'
  });
  assert.equal(entry.kind, 'missing-wasm');
  assert.equal(entry.attempts, 1);
  assert.equal(entry.failedAt, 100);

  const plan = recovery.planRetry('python');
  assert.equal(plan.url, './python-worker.js?v=1&retry=1');
  assert.equal(plan.attempt, 1);
  assert.equal(plan.kind, 'missing-wasm');
  assert.equal(plan.waitForOnline, false);

  clock = 200;
  recovery.recordFailure({runtime: 'python', url: './python-worker.js?v=1', error: 'Failed to fetch offline'});
  assert.equal(recovery.planRetry('python').waitForOnline, true);
  const onlinePlans = recovery.markOnline();
  assert.equal(onlinePlans.length, 1);
  assert.equal(onlinePlans[0].waitForOnline, false);
  assert.equal(recovery.state().online, true);

  recovery.clear('python');
  assert.equal(recovery.planRetry('python'), null);
  assert.equal(recovery.state().failures.length, 0);
});

test('retryRuntimeLoad retries once with a cache-busted URL and preserves source', async () => {
  const source = {code: 'print("keep me")', revision: 'rev-1'};
  const before = JSON.stringify(source);
  const seen = [];
  const retries = [];
  let calls = 0;

  const result = await retryRuntimeLoad({
    runtime: 'python',
    url: './python-worker.js?v=1',
    load: async (url, attempt) => {
      seen.push({url, attempt});
      calls += 1;
      if (calls === 1) throw new Error('WebAssembly.instantiate(): magic word not found');
      return {ok: true, output: 'kept'};
    },
    onRetry: info => retries.push(info)
  });

  assert.deepEqual(result, {ok: true, output: 'kept'});
  assert.deepEqual(seen, [
    {url: './python-worker.js?v=1', attempt: 0},
    {url: './python-worker.js?v=1&retry=1', attempt: 1}
  ]);
  assert.equal(retries.length, 1);
  assert.equal(retries[0].kind, 'missing-wasm');
  assert.equal(retries[0].url, './python-worker.js?v=1&retry=1');
  assert.equal(JSON.stringify(source), before);
});

test('retryRuntimeLoad waits for reconnect on an offline failure', async () => {
  let calls = 0;
  let waited = 0;
  const result = await retryRuntimeLoad({
    runtime: 'ruby',
    url: './ruby-worker.js?v=1',
    waitForOnline: async () => {
      waited += 1;
      return true;
    },
    load: async url => {
      calls += 1;
      if (calls === 1) throw new Error('You are offline');
      assert.equal(url, './ruby-worker.js?v=1&retry=1');
      return {ok: true};
    }
  });
  assert.deepEqual(result, {ok: true});
  assert.equal(waited, 1);
  assert.equal(calls, 2);
});

test('retryRuntimeLoad stops when reconnect does not happen and reports the failure kind', async () => {
  let calls = 0;
  await assert.rejects(
    () => retryRuntimeLoad({
      runtime: 'ruby',
      url: './ruby-worker.js?v=1',
      waitForOnline: async () => false,
      load: async () => {
        calls += 1;
        throw new Error('offline');
      }
    }),
    error => {
      assert.equal(error.runtimeFailure.kind, 'offline');
      assert.equal(error.runtime, 'ruby');
      return true;
    }
  );
  assert.equal(calls, 1);
});

test('retryRuntimeLoad does not retry when attempts is one', async () => {
  let calls = 0;
  await assert.rejects(
    () => retryRuntimeLoad({
      runtime: 'javascript',
      url: './javascript-worker.js?v=1',
      attempts: 1,
      load: async () => {
        calls += 1;
        throw new Error('Failed to fetch');
      }
    }),
    error => {
      assert.equal(error.runtimeFailure.kind, 'blocked-cdn');
      return true;
    }
  );
  assert.equal(calls, 1);
});
