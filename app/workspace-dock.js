// Shared Help, Run, Results and Terminal dock for the Learn, Practice and
// Playground workspaces. Each page provides an empty [data-ws-dock] host; this
// module renders the same controls, loads Brain and the Terminal on first use,
// and owns the shared keyboard shortcuts.

let brainPromise = null;
export function loadBrain() {
  if (!brainPromise) brainPromise = import('./brain.js').catch(error => { brainPromise = null; throw error; });
  return brainPromise;
}

let shellPromise = null;
export function loadShell() {
  shellPromise ??= import('./code-terminal.js').then(module => module.mountTerminal()).catch(error => {
    shellPromise = null;
    throw error;
  });
  return shellPromise;
}

const DOCK_LABEL = 'Workspace tools';
let shortcutsBound = false;

// One order, one set of names and icons on every workspace.
export const DOCK_ACTIONS = Object.freeze([
  Object.freeze({action: 'help', glyph: '✦', label: 'Help', title: 'Help · Alt + /', ariaLabel: 'Help', className: 'ws-dock-help'}),
  Object.freeze({action: 'run', glyph: '▶', label: 'Run', title: 'Run · Ctrl + Enter', ariaLabel: 'Run', className: 'ws-dock-run'}),
  Object.freeze({action: 'results', glyph: '▤', label: 'Results', title: 'Show output and results', ariaLabel: 'Results', className: 'ws-dock-results'}),
  Object.freeze({action: 'terminal', glyph: '>_', label: 'Terminal', title: 'Terminal · Ctrl + `', ariaLabel: 'Terminal', className: 'ws-dock-terminal'})
]);

function createButton(spec) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'ws-dock-button ' + spec.className;
  button.dataset.wsDockAction = spec.action;
  button.title = spec.title;
  button.setAttribute('aria-label', spec.ariaLabel);
  const icon = document.createElement('span');
  icon.className = `ws-dock-glyph ws-dock-glyph-${spec.action}`;
  icon.setAttribute('aria-hidden', 'true');
  icon.textContent = spec.glyph;
  const text = document.createElement('span');
  text.className = 'ws-dock-text';
  text.textContent = spec.label;
  button.append(icon, text);
  return button;
}

function visible(element) {
  if (!element || !element.isConnected || element.hidden) return false;
  const rect = element.getBoundingClientRect();
  const style = getComputedStyle(element);
  return rect.width > 1 && rect.height > 1 && style.display !== 'none' && style.visibility !== 'hidden';
}

function fallbackRunTarget() {
  const selectors = '#run, #test-run, [data-ws-action="run"], [data-core-run], .checkpoint-actions .run';
  const candidates = [...document.querySelectorAll(selectors)];
  return candidates.find(button => visible(button) && !button.disabled)
    || candidates.find(button => button.isConnected && !button.disabled)
    || null;
}

function fallbackResultsTarget() {
  const selectors = '[data-ws-action="results"], .learning-output, .practice-result-rail, .output-panel:not([hidden]), .live-preview:not([hidden])';
  return [...document.querySelectorAll(selectors)].find(visible) || null;
}

async function performPageAction(action, button) {
  if (button.getAttribute('aria-busy') === 'true') return;
  button.setAttribute('aria-busy', 'true');
  let handled = false;
  try {
    const api = window.codefieldWorkspaceActions;
    if (api && typeof api[action] === 'function') {
      handled = (await api[action]()) !== false;
    }
    if (!handled && action === 'run') {
      const target = fallbackRunTarget();
      if (target) {
        target.click();
        handled = true;
      }
    }
    if (!handled && action === 'results') {
      const target = fallbackResultsTarget();
      if (target) {
        target.scrollIntoView({block: 'nearest', inline: 'nearest', behavior: 'instant'});
        handled = true;
      }
    }
    button.dataset.state = handled ? 'done' : 'unavailable';
    setTimeout(() => {
      if (button.dataset.state === 'done' || button.dataset.state === 'unavailable') delete button.dataset.state;
    }, 1200);
  } catch {
    button.dataset.state = 'error';
  } finally {
    button.removeAttribute('aria-busy');
  }
}

function mountDock(host) {
  if (host.dataset.wsDockReady === '1') return;
  host.dataset.wsDockReady = '1';
  host.classList.add('ws-dock');

  const label = document.createElement('span');
  label.className = 'ws-dock-label';
  label.textContent = DOCK_LABEL;

  const actions = document.createElement('div');
  actions.className = 'ws-dock-actions';

  const buttons = new Map(DOCK_ACTIONS.map(spec => [spec.action, createButton(spec)]));
  const help = buttons.get('help');
  const run = buttons.get('run');
  const results = buttons.get('results');
  const terminal = buttons.get('terminal');

  help.setAttribute('aria-haspopup', 'dialog');
  terminal.setAttribute('aria-controls', 'cf-terminal');
  terminal.setAttribute('aria-expanded', 'false');
  actions.append(...buttons.values());

  help.addEventListener('click', async () => {
    if (help.getAttribute('aria-busy') === 'true') return;
    help.setAttribute('aria-busy', 'true');
    try {
      await loadBrain();
      delete help.dataset.state;
      help.setAttribute('aria-label', 'Help');
      help.querySelector('.ws-dock-text').textContent = 'Help';
      help.title = 'Help · Alt + /';
      window.codefieldBrain.open();
    } catch {
      help.dataset.state = 'error';
      help.setAttribute('aria-label', 'Retry Brain');
      help.querySelector('.ws-dock-text').textContent = 'Retry Brain';
      help.title = 'Brain tools could not load. Select to retry.';
    } finally {
      help.removeAttribute('aria-busy');
    }
  });

  run.addEventListener('click', () => { void performPageAction('run', run); });
  results.addEventListener('click', () => { void performPageAction('results', results); });

  terminal.addEventListener('click', async () => {
    if (terminal.getAttribute('aria-busy') === 'true') return;
    terminal.setAttribute('aria-busy', 'true');
    try {
      // On the Playground the shell lives in Code insights. The Playground
      // editor owner leaves Write if needed, hydrates the panel and opens the
      // Terminal tab instead of a second floating shell.
      if (document.body.classList.contains('playground-page')) {
        const openPlaygroundTerminal = window.__codefieldOpenPlaygroundTerminal;
        if (typeof openPlaygroundTerminal !== 'function' || !(await openPlaygroundTerminal())) {
          throw new Error('Playground terminal is not ready.');
        }
        return;
      }
      const api = await loadShell();
      api.toggle();
    } catch {
      terminal.title = 'Terminal could not start. Reload the page and try again.';
    } finally {
      terminal.removeAttribute('aria-busy');
    }
  });

  host.replaceChildren(label, actions);
}

export function mountWorkspaceDock() {
  const hosts = [...document.querySelectorAll('[data-ws-dock]')];
  if (!hosts.length) return false;
  document.body.classList.add('has-ws-dock');
  for (const host of hosts) mountDock(host);
  if (!shortcutsBound) {
    shortcutsBound = true;
    document.addEventListener('keydown', event => {
      if (event.repeat || event.altKey || event.shiftKey) return;
      if (!(event.ctrlKey || event.metaKey)) return;
      if (event.key !== '`' && event.code !== 'Backquote') return;
      event.preventDefault();
      document.querySelector('[data-ws-dock-action="terminal"]')?.click();
    });
    document.addEventListener('keydown', event => {
      if (window.codefieldBrain || !event.altKey || event.key !== '/') return;
      event.preventDefault();
      document.querySelector('[data-ws-dock-action="help"]')?.click();
    });
  }
  return true;
}
