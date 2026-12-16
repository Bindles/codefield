// A first-visit hint that the coach already works without a key.
//
// The hint sits in the header flow next to the coach button, so it cannot cover
// the editor. It appears only when the free public model is what the coach
// would open with: no saved choice, online, and no ready server model. Opening
// the coach or pressing the close button remembers the dismissal in this
// browser, so the hint does not return.
import {ambientStatus} from './ai-ambient.js';
import {AI_SETTINGS_KEY, AI_LEGACY_SETTINGS_KEY} from './ai-defaults.js';

const NUDGE_DISMISSED_KEY = 'codefield.ai.nudge.free.v1';

export function shouldShowFreeNudge({dismissed = false, hasSavedChoice = false, online = true, serverReady = false} = {}) {
  return !dismissed && !hasSavedChoice && online && !serverReady;
}

function isDismissed() {
  try {
    return localStorage.getItem(NUDGE_DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

function hasSavedChoice() {
  try {
    return Boolean(localStorage.getItem(AI_SETTINGS_KEY) || localStorage.getItem(AI_LEGACY_SETTINGS_KEY));
  } catch {
    return false;
  }
}

function remember() {
  try {
    localStorage.setItem(NUDGE_DISMISSED_KEY, '1');
  } catch {}
}

let mounting = null;

export function mountFreeAiNudge({status = ambientStatus} = {}) {
  mounting ??= mountOnce(status).catch(() => null);
  return mounting;
}

async function mountOnce(status) {
  if (document.querySelector('.free-ai-nudge')) return null;
  const toggle = document.querySelector('#coach-toggle');
  if (!toggle || !toggle.getClientRects().length) return null;
  if (!shouldShowFreeNudge({dismissed: isDismissed(), hasSavedChoice: hasSavedChoice(), online: navigator.onLine})) return null;

  let serverReady = false;
  try {
    serverReady = Boolean((await status())?.ready);
  } catch {
    serverReady = false;
  }
  // The learner may have saved a choice or dismissed the hint while the status
  // request was in flight.
  if (!shouldShowFreeNudge({dismissed: isDismissed(), hasSavedChoice: hasSavedChoice(), online: navigator.onLine, serverReady})) return null;

  const styles = document.createElement('link');
  styles.rel = 'stylesheet';
  styles.href = new URL('./free-ai-nudge.css?v=20261215-1', import.meta.url).href;
  document.head.append(styles);

  const nudge = document.createElement('aside');
  nudge.className = 'free-ai-nudge';
  nudge.dataset.freeAiNudge = '1';
  nudge.setAttribute('aria-label', 'Free AI tip');
  nudge.innerHTML = '<button type="button" class="free-ai-nudge-open" aria-controls="coach" title="Open the coach. Free, no key."><span class="free-ai-nudge-dot" aria-hidden="true"></span>Free AI ready</button>'
    + '<button type="button" class="free-ai-nudge-dismiss" aria-label="Hide the free AI tip" title="Hide this tip">&times;</button>';

  const remove = () => nudge.remove();
  const close = () => {
    remember();
    remove();
  };

  nudge.querySelector('.free-ai-nudge-open').addEventListener('click', () => {
    close();
    const coach = window.codefieldCoach;
    if (coach && typeof coach.open === 'function') {
      Promise.resolve(coach.open()).catch(() => {});
    } else {
      toggle.click();
    }
  });
  nudge.querySelector('.free-ai-nudge-dismiss').addEventListener('click', close);
  // Using the coach button, the keyboard shortcut or a deep link also makes the
  // tip unnecessary.
  toggle.addEventListener('click', close, {once: true});
  document.addEventListener('codefield:coach-open', close, {once: true});

  toggle.insertAdjacentElement('afterend', nudge);
  return nudge;
}
