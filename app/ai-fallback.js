// Decide when an answer should come from the free offline coach.
//
// The public free model is best-effort: a rate limit, a blocked origin, a
// timeout or an empty reply must still leave the learner with an answer. A
// keyed provider keeps an authentication error visible so the learner can fix
// the key; the UI still offers the offline coach as a button.
import {hostedCoachProvider} from './hosted-coach.js';

/** Bounded wait for one help request before the built-in answer takes over. */
export const HELP_STALL_TIMEOUT_MS = 18000;
/** Visible source label for an automatic built-in answer. */
export const BUILT_IN_SOURCE_LABEL = 'Offline coach · built-in guidance';
export const LOCAL_SOURCE_LABEL = 'Offline coach · local only';

const AUTH_ERROR = /HTTP 40[13]|rejected the API key|Access denied/i;
const RATE_LIMIT_ERROR = /HTTP 429|usage limit|rate.?limit|too many requests|free service is busy/i;
const TIMEOUT_ERROR = /timed out|timeout|TimeoutError|signal timed out|aborted due to timeout/i;
const NETWORK_ERROR = /failed to fetch|networkerror|load failed|could not reach|connection failed|network request failed|server is unreachable/i;

export function isAuthFailure(error = '') {
  return AUTH_ERROR.test(String(error || ''));
}

export function isRateLimitFailure(error = '') {
  return RATE_LIMIT_ERROR.test(String(error || ''));
}

export function isTimeoutFailure(error = '') {
  return TIMEOUT_ERROR.test(String(error || ''));
}

/**
 * Name one help failure so the UI can explain why the built-in answer appeared.
 * A user stop is never a fallback. `offline: true` is the browser's own offline
 * state, not a failed network request made while online.
 */
export function helpFailureReason({error = '', aborted = false, offline = false} = {}) {
  if (aborted) return 'stopped';
  const text = String(error || '');
  if (offline) return 'offline';
  if (isRateLimitFailure(text)) return 'rate-limit';
  if (isTimeoutFailure(text)) return 'timeout';
  if (isAuthFailure(text)) return 'auth';
  if (NETWORK_ERROR.test(text)) return 'network';
  return 'unavailable';
}

/** One visible sentence that names why the built-in answer appeared. */
export function helpFallbackNotice(reason = 'unavailable') {
  switch (reason) {
    case 'offline': return 'You are offline, so this answer comes from the built-in offline coach.';
    case 'rate-limit': return 'The model is rate-limited right now, so this answer comes from the built-in offline coach.';
    case 'timeout': return 'The model did not answer in time, so this answer comes from the built-in offline coach.';
    case 'network': return 'The model could not be reached, so this answer comes from the built-in offline coach.';
    case 'auth': return 'The model connection needs attention, so this answer comes from the built-in offline coach.';
    case 'stopped': return '';
    default: return 'The model request did not complete, so this answer comes from the built-in offline coach.';
  }
}

/** Short source label for the status region. Never names a setup step. */
export function helpFallbackLabel(reason = 'unavailable') {
  if (reason === 'stopped') return '';
  if (reason === 'local' || reason === 'offline-explicit') return LOCAL_SOURCE_LABEL;
  return BUILT_IN_SOURCE_LABEL;
}

export function shouldFallbackToOffline({provider, aborted = false, answer = '', error = '', offline = false} = {}) {
  if (aborted || provider === 'offline' || String(answer).trim()) return false;
  if (offline) return true;
  // The public model and the server model have no browser key to fix.
  if (provider === 'free' || provider === 'ambient') return true;
  // Only a keyed provider can have an authentication error worth showing.
  if (provider === 'gemini' || provider === 'hosted' || provider === 'custom' || hostedCoachProvider(provider)) {
    return !isAuthFailure(error);
  }
  return true;
}
