import { newId } from './portable-id.js';
/** One-shot transfer of a Book Studio listing into the Playground. */

export const BOOK_HANDOFF_PREFIX = 'codefield.book.handoff.';
export const BOOK_HANDOFF_LEGACY_KEY = 'codefield.book.handoff';

function tokenFor() {
  return newId();
}

export function writeBookHandoff(payload, { local, session } = {}) {
  const token = tokenFor();
  const text = JSON.stringify(payload);
  try {
    (local || globalThis.localStorage).setItem(`${BOOK_HANDOFF_PREFIX}${token}`, text);
    try { (session || globalThis.sessionStorage).removeItem(BOOK_HANDOFF_LEGACY_KEY); } catch {}
    return { token, target: '_blank' };
  } catch {}
  try {
    (session || globalThis.sessionStorage).setItem(BOOK_HANDOFF_LEGACY_KEY, text);
    return { token: '', target: '_self' };
  } catch {
    return null;
  }
}

export function readBookHandoff(token, { local, session } = {}) {
  let raw = null;
  if (token) {
    try {
      const store = local || globalThis.localStorage;
      raw = store.getItem(`${BOOK_HANDOFF_PREFIX}${token}`);
      if (raw) store.removeItem(`${BOOK_HANDOFF_PREFIX}${token}`);
    } catch {}
  }
  if (!raw && !token) {
    try {
      const store = session || globalThis.sessionStorage;
      raw = store.getItem(BOOK_HANDOFF_LEGACY_KEY);
      store.removeItem(BOOK_HANDOFF_LEGACY_KEY);
    } catch {}
  }
  if (!raw) return null;
  try {
    const payload = JSON.parse(raw);
    return payload && typeof payload === 'object' ? payload : null;
  } catch {
    return null;
  }
}