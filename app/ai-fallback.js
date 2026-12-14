// Decide when an answer should come from the free offline coach.
//
// The public free model is best-effort: a rate limit, a blocked origin, a
// timeout or an empty reply must still leave the learner with an answer. A
// keyed provider keeps an authentication error visible so the learner can fix
// the key; the UI still offers the offline coach as a button.
export function shouldFallbackToOffline({provider, aborted = false, answer = '', error = ''} = {}) {
  if (aborted || provider === 'offline' || String(answer).trim()) return false;
  // The public model and the server model have no browser key to fix.
  if (provider === 'free' || provider === 'ambient') return true;
  // Only a keyed provider can have an authentication error worth showing.
  if (provider === 'gemini' || provider === 'hosted' || provider === 'custom') {
    const text = String(error);
    return !/HTTP 40[13]/.test(text) && !/rejected the API key|Access denied/i.test(text);
  }
  return true;
}
