import {createEditor} from './workspace-editor.js';
import {inferVariables} from '../src/inference.js';
import {runProgram, tokenizers} from './languages.js';
import {renderRunOutput} from './run-output.js';
import {normalizeDisplayConfig, readDisplayConfig, writeDisplayConfig} from './display-config.js';
import {bootstrapRemoteSession, connectRemoteEvents, joinRemoteSession, readPairing, sendRemoteMessage} from './display-remote.js';
import {applySavedPalette} from './theme-editor.js';

const pairing = readPairing();
const token = location.hash.slice(1);
document.title = 'Codefield second display ' + token;
const main = document.querySelector('#companion-main');
const result = document.querySelector('#result');
const variables = document.querySelector('#variables');
const connection = document.querySelector('#connection');
const connectionText = connection.querySelector('span');
const runState = document.querySelector('#run-state');
const runNote = document.querySelector('#run-note');
const runTime = document.querySelector('#run-time');
const codeMeta = document.querySelector('#code-meta');
const tabs = [...document.querySelectorAll('#surface-tabs button')];
const focusMain = document.querySelector('#focus-main');
const closeDisplay = document.querySelector('#close-display');
const dragHandle = document.querySelector('#drag-handle');

let editor, language = 'javascript', timer, controller, sequence = 0;
let config = readDisplayConfig();
let surface = config.surface;
let openerAlive = Boolean(window.opener && !window.opener.closed);
let linked = openerAlive;
let runStarted = 0;
let remoteSession = null;
let remoteSource = null;
let remoteCheckTimer = 0;
let remoteCheckPending = false;
let hostGoneTimer = 0;
const remoteMode = Boolean(pairing.code || pairing.sessionId);

const LANGUAGE_NAMES = {
  javascript: 'JavaScript',
  typescript: 'TypeScript',
  python: 'Python',
  ruby: 'Ruby',
  rust: 'Rust',
  c: 'C',
  cpp: 'C++',
  csharp: 'C#',
  java: 'Java',
  go: 'Go',
  elixir: 'Elixir',
  crystal: 'Crystal'
};

const COMPILED = new Set(['rust', 'c', 'go', 'cpp', 'csharp', 'java', 'crystal']);

function setConnection(text, tone = '') {
  const nextTone = tone || '';
  if (connectionText.textContent === text && (connection.dataset.tone || '') === nextTone) return;
  connectionText.textContent = text;
  if (nextTone) connection.dataset.tone = nextTone;
  else delete connection.dataset.tone;
}

function applyLook() {
  try {
    applySavedPalette();
  } catch {}
}

function sendRemote(message, {keepalive = false} = {}) {
  if (!remoteSession) return false;
  sendRemoteMessage(remoteSession.id, remoteSession.guestToken, message, {keepalive}).catch(() => {});
  return true;
}

function sendEdit(code) {
  if (remoteSession) {
    sendRemote({type: 'codefield-edit', language, code});
    return;
  }
  if (!openerAlive) return;
  try {
    window.opener.postMessage({type: 'codefield-edit', token, language, code}, location.origin);
  } catch {}
}

function saveDraft() {
  if (!editor) return;
  try {
    localStorage.setItem('codefield.floating.draft', JSON.stringify({language, code: editor.getValue()}));
  } catch {}
}

function renderMap() {
  variables.replaceChildren();
  if (!editor) return;
  const code = editor.getValue();
  const rows = [...inferVariables(code, editor.getCaret(), language)];
  if (!rows.length) {
    const empty = document.createElement('span');
    empty.className = 'map-empty';
    empty.textContent = 'Values appear as you write.';
    variables.append(empty);
    return;
  }
  for (const [name, type] of rows.slice(0, 40)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = name + ' · ' + type;
    button.title = 'Select assignment for ' + name;
    button.onclick = () => {
      const match = new RegExp('\\b' + name + '\\b(?=\\s*(?::[^=]+)?=)').exec(editor.getValue());
      if (!match) return;
      editor.focus();
      editor.selectRange(match.index, match.index + name.length);
    };
    variables.append(button);
  }
}

function surfaceHasResult() {
  return surface === 'split' || surface === 'result';
}

function queueRun() {
  clearTimeout(timer);
  controller?.abort();
  const version = ++sequence;
  if (!editor) return;
  if (!surfaceHasResult()) {
    result.textContent = 'This window is showing code only.';
    result.dataset.tone = '';
    runState.textContent = 'Code only';
    runState.dataset.tone = '';
    runNote.textContent = 'Switch to Split or Result to run this code';
    runTime.textContent = '';
    return;
  }
  const code = editor.getValue();
  if (!code.trim()) {
    result.textContent = 'Write some code to see a result.';
    result.dataset.tone = '';
    runState.textContent = 'Waiting';
    runState.dataset.tone = '';
    runNote.textContent = 'Runs here after you pause';
    runTime.textContent = '';
    return;
  }
  result.textContent = COMPILED.has(language) ? 'Waiting for the language service…' : 'Running in this window…';
  result.dataset.tone = 'busy';
  runState.textContent = 'Waiting…';
  runState.dataset.tone = 'busy';
  runNote.textContent = COMPILED.has(language) ? 'Local compiler when available' : 'Runs here after pause';
  runTime.textContent = '';
  timer = setTimeout(async () => {
    controller = new AbortController();
    runStarted = performance.now();
    result.textContent = COMPILED.has(language) ? 'Compiling…' : 'Running…';
    runState.textContent = COMPILED.has(language) ? 'Compiling…' : 'Running…';
    const output = await runProgram(language, code, {signal: controller.signal});
    if (version !== sequence) return;
    const elapsed = Math.round(performance.now() - runStarted);
    renderRunOutput(result, output, {language, onBaseline: baseline => {
      if (baseline?.line) editor?.showErrorLine?.(baseline.line);
    }});
    if (output.ok) editor?.clearErrorLine?.();
    result.dataset.tone = output.ok ? 'ok' : 'error';
    result.scrollTop = result.scrollHeight;
    runState.textContent = output.ok ? 'Finished' : (output.error === 'Cancelled.' ? 'Cancelled' : 'Error');
    runState.dataset.tone = output.ok ? 'ok' : 'error';
    runTime.textContent = `${elapsed} ms · ${new Date().toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}`;
  }, 900);
}

function applySurface(next, {notify = true, persist = false} = {}) {
  if (!['code', 'split', 'result'].includes(next)) return;
  const changed = surface !== next;
  surface = next;
  main.dataset.surface = next;
  for (const tab of tabs) {
    const selected = tab.dataset.surface === next;
    tab.setAttribute('aria-pressed', String(selected));
  }
  if (next === 'code') {
    clearTimeout(timer);
    controller?.abort();
    sequence += 1;
    runState.textContent = 'Code only';
    runState.dataset.tone = '';
    runNote.textContent = 'Switch to Split or Result to run this code';
    result.textContent = 'This window is showing code only.';
    result.dataset.tone = '';
    runTime.textContent = '';
  } else if (changed) {
    queueRun();
  }
  config = {...config, surface: next};
  if (persist) {
    config = writeDisplayConfig({...readDisplayConfig(), surface: next});
  }
  if (notify) {
    if (remoteSession) {
      sendRemote({type: 'codefield-display-preference', surface: next});
    } else if (openerAlive) {
      try {
        window.opener.postMessage({type: 'codefield-display-preference', token, surface: next}, location.origin);
      } catch {}
    }
  }
}

function mount(nextLanguage, code, {focus = false} = {}) {
  if (!tokenizers[nextLanguage]) return false;
  if (editor && language !== nextLanguage) {
    editor.destroy();
    editor = null;
  }
  language = nextLanguage;
  if (!editor) {
    editor = createEditor('#editor', {
      language,
      surface: 'popout',
      value: code,
      label: language + ' second display editor',
      tokenize: tokenizers[language],
      autoIndent: true,
      onChange(value) {
        saveDraft();
        sendEdit(value);
        renderMap();
        queueRun();
        if (linked) setConnection('Linked · edits sync both ways', 'linked');
      },
      onSelection: renderMap
    });
    applyLook();
  } else if (editor.getValue() !== code) {
    editor.setValue(code);
  }
  codeMeta.textContent = LANGUAGE_NAMES[language] || language;
  renderMap();
  queueRun();
  if (focus) editor.focus();
  return true;
}

/* ---------- workspace and pairing messages ---------- */

function applyDisplayMessage(data) {
  if (!data || typeof data.type !== 'string') return;
  if (data.type === 'codefield-state') {
    clearTimeout(hostGoneTimer);
    hostGoneTimer = 0;
    if (!remoteSession) openerAlive = true;
    linked = true;
    const nextLanguage = tokenizers[data.language] ? data.language : language;
    const code = typeof data.code === 'string' ? data.code : '';
    if (!editor || nextLanguage !== language) {
      if (mount(nextLanguage, code)) setConnection('Linked · edits sync both ways', 'linked');
    } else if (editor.getValue() !== code) {
      editor.setValue(code);
      renderMap();
      queueRun();
      setConnection('Linked · edits sync both ways', 'linked');
    } else {
      setConnection('Linked · edits sync both ways', 'linked');
    }
    focusMain.disabled = false;
    return;
  }
  if (data.type === 'codefield-display-config') {
    clearTimeout(hostGoneTimer);
    hostGoneTimer = 0;
    config = normalizeDisplayConfig(data.config);
    applySurface(config.surface, {notify: false});
    return;
  }
  if (data.type === 'codefield-display-detached') {
    clearTimeout(hostGoneTimer);
    hostGoneTimer = 0;
    linked = false;
    setConnection(remoteSession ? 'Workspace disconnected · your draft is safe' : 'Workspace closed · scratch mode', 'scratch');
    focusMain.disabled = true;
    saveDraft();
    return;
  }
  if (data.type === 'codefield-host-gone') {
    linked = false;
    setConnection('Workspace reconnecting…', 'error');
    armHostGone();
    return;
  }
  if (data.type === 'codefield-session-closed') {
    endRemotePairing();
  }
}

function armHostGone() {
  clearTimeout(hostGoneTimer);
  hostGoneTimer = setTimeout(() => {
    if (remoteSession && !linked) endRemotePairing('Workspace closed · pairing ended');
  }, 120_000);
}

function endRemotePairing(message = 'Pairing ended · this tab can be closed') {
  clearTimeout(remoteCheckTimer);
  clearTimeout(hostGoneTimer);
  remoteCheckTimer = 0;
  hostGoneTimer = 0;
  linked = false;
  remoteSession = null;
  try { remoteSource?.close(); } catch {}
  remoteSource = null;
  document.title = 'Codefield companion · pairing ended';
  setConnection(message, 'error');
  focusMain.disabled = true;
  saveDraft();
}

async function verifyRemoteSession() {
  remoteCheckTimer = 0;
  if (!remoteSession || remoteCheckPending) return;
  const session = remoteSession;
  remoteCheckPending = true;
  const boot = await bootstrapRemoteSession(session.id, session.guestToken);
  remoteCheckPending = false;
  if (!remoteSession || remoteSession.id !== session.id) return;
  if (boot.status === 403 || boot.status === 404) {
    endRemotePairing('Pairing ended · ask the workspace to pair again');
    return;
  }
  if (boot.ok && !linked) setConnection('Paired · waiting for the workspace…');
}

window.addEventListener('message', event => {
  if (event.origin !== location.origin || event.data?.token !== token) return;
  if (event.source !== window.opener) return;
  applyDisplayMessage(event.data);
});

async function joinRemoteDisplay() {
  document.body.classList.add('is-remote');
  focusMain.hidden = true;
  dragHandle.hidden = true;
  closeDisplay.title = 'Leave this display';
  closeDisplay.setAttribute('aria-label', 'Leave this display');
  document.title = 'Codefield companion · paired';
  setConnection('Pairing with the workspace…');
  let joined;
  if (pairing.sessionId && pairing.token) {
    joined = {ok: true, sessionId: pairing.sessionId, guestToken: pairing.token};
  } else {
    joined = await joinRemoteSession(pairing.code);
  }
  if (!joined.ok) {
    setConnection(joined.error || 'That pairing code is not active.', 'error');
    return;
  }
  remoteSession = {id: joined.sessionId, guestToken: joined.guestToken};
  const boot = await bootstrapRemoteSession(remoteSession.id, remoteSession.guestToken);
  if (!boot.ok && (boot.status === 403 || boot.status === 404)) {
    endRemotePairing('Pairing ended · ask the workspace to pair again');
    return;
  }
  if (boot.ok) {
    if (boot.config) {
      config = normalizeDisplayConfig(boot.config);
      applySurface(config.surface, {notify: false});
    }
    if (boot.state) applyDisplayMessage({...boot.state, type: 'codefield-state'});
    if (boot.hostOnline === false) {
      linked = false;
      setConnection('Paired · waiting for the workspace…');
      armHostGone();
    }
  }
  remoteSource = connectRemoteEvents({
    sessionId: remoteSession.id,
    token: remoteSession.guestToken,
    onMessage: data => {
      if (data.type === 'codefield-session') {
        if (!remoteSession) setConnection('Pairing ended', 'error');
        else if (!linked) setConnection('Paired · waiting for the workspace…');
        return;
      }
      applyDisplayMessage(data);
    },
    onOpen: () => {
      if (!remoteSession) return;
      sendRemote({
        type: 'codefield-ready',
        device: navigator.userAgentData?.platform || navigator.platform || 'Another device'
      });
      sendRemote({type: 'codefield-request-state'});
      if (!linked) setConnection('Paired · waiting for the workspace…');
    },
    onError: () => {
      if (!remoteSession) return;
      setConnection('Connection lost · checking the link…', 'error');
      clearTimeout(remoteCheckTimer);
      remoteCheckTimer = setTimeout(verifyRemoteSession, 1200);
    }
  });
  if (!boot.ok) setConnection('Paired · waiting for the workspace…');
}

function leaveRemoteDisplay() {
  const session = remoteSession;
  clearTimeout(remoteCheckTimer);
  clearTimeout(hostGoneTimer);
  remoteCheckTimer = 0;
  hostGoneTimer = 0;
  remoteSession = null;
  linked = false;
  try { remoteSource?.close(); } catch {}
  remoteSource = null;
  if (session) sendRemoteMessage(session.id, session.guestToken, {type: 'codefield-guest-leaving'}, {keepalive: true}).catch(() => {});
  setConnection('Left the display', 'scratch');
  setTimeout(() => { try { window.close(); } catch {} }, 250);
}

/* ---------- controls ---------- */

for (const tab of tabs) {
  tab.addEventListener('click', () => {
    applySurface(tab.dataset.surface, {persist: !linked});
    if (linked) setConnection('Linked · edits sync both ways', 'linked');
  });
  tab.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const index = tabs.indexOf(tab);
    const next = tabs[(index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
    next.focus();
    next.click();
  });
}

focusMain.onclick = () => {
  if (window.opener && !window.opener.closed) {
    window.opener.focus();
    return;
  }
  openerAlive = false;
  setConnection('The main window is closed', 'scratch');
};

closeDisplay.onclick = () => {
  if (remoteSession) {
    leaveRemoteDisplay();
    return;
  }
  window.close();
};

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !event.defaultPrevented) window.close();
});

/* The grip moves the frameless window through the local helper. */
function moveWindow(dx, dy) {
  fetch('/api/floating-window', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({action: 'move', token, dx, dy})
  }).catch(() => {});
}

let drag = null;
dragHandle.addEventListener('pointerdown', event => {
  if (event.button !== 0) return;
  drag = {x: event.screenX, y: event.screenY};
  dragHandle.setPointerCapture(event.pointerId);
  event.preventDefault();
});
dragHandle.addEventListener('pointerup', event => {
  if (!drag) return;
  const dx = Math.round(event.screenX - drag.x);
  const dy = Math.round(event.screenY - drag.y);
  drag = null;
  if (Math.abs(dx) + Math.abs(dy) < 3) return;
  moveWindow(dx, dy);
});
dragHandle.addEventListener('pointercancel', () => { drag = null; });
dragHandle.addEventListener('keydown', event => {
  const step = event.shiftKey ? 48 : 16;
  const dx = event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0;
  const dy = event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0;
  if (dx || dy) {
    event.preventDefault();
    moveWindow(dx, dy);
    return;
  }
  if (event.key !== 'Enter' && event.key !== ' ') return;
  event.preventDefault();
  setConnection(linked ? 'Drag the grip, or use the arrow keys to nudge the window' : 'Drag the grip to move this window', linked ? 'linked' : 'scratch');
});

/* ---------- boot ---------- */

applySurface(surface, {notify: false});
if (remoteMode) {
  mount('javascript', '');
  joinRemoteDisplay();
} else if (openerAlive) {
  setConnection('Waiting for the workspace…');
  try { window.opener.postMessage({type: 'codefield-ready', token}, location.origin); } catch {}
  mount('javascript', '');
} else {
  setConnection('Scratch editor · saved locally', 'scratch');
  focusMain.disabled = true;
  let draft = null;
  try { draft = JSON.parse(localStorage.getItem('codefield.floating.draft')); } catch {}
  if (draft && tokenizers[draft.language] && typeof draft.code === 'string') mount(draft.language, draft.code);
  else mount('javascript', '// Scratch editor for the second display.\n// Open Codefield and use Displays to link your workspace.\n');
}

// The workspace and the companion share localStorage, so appearance changes
// made while both are open reach this window without a reopen.
window.addEventListener('storage', event => {
  if (!event.key || event.key === 'codefield.editor.appearance' || event.key === 'codefield.editor.size') applyLook();
});

window.addEventListener('pagehide', event => {
  if (event.persisted) { saveDraft(); return; }
  clearTimeout(timer);
  clearTimeout(remoteCheckTimer);
  clearTimeout(hostGoneTimer);
  controller?.abort();
  if (remoteSession) {
    try { sendRemoteMessage(remoteSession.id, remoteSession.guestToken, {type: 'codefield-guest-leaving'}, {keepalive: true}); } catch {}
    try { remoteSource?.close(); } catch {}
  }
  saveDraft();
});
