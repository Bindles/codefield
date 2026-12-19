// One Continue link and first-use start choices for the Playground (S01).
//
// The small legacy fallback paints immediately from the old practice key.
// The full start/continue model loads on demand, so existing users pay no
// startup cost for the learner ledger or flow context modules.

const link = document.querySelector('#resume-practice');
function readStorage(name) {
  try { return globalThis[name] || null; } catch { return null; }
}
function readItem(storage, key) {
  try { return storage?.getItem?.(key) || ''; } catch { return ''; }
}

function startHost(doc = document) {
  return doc.querySelector('#start-flow-host');
}

function activateHost(host, startFlow) {
  if (!host) return false;
  if (startFlow) {
    host.dataset.startFlow = '1';
    host.setAttribute('role', 'region');
    host.setAttribute('aria-label', 'Start here');
  } else {
    delete host.dataset.startFlow;
    host.setAttribute('role', 'navigation');
    host.setAttribute('aria-label', 'Continue where you left off');
  }
  host.hidden = false;
  return true;
}

function showContinue(href, text) {
  if (!link) return false;
  link.href = href;
  link.textContent = text;
  link.hidden = false;
  const host = startHost();
  if (!host) return false;
  host.replaceChildren(link);
  activateHost(host, false);
  return true;
}

try {
  const storage = readStorage('localStorage');
  const last = JSON.parse(readItem(storage, 'codefield.practice.last.v1') || 'null');
  if (link && last?.slug && /^[a-z0-9-]+$/i.test(last.slug)) {
    const href = './problems-v2.html?p=' + encodeURIComponent(last.slug) + (last.stage === 'code' ? '&mode=problem' : '');
    showContinue(href, 'Resume ' + (last.title || 'last problem') + ' →');
  }
} catch {}

function hasLegacyWork(storage) {
  if (readItem(storage, 'codefield.practice.last.v1')) return true;
  for (const key of ['codefield.first-problem.v1', 'codefield.practice.v1']) {
    const raw = readItem(storage, key);
    if (raw && raw !== '{}' && raw !== '[]') return true;
  }
  const raw = readItem(storage, 'codefield.learn.v1');
  if (!raw || raw === '{}') return false;
  try {
    const data = JSON.parse(raw);
    return Boolean(
      Object.keys(data?.completed || {}).length ||
      Object.keys(data?.drafts || {}).length ||
      Object.keys(data?.retrievals || {}).length ||
      data?.lastId
    );
  } catch {
    return false;
  }
}

function mountStartChoices(doc, flow, context, helpers, storage, session) {
  const host = startHost(doc);
  if (!host) return;
  const choices = flow.startChoices.filter(goal => goal.languages.length > 0);
  if (!choices.length) return;
  host.replaceChildren();
  activateHost(host, true);

  const headings = (titleText, noteText) => {
    const title = doc.createElement('strong');
    title.textContent = titleText;
    const note = doc.createElement('span');
    note.textContent = noteText;
    return [title, note];
  };

  const showGoals = () => {
    host.replaceChildren(...headings('Start here', 'Choose what you want to do first.'));
    for (const goal of choices) {
      const button = doc.createElement('button');
      button.type = 'button';
      button.textContent = goal.title;
      button.addEventListener('click', () => showLanguages(goal));
      host.append(button);
    }
  };

  const showLanguages = goal => {
    host.replaceChildren(...headings(goal.title, 'Choose one language.'));
    for (const language of goal.languages) {
      if (!language.href) continue;
      const choice = doc.createElement('a');
      choice.href = language.href;
      choice.textContent = language.label;
      choice.addEventListener('click', () => {
        try {
          helpers.saveStartChoice(storage, {
            goal: goal.id,
            language: language.id,
            context
          }, { sessionStorage: session });
        } catch {}
      });
      host.append(choice);
    }
    const back = doc.createElement('button');
    back.type = 'button';
    back.textContent = '← Back';
    back.addEventListener('click', showGoals);
    host.append(back);
  };

  showGoals();
}

async function enhance() {
  const storage = readStorage('localStorage');
  const session = readStorage('sessionStorage');
  const hasLedger = Boolean(readItem(storage, 'codefield.learner.v1'));
  if (!hasLedger && hasLegacyWork(storage)) return;
  if (!startHost()) return;
  let helpers;
  try {
    helpers = await import('./next-step.js');
  } catch {
    return;
  }
  let context = {};
  try {
    context = helpers.resolveFlowContext({ href: location.href, storage: session }).context;
  } catch {}
  let flow;
  try {
    flow = helpers.pageFlow({
      storage,
      surface: '',
      context,
      href: location.href,
      base: location.href
    });
  } catch {
    return;
  }
  if (flow.firstUse) {
    if (link) link.hidden = true;
    mountStartChoices(document, flow, context, helpers, storage, session);
    return;
  }
  if (link && flow.continue?.href) {
    const title = String(flow.continue.title || 'where you left off').replace(/\s*→\s*$/, '');
    showContinue(
      flow.continue.href,
      flow.continue.kind === 'start' ? title + ' →' : 'Continue: ' + title + ' →'
    );
  }
}

if (typeof document !== 'undefined') void enhance();
