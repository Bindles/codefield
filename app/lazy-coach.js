// Load the coach panel only when a learner asks for it. The page keeps the
// same public API, so notebook prompts, tutor buttons and keyboard shortcuts
// still work; the first request pays the module cost.
import {whenIdleAfterPaint} from './first-intent.js';

let nudgeScheduled = false;
function scheduleFreeAiNudge() {
  if (nudgeScheduled) return;
  nudgeScheduled = true;
  whenIdleAfterPaint(() => {
    (window.__cfRouteStyles?.ensureLazy?.() || Promise.resolve())
      .then(() => import('./free-ai-nudge.js'))
      .then(module => module.mountFreeAiNudge())
      .catch(() => { nudgeScheduled = false; });
  });
}

export function lazyCoach(options = {}) {
  // Several pages mount the coach from more than one module (brain, section
  // coach, learn, practice). The public facade exposes configure(), and an
  // initializing facade exposes ready(), so both routes reuse the one panel
  // instead of mounting a second #coach.
  const existing = window.codefieldCoach;
  if (existing && (typeof existing.configure === 'function' || typeof existing.ready === 'function')) {
    scheduleFreeAiNudge();
    return existing;
  }
  if (options.fallback && document.querySelector('#coach')) return window.codefieldCoach;
  let configuration=options;
  let real = null;
  let loading = null;
  const toggle = document.querySelector('#coach-toggle');

  if (toggle && /^(?:✦\s*)?AI coach$/i.test(toggle.textContent.trim())) {
    toggle.textContent = '✦ Brain';
    toggle.title = 'Ask the Brain · Ctrl + J';
  }
  const detach = () => {
    toggle?.removeEventListener('click', onToggle, true);
    document.removeEventListener('keydown', onShortcut, true);
  };
  const load = () => {
    loading ??= import('./ai.js').then(({ initCoach }) => {
      real = initCoach({...options,context:()=>configuration.context?.() || {}});
      detach();
      window.codefieldCoach=api;
      return real;
    }).catch(error => { loading = null; throw error; });
    return loading;
  };

  function onShortcut(event) {
    if (real || !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'j') return;
    event.preventDefault();
    event.stopImmediatePropagation();
    load().then(() => document.dispatchEvent(new KeyboardEvent('keydown', {key: 'j', ctrlKey: event.ctrlKey, metaKey: event.metaKey, bubbles: true}))).catch(() => {});
  }

  function onToggle(event) {
    if (real) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    load().then(() => toggle?.click()).catch(() => {});
  }

  if (toggle) toggle.addEventListener('click', onToggle, true);
  document.addEventListener('keydown', onShortcut, true);

  const api = {
    configure: next => { if(!next.fallback)configuration=next; },
    open: () => load().then(coach => coach?.open()),
    setup: () => load().then(coach => coach?.setup()),
    close: () => real ? real.close() : load().then(coach => coach?.close()),
    isOpen: () => Boolean(real?.isOpen?.()),
    notify: (...args) => load().then(coach => coach?.notify?.(...args)),
    ask: (...args) => load().then(coach => coach?.ask?.(...args)),
    connection: () => real?.connection?.() ?? { provider: 'gemini', model: '', baseUrl: '', apiKey: '', level: 'guided', includeCode: true, think: false },
    setSide: value => real?.setSide?.(value),
    ready: () => load()
  };
  window.codefieldCoach = api;
  // The first-visit free-AI hint needs the facade above, so it can open the
  // coach without waiting for a click on the toggle. It waits for a gesture
  // or a quiet post-paint fallback so it never blocks the first frame.
  scheduleFreeAiNudge();
  // Deep links such as #gemini should open the lazy panel, not leave the
  // learner on a page with a hidden coach. The initialized panel also listens
  // for later hash changes; this covers the first load before it exists.
  if (location.hash === '#gemini') api.open().catch(() => {});
  window.addEventListener('hashchange', () => {
    if (location.hash === '#gemini') api.open().catch(() => {});
  });
  return api;
}
