// Keep account sync out of the first-paint graph. The module installs the
// account sheet, reads the saved session and wires the sync queue; none of
// that is needed to paint the editor. A draft change or an email-link return
// loads it immediately; otherwise the first idle window does.
let modulePromise = null;
let pendingStart = null;
let scheduled = false;
let started = false;

let retryTimer = 0;

function load() {
  if (!modulePromise) {
    modulePromise = (window.__cfRouteStyles?.ensureLazy?.() || Promise.resolve()).then(() => import('./account-sync.js')).catch(error => {
      modulePromise = null;
      throw error;
    });
  }
  return modulePromise;
}

function start(module) {
  if (started || !pendingStart) return;
  started = true;
  clearTimeout(retryTimer);
  retryTimer = 0;
  const state = pendingStart;
  pendingStart = null;
  module.startPlaygroundSync(state);
}

function begin() {
  if (started) return;
  void load().then(start).catch(() => {
    if (started || !pendingStart || retryTimer) return;
    // A transient chunk failure must not hide the account sheet for the session.
    retryTimer = setTimeout(() => {
      retryTimer = 0;
      schedule();
    }, 3000);
  });
}

function schedule() {
  if (scheduled || started) return;
  scheduled = true;
  const run = () => {
    scheduled = false;
    begin();
  };
  // Account sync is useful, but it is not part of the first interaction. Give
  // the editor a quiet head start; a draft change still starts it at once.
  // requestIdleCallback runs at the next idle gap, not after its timeout, so
  // use an explicit timer to make the delay real.
  const idle = () => setTimeout(run, 5000);
  if (document.readyState === 'complete') idle();
  else addEventListener('load', idle, {once: true});
}

async function ready() {
  const module = await load();
  start(module);
  return module;
}

export function startPlaygroundSync(state) {
  pendingStart = state;
  // A magic-link return must be consumed before the user does anything else.
  if (/access_token|refresh_token|error_description/.test(location.hash)) {
    begin();
    return;
  }
  schedule();
}

export async function playgroundDraftChanged(...args) {
  try {
    const module = await ready();
    module.playgroundDraftChanged(...args);
  } catch {}
}

export async function playgroundVersionsChanged(...args) {
  try {
    const module = await ready();
    module.playgroundVersionsChanged(...args);
  } catch {}
}
