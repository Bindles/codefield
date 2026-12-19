// Runtime startup recovery for browser workers (RUN06).
//
// The helpers here are pure so the failure rules can be tested without a
// browser. The Playground and Practice surfaces use them to classify startup
// failures, retry once with a cache-busted worker URL, and keep the learner's
// source untouched while a runtime recovers.

export const RUNTIME_FAILURE_KINDS = Object.freeze([
  'missing-wasm',
  'blocked-cdn',
  'bad-cache',
  'offline',
  'unknown'
]);

const MESSAGES = Object.freeze({
  'missing-wasm': 'The runtime could not load because a WebAssembly file is missing. Rebuild the local runtimes or reconnect, then run again.',
  'blocked-cdn': 'The runtime could not load because the CDN was blocked. Allow the CDN or rebuild the local runtimes, then run again.',
  'bad-cache': 'The runtime could not load a fresh copy because the cache is out of date. Retry to load a new copy.',
  offline: 'The runtime could not load because you are offline. Reconnect and run again; your code is unchanged.',
  unknown: 'The runtime could not load. Run again to retry.'
});

function failureText(errorOrMessage) {
  if (errorOrMessage && typeof errorOrMessage === 'object') {
    return String(errorOrMessage.message ?? errorOrMessage.error ?? errorOrMessage);
  }
  return String(errorOrMessage ?? '');
}

export function classifyRuntimeFailure(errorOrMessage) {
  const text = failureText(errorOrMessage).trim();
  const lower = text.toLowerCase();
  const navigatorOffline = typeof globalThis.navigator !== 'undefined'
    && globalThis.navigator?.onLine === false;

  if (navigatorOffline || /offline|no internet|internet disconnected|err_internet_disconnected|network unavailable|network is unreachable/.test(lower)) {
    return {kind: 'offline', message: MESSAGES.offline, retryable: true};
  }
  if (/cdn|jsdelivr|unpkg|blocked|cors|failed to fetch|networkerror|load failed|net::err|dynamically imported module|import.*failed|http 403|http 5\d\d/.test(lower)) {
    return {kind: 'blocked-cdn', message: MESSAGES['blocked-cdn'], retryable: true};
  }
  if (/bad cache|cached runtime|stale cache|cache|version mismatch|integrity|unexpected token|http 404|http 410|404 not found|410 gone|module not found|file not found|worker not found|old worker|chunk load|failed to load module script/.test(lower)) {
    return {kind: 'bad-cache', message: MESSAGES['bad-cache'], retryable: true};
  }
  if (/wasm|webassembly|pyodide\.asm|ruby\+stdlib|magic word|compileerror|missing.*runtime|runtime asset/.test(lower)) {
    return {kind: 'missing-wasm', message: MESSAGES['missing-wasm'], retryable: true};
  }
  return {kind: 'unknown', message: MESSAGES.unknown, retryable: true};
}

// Add a retry query parameter without dropping an existing version query or
// hash fragment. Attempt 0 keeps the original URL.
export function runtimeAssetUrl(url, attempt) {
  const text = String(url ?? '');
  if (!text) return text;
  const number = Number(attempt);
  if (!Number.isFinite(number) || number <= 0) return text;
  const hashAt = text.indexOf('#');
  const hash = hashAt >= 0 ? text.slice(hashAt) : '';
  const base = hashAt >= 0 ? text.slice(0, hashAt) : text;
  const queryAt = base.indexOf('?');
  const path = queryAt >= 0 ? base.slice(0, queryAt) : base;
  const query = queryAt >= 0 ? base.slice(queryAt + 1) : '';
  const params = new URLSearchParams(query);
  params.set('retry', String(Math.floor(number)));
  return `${path}?${params.toString()}${hash}`;
}

export function createRuntimeRecovery({now = () => Date.now(), waitForOnline} = {}) {
  const failures = new Map();
  let online = typeof globalThis.navigator === 'undefined' || globalThis.navigator.onLine !== false;
  const wait = typeof waitForOnline === 'function' ? waitForOnline : null;

  function recordFailure({runtime = 'runtime', url = '', error} = {}) {
    const failure = classifyRuntimeFailure(error);
    const previous = failures.get(runtime);
    const entry = {
      runtime,
      url: String(url || ''),
      kind: failure.kind,
      message: failure.message,
      retryable: failure.retryable,
      attempts: (previous?.attempts || 0) + 1,
      failedAt: now(),
      online: failure.kind === 'offline' ? false : online,
      detail: failureText(error).slice(0, 500)
    };
    if (failure.kind === 'offline') online = false;
    failures.set(runtime, entry);
    return {...entry};
  }

  function planRetry(runtime) {
    const entry = failures.get(runtime);
    if (!entry || !entry.retryable) return null;
    return {
      runtime: entry.runtime,
      url: runtimeAssetUrl(entry.url, entry.attempts),
      attempt: entry.attempts,
      kind: entry.kind,
      message: entry.message,
      retryable: true,
      waitForOnline: entry.kind === 'offline' && !online && Boolean(wait)
    };
  }

  function markOnline() {
    online = true;
    const plans = [];
    for (const [runtime, entry] of failures) {
      if (entry.kind !== 'offline') continue;
      entry.online = true;
      const plan = planRetry(runtime);
      if (plan) plans.push(plan);
    }
    return plans;
  }

  function clear(runtime) {
    if (runtime === undefined) failures.clear();
    else failures.delete(runtime);
  }

  function state() {
    return {
      online,
      failures: [...failures.values()].map(entry => ({...entry}))
    };
  }

  return {recordFailure, planRetry, markOnline, clear, state};
}

// Try a runtime load once, then retry once with a cache-busted URL for
// retryable failures. The caller owns the source; this function never mutates
// editor state.
export async function retryRuntimeLoad({
  runtime = 'runtime',
  url = '',
  load,
  attempts = 2,
  onRetry,
  waitForOnline,
  recovery
} = {}) {
  if (typeof load !== 'function') throw new TypeError('retryRuntimeLoad needs a load function.');
  const maxAttempts = Math.max(1, Math.floor(Number(attempts) || 1));
  let lastError = null;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const target = attempt === 0 ? url : runtimeAssetUrl(url, attempt);
    try {
      return await load(target, attempt);
    } catch (error) {
      lastError = error;
      const failure = classifyRuntimeFailure(error);
      if (recovery?.recordFailure) recovery.recordFailure({runtime, url: target, error});
      const canRetry = failure.retryable && attempt + 1 < maxAttempts;
      if (!canRetry) {
        const wrapped = error instanceof Error ? error : new Error(failureText(error));
        wrapped.runtimeFailure = failure;
        wrapped.runtime = runtime;
        wrapped.runtimeUrl = target;
        throw wrapped;
      }
      if (failure.kind === 'offline' && typeof waitForOnline === 'function') {
        let online = false;
        try {
          online = await waitForOnline();
        } catch {
          online = false;
        }
        if (online === false) {
          const wrapped = error instanceof Error ? error : new Error(failureText(error));
          wrapped.runtimeFailure = failure;
          wrapped.runtime = runtime;
          wrapped.runtimeUrl = target;
          throw wrapped;
        }
      }
      if (typeof onRetry === 'function') {
        onRetry({
          runtime,
          attempt: attempt + 1,
          url: runtimeAssetUrl(url, attempt + 1),
          kind: failure.kind,
          message: failure.message
        });
      }
    }
  }

  throw lastError;
}
