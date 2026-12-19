// Browser client for the local compiler provider.
//
// The static app works without this module's server. A failed probe or a
// missing toolchain returns null so the caller can use the existing remote
// provider without showing a second error.

import {streamLocalTrace} from './trace-stream.js';

const CAPABILITIES_PATH = '/api/execution/capabilities';
const RUN_PATH = '/api/execution/run';
const CAPABILITY_TTL = 60_000;
const CAPABILITY_FAILURE_TTL = 10_000;
const CAPABILITY_TIMEOUT = 1200;
const LOCAL_LANGUAGES = new Set(['rust', 'c', 'cpp', 'go']);

let cachedProviders = null;
let cachedAt = 0;
let cachedFailed = false;
let pendingProviders = null;

function cancelled() {
  return { ok: false, error: 'Cancelled.', output: '', stderr: '' };
}

async function fetchWithTimeout(url, options = {}, timeout = CAPABILITY_TIMEOUT, fetchImpl = fetch) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  const abort = () => controller.abort();
  options.signal?.addEventListener('abort', abort, { once: true });
  try {
    return await fetchImpl(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener('abort', abort);
  }
}

/**
 * A failed probe is cached only briefly. Starting the local server after the
 * page has loaded should work on the next run, not after a full minute.
 */
export async function localExecutionProviders({ signal, fetchImpl = fetch } = {}) {
  const ttl = cachedFailed ? CAPABILITY_FAILURE_TTL : CAPABILITY_TTL;
  if (cachedProviders && Date.now() - cachedAt < ttl) return cachedProviders;
  if (pendingProviders) return pendingProviders;
  pendingProviders = (async () => {
    try {
      const response = await fetchWithTimeout(CAPABILITIES_PATH, {
        headers: { Accept: 'application/json' },
        signal
      }, CAPABILITY_TIMEOUT, fetchImpl);
      if (!response.ok) throw new Error('Local execution is unavailable.');
      const data = await response.json();
      if (!Array.isArray(data?.providers)) throw new Error('Local execution returned an invalid capability list.');
      cachedProviders = data.providers.filter(provider => provider && typeof provider.language === 'string');
      cachedAt = Date.now();
      cachedFailed = false;
      return cachedProviders;
    } catch {
      cachedProviders = [];
      cachedAt = Date.now();
      cachedFailed = true;
      return cachedProviders;
    } finally {
      pendingProviders = null;
    }
  })();
  return pendingProviders;
}

function runMetadata(data) {
  if (!data || typeof data !== 'object') return {};
  return {
    ...(typeof data.cached === 'boolean' ? { cached: data.cached } : {}),
    ...(Number.isFinite(data.compileMs) ? { compileMs: data.compileMs } : {})
  };
}

function normalized(data, language = '') {
  const stderr = String(data?.stderr || '');
  const output = String(data?.output || '');
  const diagnostics = Array.isArray(data?.diagnostics) ? data.diagnostics : [];
  const metadata = runMetadata(data);
  const exitCode = Number.isInteger(data?.exitCode) ? data.exitCode : null;
  if (data?.ok !== true) {
    return {
      ok: false,
      output,
      // Keep both raw fields. The old failure path blanked stderr and replaced
      // the server's error with compiler text, so one of the two was lost.
      stderr,
      error: String(data?.error || ''),
      diagnostics,
      provider: 'local',
      language,
      tool: String(data?.tool || ''),
      phase: data?.phase || '',
      ...(exitCode === null ? {} : { exitCode }),
      ...metadata,
      ...(data?.errorLimited ? { errorLimited: true } : {})
    };
  }
  return {
    ok: true,
    output,
    stderr,
    error: '',
    value: 'Program finished',
    diagnostics,
    provider: 'local',
    language,
    tool: String(data?.tool || ''),
    phase: data?.phase || 'run',
    ...(exitCode === null ? {} : { exitCode }),
    ...metadata,
    ...(data?.outputLimited ? { outputLimited: true } : {})
  };
}

/**
 * Run through the local server when this browser is talking to the local
 * Codefield server and the requested compiler is installed. Returns null when
 * the caller should use its existing provider instead: a static build with no
 * server, an old server without the route, or a toolchain that is missing.
 */
export async function runLocalProgram(language, code, { signal } = {}) {
  if (!LOCAL_LANGUAGES.has(language)) return null;
  const providers = await localExecutionProviders({ signal });
  if (signal?.aborted) return cancelled();
  if (!providers.some(provider => provider.language === language)) return null;

  let response;
  try {
    response = await fetch(RUN_PATH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ language, code }),
      signal
    });
  } catch {
    return signal?.aborted ? cancelled() : null;
  }

  if ([403, 404, 405, 501].includes(response.status)) return null;
  if (response.status >= 500) return null;

  let data;
  try {
    data = await response.json();
  } catch {
    return null;
  }
  if (!data || typeof data !== 'object') return null;
  if (data.unavailable) return null;
  if (!response.ok) return normalized({...data, ok: false}, language);
  // A response the client cannot read is treated like a missing route, so the
  // remote provider still gets a chance to run the program.
  if (typeof data.ok !== 'boolean') return null;
  return normalized(data, language);
}

/**
 * Stream Go/Rust trace diffs from the local companion. Returns null when the
 * local server, toolchain or streaming route is missing so callers can fall
 * back to the non-streaming provider without a second error.
 */
export async function runLocalTraceStream({language, code, signal, onEvent, painter, fetchImpl = fetch, endpoint} = {}) {
  if (!LOCAL_LANGUAGES.has(language)) return null;
  const providers = await localExecutionProviders({signal, fetchImpl});
  if (signal?.aborted) {
    return {ok: false, cancelled: true, error: 'Cancelled.', events: [], diffs: [], compile: null, stats: {diffs: 0, firstPaintMs: null, maxPaintMs: 0, compileMs: 0}};
  }
  if (!providers.some(provider => provider.language === language)) return null;
  const result = await streamLocalTrace({language, code, signal, fetchImpl, endpoint, onEvent, painter});
  if (result.unavailable) return null;
  return result;
}
