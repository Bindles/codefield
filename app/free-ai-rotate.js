// Keyless public AI rotation.
//
// One public service can be slow, rate-limited or out of quota at any time.
// The free provider keeps one list of keyless OpenAI-compatible routes and
// tries them in order: the route that answered last goes first, routes that
// failed recently go last, and every attempt has its own timeout. When every
// route fails the caller falls back to the offline coach or the local guide.
import {ask} from './buffdeck-models.js';
import {FREE_ONLINE_ROUTES} from './free-ai.js';

const FAILURE_COOLDOWN_MS = 60000;
const DEFAULT_ATTEMPT_MS = 12000;
const DEFAULT_TOTAL_MS = 20000;

const state = { preferredId: '', failedAt: new Map() };

export function resetFreeRoutes() {
  state.preferredId = '';
  state.failedAt.clear();
}

/** Routes in the order this request should try them. */
export function freeRouteOrder(now = Date.now()) {
  const cooling = route => now - (state.failedAt.get(route.id) || 0) < FAILURE_COOLDOWN_MS;
  const preferred = FREE_ONLINE_ROUTES.find(route => route.id === state.preferredId && !cooling(route));
  const rest = FREE_ONLINE_ROUTES.filter(route => route !== preferred);
  return [
    ...(preferred ? [preferred] : []),
    ...rest.filter(route => !cooling(route)),
    ...rest.filter(cooling)
  ];
}

function concise(error) {
  return String(error?.message || error || 'unknown error').replace(/\s+/g, ' ').slice(0, 140);
}

/**
 * Ask the keyless public AI routes in turn. Returns the answer and the route
 * and model that produced it. Throws only after every route failed.
 */
export async function askFree(messages, { signal = null, timeoutMs = DEFAULT_ATTEMPT_MS, totalMs = DEFAULT_TOTAL_MS, maxOutputTokens, model } = {}) {
  const started = Date.now();
  const errors = [];
  const selected = FREE_ONLINE_ROUTES.find(route => route.model === model);
  const session = {};
  const order = selected ? [selected] : freeRouteOrder().filter(route => route.id !== 'Qwen');
  for (const route of order) {
    if (signal?.aborted) throw Error('Request timed out or was cancelled.');
    const remaining = totalMs - (Date.now() - started);
    if (remaining < 1500) break;
    try {
      const timer = AbortSignal.timeout(Math.min(timeoutMs, remaining));
      const stop = signal ? AbortSignal.any([timer, signal]) : timer;
      const text = await ask(route.index, messages, stop, session, maxOutputTokens);
      if (!text?.trim()) throw Error('The model returned no text.');
      state.preferredId = route.id;
      state.failedAt.delete(route.id);
      return { text: text.trim(), model: route.model, route };
    } catch (error) {
      if (signal?.aborted) throw error;
      if (session.catalog && !await session.catalog.catch(() => null)) {
        errors.push('Free pricing unavailable');
        break;
      }
      state.failedAt.set(route.id, Date.now());
      if (state.preferredId === route.id) state.preferredId = '';
      errors.push(`${route.label}: ${concise(error)}`);
    }
  }
  throw Error(errors.length
    ? `No free AI service answered. ${errors[0]}${errors.length > 1 ? ` (+${errors.length - 1} more)` : ''}`
    : 'Free AI timed out. Try again.');
}
