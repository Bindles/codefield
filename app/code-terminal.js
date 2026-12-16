import { copyText } from './clipboard.js';
// The Codefield shell. It is loaded only when the terminal is opened, so it
// stays out of the way until it is needed.
//
// Sessions use the same browser workers as the Playground. JavaScript, Ruby
// and Python keep their values between entries. The shell never evaluates on
// the page itself.

import {memberMethods, methodInsert} from './shared-completion.js';
import {
  commandList,
  commandSuggestions,
  completionParts,
  contextFromWorkspace,
  inputComplete,
  literalType,
  parseTerminalLine,
  promoteTopLevelDeclarations,
  terminalLanguages,
  valueVisual
} from './code-terminal-model.js';

const STORAGE_KEY = 'codefield.terminal.v1';
const WORKER_VERSION = '20261210-shell4';
const RUN_TIMEOUT = 12000;
const BOOT_TIMEOUT = 45000;
const MAX_ENTRIES = 36;
const MAX_HISTORY = 90;
const WORKER_FILE = {
  javascript: './javascript-worker.js',
  ruby: './ruby-worker.js',
  python: './python-worker.js'
};
const COMMON_METHODS = {
  javascript: ['at', 'charAt', 'includes', 'indexOf', 'slice', 'split', 'replace', 'toUpperCase', 'toLowerCase', 'trim', 'map', 'filter', 'reduce', 'forEach', 'join', 'push', 'pop', 'length', 'keys', 'values', 'entries', 'has', 'get', 'set'],
  ruby: ['upcase', 'downcase', 'capitalize', 'strip', 'reverse', 'chars', 'split', 'include?', 'start_with?', 'end_with?', 'map', 'select', 'sum', 'sort', 'uniq', 'each', 'size', 'length', 'keys', 'values', 'merge', 'fetch', 'to_s', 'inspect'],
  python: ['upper', 'lower', 'strip', 'split', 'join', 'replace', 'startswith', 'endswith', 'append', 'extend', 'pop', 'keys', 'values', 'items', 'get', 'sort', 'reverse', 'len', 'sum']
};
const LEGACY_METHODS = new Set(['anchor', 'big', 'blink', 'bold', 'fixed', 'fontcolor', 'fontsize', 'italics', 'link', 'small', 'strike', 'sub', 'substr', 'sup', 'trimLeft', 'trimRight']);
const KEYWORDS = {
  javascript: ['const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'of', 'while', 'class', 'new', 'console', 'JSON', 'Math', 'Promise'],
  ruby: ['def', 'end', 'if', 'elsif', 'else', 'unless', 'while', 'until', 'for', 'do', 'puts', 'print', 'p', 'require', 'class', 'module', 'each', 'map'],
  python: ['def', 'return', 'if', 'elif', 'else', 'for', 'in', 'while', 'import', 'from', 'print', 'class', 'with', 'as']
};

let instance = null;

function readStore() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {};
  } catch {
    return {};
  }
}

function writeStore(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
}

function supported(language) {
  return Object.hasOwn(terminalLanguages, language) ? language : '';
}

function normalizeLanguage(value) {
  const text = String(value || '').toLowerCase();
  if (text === 'js' || text === 'javascript') return 'javascript';
  if (text === 'rb' || text === 'ruby') return 'ruby';
  if (text === 'py' || text === 'python') return 'python';
  return '';
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, Number(value) || min));
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function element(tag, className = '', text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== '') node.textContent = text;
  return node;
}

function iconButton(text, label, className = 'cf-term-btn') {
  const button = element('button', className, text);
  button.type = 'button';
  button.setAttribute('aria-label', label);
  button.title = label;
  return button;
}

function shorten(text, limit) {
  const value = String(text ?? '');
  return value.length > limit ? value.slice(0, limit) + '…' : value;
}

function errorHeadline(text) {
  const value = String(text || '').trim();
  if (!value) return 'The entry did not run.';
  const lines = value.split('\n').map(line => line.trim()).filter(Boolean);
  const named = [...lines].reverse().find(line => /^[A-Za-z_]\w*(?:Error|Exception):/.test(line));
  return shorten(named || lines.at(-1) || value, 240);
}

function trimOutput(text, limit = 7000) {
  const value = String(text ?? '').replace(/\s+$/, '');
  return value.length > limit ? value.slice(0, limit) + '\n… output was cut' : value;
}

function displayTime(ms) {
  if (!Number.isFinite(ms)) return '';
  if (ms < 1) return '<1 ms';
  if (ms < 1000) return Math.round(ms) + ' ms';
  return (ms / 1000).toFixed(1) + ' s';
}

function preferredLanguage(saved) {
  let editor = null;
  try {
    editor = window.codefieldEditors?.activeEditor?.();
  } catch {}
  const pageState = editor?.getState?.();
  return supported(editor?.getLanguage?.())
    || supported(pageState?.language)
    || supported(document.querySelector('#language')?.value)
    || supported(saved?.language)
    || 'javascript';
}

class Session {
  constructor(language, onChange) {
    this.language = language;
    this.onChange = onChange;
    this.worker = null;
    this.ready = false;
    this.state = 'idle';
    this.error = '';
    this.starting = null;
    this.pendingRun = null;
    this.completions = new Map();
    this.completionSeq = 0;
    this.lastVars = [];
  }

  status(state, error = '') {
    this.state = state;
    this.error = error;
    this.onChange?.();
  }

  start() {
    if (this.ready) return Promise.resolve(this);
    if (this.starting) return this.starting;
    this.status('booting');
    this.starting = new Promise((resolve, reject) => {
      this.bootResolve = resolve;
      this.bootReject = reject;
      this.bootTimer = setTimeout(() => {
        const message = 'The runtime did not start. Check your connection, then try again.';
        this.status('error', message);
        this.bootReject?.(new Error(message));
        this.bootReject = null;
      }, BOOT_TIMEOUT);
      try {
        this.worker = new Worker(WORKER_FILE[this.language] + '?v=' + WORKER_VERSION, {type: 'module'});
      } catch (error) {
        this.bootReject?.(new Error(error.message || 'The runtime could not start.'));
        this.bootReject = null;
        this.status('error', error.message || 'The runtime could not start.');
        return;
      }
      this.worker.onmessage = event => this.receive(event.data);
      this.worker.onerror = event => {
        const message = event.message || 'The runtime could not start.';
        if (!this.ready) {
          this.status('error', message);
          this.bootReject?.(new Error(message));
          this.bootReject = null;
        } else {
          this.status('error', message);
          this.failPending(message);
        }
      };
      // Ruby needs an explicit boot; the JavaScript and Python workers post
      // their own ready event after they load.
      if (this.language === 'ruby') this.worker.postMessage({type: 'init'});
    }).finally(() => {
      this.starting = null;
    });
    return this.starting;
  }

  receive(message) {
    if (!message || typeof message !== 'object') return;
    if (message.type === 'ready') {
      clearTimeout(this.bootTimer);
      this.ready = true;
      this.status('ready');
      this.bootResolve?.();
      this.bootResolve = null;
      this.bootReject = null;
      return;
    }
    if (message.type === 'completion') {
      const request = this.completions.get(message.id);
      if (!request) return;
      this.completions.delete(message.id);
      clearTimeout(request.timer);
      request.resolve({
        methods: Array.isArray(message.methods) ? message.methods : [],
        owners: message.owners || {},
        receiverType: message.receiverType || ''
      });
      return;
    }
    if (message.type === 'result') {
      const pending = this.pendingRun;
      if (!pending) return;
      this.pendingRun = null;
      clearTimeout(pending.timer);
      if (this.language === 'javascript' && Array.isArray(message.result?.vars)) {
        this.lastVars = message.result.vars;
      }
      pending.resolve(message.result || {ok: false, error: 'The runtime returned no result.'});
      return;
    }
    if (message.type === 'failure') {
      this.failPending(message.error || 'The runtime stopped.');
    }
  }

  failPending(message) {
    const pending = this.pendingRun;
    if (!pending) return;
    this.pendingRun = null;
    clearTimeout(pending.timer);
    pending.reject(new Error(message));
  }

  async run(code) {
    await this.start();
    if (this.pendingRun) throw new Error('A previous entry is still running.');
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        const pending = this.pendingRun;
        this.pendingRun = null;
        this.dispose();
        pending?.reject(new Error('Stopped after 12 seconds. The session was reset.'));
      }, RUN_TIMEOUT);
      this.pendingRun = {resolve, reject, timer};
      this.worker.postMessage({type: 'run', code, observe: false});
    });
  }

  async complete(receiver, chain, staticType) {
    if (!this.ready) {
      try {
        await Promise.race([this.start(), delay(2200)]);
      } catch {
        return null;
      }
      if (!this.ready) return null;
    }
    const id = ++this.completionSeq;
    return new Promise(resolve => {
      const timer = setTimeout(() => {
        this.completions.delete(id);
        resolve(null);
      }, 2200);
      this.completions.set(id, {resolve, timer});
      this.worker.postMessage({
        type: 'complete',
        id,
        receiver,
        chain,
        staticType: staticType || ''
      });
    });
  }

  dispose() {
    this.ready = false;
    clearTimeout(this.bootTimer);
    this.bootReject?.(new Error('The session was reset.'));
    this.bootReject = null;
    this.bootResolve = null;
    this.state = 'idle';
    this.error = '';
    try {
      this.worker?.terminate();
    } catch {}
    this.worker = null;
    this.pendingRun?.reject?.(new Error('The session was reset.'));
    this.pendingRun = null;
    for (const request of this.completions.values()) {
      clearTimeout(request.timer);
      request.resolve(null);
    }
    this.completions.clear();
    this.status('idle');
  }
}

export function mountTerminal(options = {}) {
  const host = options.host || null;
  if (instance) {
    if (host) instance.api.embed(host);
    return instance.api;
  }

  // Styles are separate from every route bundle. Load them only with the shell.
  if (!document.querySelector('link[data-codefield-terminal]')) {
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = new URL('./code-terminal.css?v=20261210-4', import.meta.url).href;
    style.dataset.codefieldTerminal = '1';
    document.head.append(style);
  }

  const saved = readStore();
  const histories = {javascript: [], ruby: [], python: []};
  for (const language of Object.keys(histories)) {
    const rows = Array.isArray(saved.history?.[language]) ? saved.history[language] : [];
    histories[language] = rows.filter(row => typeof row === 'string' && row.trim()).slice(-MAX_HISTORY);
  }
  const state = {
    live: saved.live === true,
    time: saved.time !== false,
    tall: saved.tall === true,
    height: clamp(saved.height || 390, 270, 900)
  };
  let language = preferredLanguage(saved);
  let live = state.live;
  let showTime = state.time;
  let tall = state.tall;

  let embedded = Boolean(host);
  const panel = element('section', 'cf-term');
  panel.id = 'cf-terminal';
  panel.hidden = !embedded;
  panel.setAttribute('aria-label', 'Codefield terminal');
  panel.setAttribute('role', 'region');
  panel.tabIndex = -1;
  if (embedded) panel.classList.add('is-embedded');
  if (tall) panel.classList.add('is-tall');
  panel.style.setProperty('--cf-term-height', state.height + 'px');
  panel.innerHTML = `
    <div class="cf-term-resize" id="cf-term-resize" title="Drag to resize"></div>
    <header class="cf-term-head">
      <div class="cf-term-brand">
        <span class="cf-term-mark" aria-hidden="true">&gt;_</span>
        <div>
          <div class="cf-term-name"><strong>Codefield shell</strong><span class="cf-term-cherry" title="A little extra">🍒</span></div>
          <div class="cf-term-status" id="cf-term-status" role="status" aria-live="polite">starting</div>
        </div>
      </div>
      <div class="cf-term-tools">
        <label class="cf-term-sr" for="cf-term-lang">Terminal language</label>
        <select class="cf-term-select" id="cf-term-lang"></select>
        <button class="cf-term-btn cf-term-live" id="cf-term-live" type="button" aria-pressed="false" title="Run complete input after a pause"><i aria-hidden="true"></i>Live</button>
        <button class="cf-term-btn cf-term-use" id="cf-term-use" type="button" title="Load the current Playground code"><span class="cf-term-use-long">Use my code</span><span class="cf-term-use-short">Load</span></button>
        <button class="cf-term-btn cf-term-tall" id="cf-term-tall" type="button" aria-label="Tall terminal" title="Tall terminal">⤢</button>
        <button class="cf-term-btn cf-term-clear" id="cf-term-clear" type="button" title="Clear this shell">Clear</button>
        <button class="cf-term-btn cf-term-close" id="cf-term-close" type="button" aria-label="Close terminal" title="Close terminal">×</button>
      </div>
    </header>
    <div class="cf-term-body">
      <div class="cf-term-main">
        <div class="cf-term-log" id="cf-term-log" role="log" aria-label="Terminal output"></div>
        <div class="cf-term-inputwrap">
          <div class="cf-term-complete" id="cf-term-complete" role="listbox" aria-label="Completions" hidden></div>
          <form class="cf-term-form" id="cf-term-form">
            <span class="cf-term-inputprompt" id="cf-term-inputprompt">js ›</span>
            <textarea class="cf-term-input" id="cf-term-input" rows="1" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Terminal input" aria-autocomplete="list" aria-expanded="false" aria-controls="cf-term-complete"></textarea>
            <button class="cf-term-run" id="cf-term-run" type="submit">Run <kbd>↵</kbd></button>
          </form>
          <div class="cf-term-hints">
            <span>Enter run · Shift+Enter line · Tab complete · ↑ history</span>
            <span id="cf-term-note">Runs in this browser</span>
          </div>
        </div>
      </div>
      <aside class="cf-term-lens" id="cf-term-lens" aria-label="Value lens">
        <div class="cf-term-lens-head"><strong>Value lens</strong><span id="cf-term-lens-type">none</span><button class="cf-term-lens-close" id="cf-term-lens-close" type="button" aria-label="Close value lens" title="Close value lens">×</button></div>
        <div class="cf-term-lens-body" id="cf-term-lens-body"></div>
        <div class="cf-term-lens-actions" id="cf-term-lens-actions" hidden></div>
      </aside>
    </div>
    <span class="cf-term-sr" id="cf-term-announce" aria-live="polite"></span>`;
  (host || document.body).append(panel);

  const refs = {
    log: panel.querySelector('#cf-term-log'),
    input: panel.querySelector('#cf-term-input'),
    form: panel.querySelector('#cf-term-form'),
    run: panel.querySelector('#cf-term-run'),
    status: panel.querySelector('#cf-term-status'),
    language: panel.querySelector('#cf-term-lang'),
    live: panel.querySelector('#cf-term-live'),
    use: panel.querySelector('#cf-term-use'),
    tall: panel.querySelector('#cf-term-tall'),
    clear: panel.querySelector('#cf-term-clear'),
    close: panel.querySelector('#cf-term-close'),
    prompt: panel.querySelector('#cf-term-inputprompt'),
    note: panel.querySelector('#cf-term-note'),
    complete: panel.querySelector('#cf-term-complete'),
    lens: panel.querySelector('#cf-term-lens'),
    lensType: panel.querySelector('#cf-term-lens-type'),
    lensClose: panel.querySelector('#cf-term-lens-close'),
    lensBody: panel.querySelector('#cf-term-lens-body'),
    lensActions: panel.querySelector('#cf-term-lens-actions'),
    announce: panel.querySelector('#cf-term-announce'),
    resize: panel.querySelector('#cf-term-resize')
  };

  for (const [id, meta] of Object.entries(terminalLanguages)) {
    refs.language.add(new Option(meta.label, id));
  }
  refs.language.value = language;

  const welcome = element('div', 'cf-term-welcome');
  welcome.innerHTML = `
    <h2>Step inside your code<span aria-hidden="true">.</span></h2>
    <p>Run an expression, peek at the shape of the value, and ask for a method without leaving the page. The session keeps your names.</p>
    <div class="cf-term-quick" id="cf-term-quick"></div>
    <div class="cf-term-welcome-note"><span aria-hidden="true">🍒</span><span><b>A little extra:</b> after a dot, press Tab for methods. The lens turns arrays and hashes into a picture. <span id="cf-term-welcome-lang"></span></span></div>`;
  refs.log.append(welcome);

  const transcripts = {javascript: [], ruby: [], python: []};
  const lastByLanguage = {javascript: null, ruby: null, python: null};
  const sessions = new Map();
  let open = embedded;
  let busy = false;
  let unsupportedNoted = false;
  let inputComposing = false;
  let sequence = 0;
  let liveTimer = null;
  let lastAuto = '';
  let historyIndex = histories[language].length;
  let historyDraft = '';
  let completion = {items: [], index: 0, context: null, seq: 0};
  let lensVisual = null;
  let lensReturnFocus = null;

  function currentSession() {
    if (!sessions.has(language)) {
      sessions.set(language, new Session(language, () => {
        if (language === sessions.get(language)?.language) refreshStatus();
      }));
    }
    return sessions.get(language);
  }

  function refreshStatus(toneOverride = '') {
    const session = sessions.get(language);
    panel.classList.remove('is-ready', 'is-busy', 'is-error');
    if (toneOverride === 'busy' || busy) {
      panel.classList.add('is-busy');
      refs.status.textContent = 'running · ' + terminalLanguages[language].short;
      return;
    }
    if (toneOverride === 'error' || session?.state === 'error') {
      panel.classList.add('is-error');
      refs.status.textContent = session?.error ? shorten(session.error, 90) : 'runtime error';
      return;
    }
    if (session?.state === 'booting') {
      panel.classList.add('is-busy');
      refs.status.textContent = 'loading ' + terminalLanguages[language].label +
        (language === 'ruby' || language === 'python' ? ' · first load can take a moment' : '');
      return;
    }
    if (session?.ready) {
      panel.classList.add('is-ready');
      refs.status.textContent = terminalLanguages[language].short + ' · ready' + (live ? ' · live' : '');
      return;
    }
    refs.status.textContent = terminalLanguages[language].short + ' · run something';
  }

  function syncChrome() {
    refs.language.value = language;
    refs.live.setAttribute('aria-pressed', String(live));
    refs.live.title = live ? 'Live runner is on' : 'Run complete input after a pause';
    refs.tall.setAttribute('aria-pressed', String(tall));
    refs.tall.title = tall ? 'Compact terminal' : 'Tall terminal';
    panel.classList.toggle('is-tall', tall);
    const meta = terminalLanguages[language];
    refs.prompt.textContent = meta.short + ' ›';
    refs.input.placeholder = 'Try ' + meta.example;
    refs.note.textContent = language === 'javascript'
      ? 'Browser session · var keeps a name · _ is last value'
      : language === 'ruby'
        ? 'Browser Ruby · first load downloads the VM · _ is last value'
        : 'Browser Python · first load downloads the runtime · _ is last value';
    welcome.querySelector('#cf-term-welcome-lang').textContent =
      language === 'javascript' ? 'Names made with var stay live.' : 'Definitions stay live until reset.';
    refs.input.setAttribute('aria-expanded', String(!refs.complete.hidden));
    refreshStatus();
  }

  function updateWelcome() {
    const list = welcome.querySelector('#cf-term-quick');
    list.replaceChildren();
    const examples = [
      ['2 + 3', '2 + 3'],
      [terminalLanguages[language].example, terminalLanguages[language].example],
      ['help', 'help'],
      ['Use my code', null]
    ];
    for (const [label, code] of examples) {
      const button = element('button', '', label);
      button.type = 'button';
      button.addEventListener('click', () => {
        if (code === null) {
          useMyCode();
          return;
        }
        refs.input.value = code;
        refs.input.focus();
        autosize();
        execute(code);
      });
      list.append(button);
    }
    welcome.hidden = transcripts[language].length > 0;
  }

  function scrollLog() {
    refs.log.scrollTop = refs.log.scrollHeight;
  }

  function renderMini(visual, entry) {
    const mini = element('div', 'cf-term-mini');
    if (!visual || visual.kind === 'empty') return null;
    if (visual.bars?.length) {
      const spark = element('span', 'cf-term-spark');
      spark.setAttribute('role', 'img');
      spark.setAttribute('aria-label', visual.type + ' bars');
      for (const bar of visual.bars.slice(0, 18)) {
        const item = element('i');
        item.style.height = Math.max(3, Math.round(bar.width * .22)) + 'px';
        if (bar.tone === 'coral') item.classList.add('coral');
        spark.append(item);
      }
      mini.append(spark);
    } else if (visual.kind === 'array' && visual.items?.length) {
      const chips = element('span', 'cf-term-chipline');
      for (const item of visual.items.slice(0, 5)) {
        chips.append(element('span', 'cf-term-ichip' + (item.tone === 'warm' ? ' warm' : item.tone === 'lav' ? ' lav' : ''), item.label));
      }
      mini.append(chips);
    } else if (visual.kind === 'object' && visual.entries?.length) {
      const chips = element('span', 'cf-term-chipline');
      for (const item of visual.entries.slice(0, 4)) {
        chips.append(element('span', 'cf-term-ichip', item.key + ': ' + shorten(item.preview, 24)));
      }
      mini.append(chips);
    } else if (visual.kind === 'string') {
      const words = visual.metrics?.find(item => item.label === 'words')?.value || 0;
      mini.append(element('span', '', visual.size + ' char' + (visual.size === 1 ? '' : 's') + ' · ' + words + ' word' + (words === 1 ? '' : 's')));
    }
    return mini.childNodes.length ? mini : null;
  }

  function resultLine(entry) {
    const result = entry.result;
    const visual = entry.visual;
    const line = element('div', 'cf-term-resultline');
    line.append(element('span', 'arrow', '⇒'));
    const native = entry.language !== 'javascript' && visual && (visual.kind === 'array' || visual.kind === 'object');
    let shown = native && result.value ? result.value : visual?.preview || result.value || '';
    if (visual?.kind === 'string' && shown !== '') shown = '"' + shown + '"';
    if (visual?.kind === 'empty') shown = visual.preview || 'nil';
    line.append(element('span', 'cf-term-value', shorten(shown, 280) || (result.ok ? 'done' : 'stopped')));
    if (visual?.type) line.append(element('span', 'cf-term-type', visual.type));
    if (showTime) line.append(element('span', 'cf-term-ms', displayTime(entry.ms)));
    if (visual && visual.kind !== 'empty') {
      const inspect = element('button', 'cf-term-inspect', 'lens');
      inspect.type = 'button';
      inspect.addEventListener('click', () => showLens(visual, entry, {reveal: true}));
      line.append(inspect);
    }
    return line;
  }

  function renderEntry(entry) {
    const article = element('article', 'cf-term-entry');
    article.dataset.entry = String(entry.id);
    if (entry.kind === 'system') {
      const card = element('div', 'cf-term-system');
      if (entry.title) card.append(element('strong', '', entry.title));
      card.append(document.createTextNode((entry.title ? ' ' : '') + entry.text));
      article.append(card);
      return article;
    }
    if (entry.kind === 'help') {
      article.append(renderHelp());
      return article;
    }
    if (entry.kind === 'history') {
      article.append(renderHistory());
      return article;
    }

    const line = element('div', 'cf-term-line');
    line.append(element('span', 'cf-term-prompt', (terminalLanguages[entry.language] || terminalLanguages.javascript).short + ' ›'));
    const command = element('pre', 'cf-term-command', entry.display || entry.code);
    line.append(command);
    if (entry.auto) {
      const tag = element('span', 'cf-term-tag auto', 'live');
      const tags = element('span', 'cf-term-tags');
      tags.append(tag);
      line.append(tags);
    } else if (entry.kind === 'load') {
      const tag = element('span', 'cf-term-tag load', 'loaded');
      const tags = element('span', 'cf-term-tags');
      tags.append(tag);
      line.append(tags);
    }
    article.append(line);

    if (entry.kind === 'load' && entry.code) {
      const details = element('details');
      const summary = element('summary', '', 'Review the loaded code');
      details.append(summary);
      const pre = element('pre', '', shorten(entry.code, entry.code.length > 6000 ? 6000 : entry.code.length));
      pre.style.cssText = 'margin:6px 0 0;max-height:126px;overflow:auto;color:#8fa7ad;font:10px/1.45 ui-monospace,monospace;white-space:pre-wrap';
      details.append(pre);
      article.append(details);
    }

    if (entry.status === 'running') {
      article.append(element('div', 'cf-term-out', 'running…'));
      return article;
    }
    const result = entry.result || {ok: false, error: 'No result.'};
    const output = [result.output, result.stderr].filter(Boolean).join('\n');
    if (output.trim()) article.append(element('pre', 'cf-term-out', trimOutput(output)));
    if (result.ok) {
      article.append(resultLine(entry));
      const mini = renderMini(entry.visual, entry);
      if (mini) article.append(mini);
    } else {
      const error = element('div', 'cf-term-error');
      error.append(element('strong', '', errorHeadline(result.error)));
      const detail = result.errorInfo?.detail || result.stderr || '';
      if (detail && detail !== result.error) {
        const details = element('details');
        details.append(element('summary', '', 'Details'));
        details.append(element('pre', '', shorten(detail, 3000)));
        error.append(details);
      }
      article.append(error);
    }
    return article;
  }

  function renderHelp() {
    const card = element('div', 'cf-term-system');
    card.append(element('strong', '', 'Shell commands'));
    const rows = element('div');
    rows.style.cssText = 'display:grid;gap:4px;margin-top:7px';
    for (const command of commandList()) {
      const row = element('div');
      row.style.cssText = 'display:flex;gap:8px;align-items:baseline;flex-wrap:wrap';
      const code = element('code', '', command.name + (command.arg ? ' ' + command.arg : ''));
      code.style.cssText = 'color:#c9b8ff;min-width:148px';
      row.append(code, element('span', '', command.hint));
      rows.append(row);
    }
    card.append(rows);
    const keys = element('div');
    keys.style.cssText = 'margin-top:8px;padding-top:7px;border-top:1px dashed #34515a;color:#829da4';
    keys.textContent = 'Enter runs · Shift+Enter adds a line · Tab completes · ↑/↓ history · Ctrl+` closes or opens the shell · Ctrl+L clears.';
    card.append(keys);
    return card;
  }

  function historyCard() {
    const card = element('div', 'cf-term-system');
    card.append(element('strong', '', 'Recent entries'));
    const list = element('div');
    list.style.cssText = 'display:grid;gap:4px;margin-top:7px';
    const rows = histories[language].slice().reverse().slice(0, 10);
    if (!rows.length) {
      list.textContent = 'No history yet. Your entries stay in this browser.';
    } else {
      for (const row of rows) {
        const button = element('button', 'cf-term-inspect', shorten(row.replace(/\s+/g, ' '), 110));
        button.type = 'button';
        button.style.cssText = 'text-align:left;padding:3px 0;color:#b9d9d5;font:10.5px/1.4 ui-monospace,monospace';
        button.addEventListener('click', () => {
          refs.input.value = row;
          refs.input.focus();
          setCaret(row.length);
          autosize();
          closeCompletions();
        });
        list.append(button);
      }
    }
    card.append(list);
    return card;
  }

  function renderTranscript() {
    refs.log.replaceChildren();
    const rows = transcripts[language];
    if (!rows.length) {
      refs.log.append(welcome);
      welcome.hidden = false;
      return;
    }
    refs.log.append(...rows.map(renderEntry));
    refs.log.append(welcome);
    welcome.hidden = true;
    scrollLog();
  }

  function appendEntry(entry) {
    transcripts[entry.language || language].push(entry);
    const rows = transcripts[entry.language || language];
    if (rows.length > MAX_ENTRIES) rows.shift();
    if ((entry.language || language) === language) {
      const current = [...refs.log.querySelectorAll('[data-entry]')];
      if (rows.length === MAX_ENTRIES && current[0]) current[0].remove();
      refs.log.insertBefore(renderEntry(entry), refs.log.lastElementChild);
      welcome.hidden = true;
      scrollLog();
    }
  }

  function replaceEntry(entry) {
    if (entry.language !== language) return;
    const node = refs.log.querySelector('[data-entry="' + entry.id + '"]');
    if (node) {
      const next = renderEntry(entry);
      node.replaceWith(next);
      scrollLog();
    }
  }

  function addSystem(text, title = '') {
    const entry = {id: ++sequence, kind: 'system', language, title, text};
    appendEntry(entry);
    return entry;
  }

  function addHelp() {
    appendEntry({id: ++sequence, kind: 'help', language});
  }

  function addHistory() {
    appendEntry({id: ++sequence, kind: 'history', language});
  }

  function setCaret(position) {
    try {
      refs.input.setSelectionRange(position, position);
    } catch {}
  }

  function autosize() {
    refs.input.style.height = 'auto';
    refs.input.style.height = Math.min(96, Math.max(34, refs.input.scrollHeight)) + 'px';
  }

  function clearInput() {
    refs.input.value = '';
    autosize();
    refs.input.focus();
  }

  function remember(text) {
    const value = String(text || '').trim();
    if (!value) return;
    const rows = histories[language];
    if (rows.at(-1) !== value) rows.push(value);
    if (rows.length > MAX_HISTORY) rows.splice(0, rows.length - MAX_HISTORY);
    historyIndex = rows.length;
    historyDraft = '';
    saveStore();
  }

  function saveStore() {
    writeStore({
      language,
      live,
      time: showTime,
      tall,
      height: parseInt(getComputedStyle(panel).getPropertyValue('--cf-term-height'), 10) || state.height,
      history: histories
    });
  }

  function announce(text) {
    refs.announce.textContent = '';
    setTimeout(() => {
      refs.announce.textContent = text;
    }, 20);
  }

  function closeLens() {
    const returnTo = lensReturnFocus;
    refs.lens.classList.remove('is-open');
    lensReturnFocus = null;
    if (returnTo?.isConnected) returnTo.focus?.();
    else refs.input.focus();
  }

  function showLens(visual, entry = null, {reveal = false} = {}) {
    lensVisual = visual || null;
    if (!visual) {
      if (refs.lens.classList.contains('is-open')) closeLens();
    } else if (reveal && window.matchMedia('(max-width: 900px)').matches) {
      lensReturnFocus = document.activeElement;
      refs.lens.classList.add('is-open');
      refs.lensClose.focus();
    }
    refs.lensBody.replaceChildren();
    refs.lensActions.replaceChildren();
    refs.lensType.textContent = visual?.type || 'none';
    if (!visual) {
      const empty = element('div', 'cf-term-lens-empty');
      empty.append(element('b', '', 'Nothing to inspect yet.'));
      empty.append(document.createTextNode('Run a value, or click “lens” beside a result. Arrays get bars. Hashes get rows.'));
      refs.lensBody.append(empty);
      refs.lensActions.hidden = true;
      return;
    }
    const preview = element('pre', 'cf-term-lens-preview', visual.preview || visual.raw || '');
    refs.lensBody.append(preview);
    if (visual.metrics?.length) {
      const metrics = element('div', 'cf-term-metrics');
      for (const metric of visual.metrics) {
        const chip = element('span', 'cf-term-metric');
        chip.append(document.createTextNode(metric.label + ' '));
        chip.append(element('b', '', String(metric.value)));
        metrics.append(chip);
      }
      refs.lensBody.append(metrics);
    }
    if (visual.bars?.length) {
      const chart = element('div', 'cf-term-lens-bars');
      chart.append(element('span', 'cap', 'shape'));
      chart.setAttribute('role', 'img');
      chart.setAttribute('aria-label', visual.type + ' value bars');
      for (const bar of visual.bars) {
        const row = element('div', 'cf-term-bar');
        row.append(element('span', '', bar.label));
        const fill = element('i');
        fill.style.setProperty('--w', bar.width + '%');
        if (bar.tone === 'coral') fill.classList.add('coral');
        row.append(fill, element('b', '', String(bar.value)));
        chart.append(row);
      }
      refs.lensBody.append(chart);
    }
    if (visual.kind === 'object' && visual.entries?.length) {
      const list = element('div', 'cf-term-lens-list');
      for (const item of visual.entries) {
        const row = element('div', 'row');
        row.append(element('span', '', item.key), element('span', '', item.preview));
        list.append(row);
      }
      if (visual.more) list.append(element('span', 'cf-term-lens-more', 'more keys not shown'));
      refs.lensBody.append(list);
    }
    if (visual.kind === 'array' && visual.items?.length) {
      const list = element('div', 'cf-term-lens-list');
      for (const [index, item] of visual.items.entries()) {
        const row = element('div', 'row');
        row.append(element('span', '', '[' + index + ']'), element('span', '', item.label));
        list.append(row);
      }
      if (visual.more) list.append(element('span', 'cf-term-lens-more', 'more items not shown'));
      refs.lensBody.append(list);
    }
    refs.lensActions.hidden = false;
    const copy = element('button', '', 'Copy value');
    copy.type = 'button';
    copy.addEventListener('click', async () => {
      const source = entry?.language !== 'javascript' && entry?.result?.value
        ? entry.result.value
        : visual.raw || visual.preview || '';
      if (await copyText(source)) {
        copy.textContent = 'Copied';
        setTimeout(() => {
          copy.textContent = 'Copy value';
        }, 1200);
      } else {
        copy.textContent = 'Copy blocked';
      }
    });
    refs.lensActions.append(copy);
  }

  function hideLens() {
    showLens(null);
  }

  function closeCompletions(focus = false) {
    completion.seq += 1;
    completion.items = [];
    completion.index = 0;
    completion.context = null;
    refs.complete.hidden = true;
    refs.complete.replaceChildren();
    refs.input.setAttribute('aria-expanded', 'false');
    refs.input.removeAttribute('aria-activedescendant');
    if (focus) refs.input.focus();
  }

  function completionItemNode(item, index) {
    const button = element('button', 'cf-term-complete-item');
    button.type = 'button';
    button.id = 'cf-term-complete-' + index;
    button.setAttribute('role', 'option');
    button.setAttribute('aria-selected', String(index === completion.index));
    button.append(element('b', '', item.label));
    if (item.detail) button.append(element('em', '', item.detail));
    if (index === completion.index) button.classList.add('is-active');
    button.addEventListener('pointerdown', event => {
      event.preventDefault();
      acceptCompletion(index);
    });
    return button;
  }

  function paintCompletions() {
    if (!completion.items.length) {
      closeCompletions();
      return;
    }
    refs.complete.replaceChildren();
    const head = element('div', 'cf-term-complete-head');
    head.append(element('span', '', completion.context?.receiver ? 'methods · ' + shorten(completion.context.receiver, 38) : 'commands'));
    head.append(element('span', '', completion.items.length + ' found'));
    refs.complete.append(head);
    completion.items.forEach((item, index) => refs.complete.append(completionItemNode(item, index)));
    refs.complete.hidden = false;
    refs.input.setAttribute('aria-expanded', 'true');
    const selected = refs.complete.querySelector('[aria-selected="true"]');
    refs.input.setAttribute('aria-activedescendant', selected?.id || '');
    selected?.scrollIntoView?.({block: 'nearest'});
  }

  function moveCompletion(direction) {
    if (!completion.items.length) return;
    completion.index = (completion.index + direction + completion.items.length) % completion.items.length;
    paintCompletions();
  }

  function acceptCompletion(index = completion.index) {
    const item = completion.items[index];
    const context = completion.context;
    if (!item || !context) return;
    const value = refs.input.value;
    const caret = refs.input.selectionStart;
    let insert = item.insert ?? item.label;
    const after = value.slice(caret);
    if (insert.endsWith('()') && after.startsWith('(')) insert = insert.slice(0, -2);
    if (item.command && item.insert?.endsWith(' ')) insert = item.insert;
    const next = value.slice(0, context.start) + insert + value.slice(caret);
    refs.input.value = next;
    const position = context.start + (item.cursorOffset ?? insert.length);
    closeCompletions();
    setCaret(Math.max(0, Math.min(next.length, position)));
    autosize();
    refs.input.focus();
  }

  function methodRank(label) {
    const common = COMMON_METHODS[language] || [];
    const index = common.indexOf(label);
    return index < 0 ? 1000 : index;
  }

  function localMethods(receiver, prefix) {
    const type = literalType(receiver, language);
    if (!type) return [];
    return memberMethods(language, type)
      .filter(name => name.startsWith(prefix) && name !== 'constructor' && !name.startsWith('__'))
      .filter(name => language !== 'javascript' || !LEGACY_METHODS.has(name))
      .sort((a, b) => methodRank(a) - methodRank(b) || a.localeCompare(b))
      .slice(0, 40)
      .map(name => {
        const call = methodInsert(language, type, name);
        return {
          label: name,
          insert: call?.insert || name,
          cursorOffset: call?.cursorOffset,
          detail: type + ' method',
          receiverType: type
        };
      });
  }

  async function requestCompletions({forceCommands = false} = {}) {
    const context = completionParts(refs.input.value, refs.input.selectionStart);
    const requestId = ++completion.seq;
    if (context.receiver) {
      const type = literalType(context.base, language);
      // A chain needs the runtime's return-type knowledge. Do not offer the
      // base type's methods and pretend they belong to the chain result.
      let items = context.chain.length ? [] : localMethods(context.base, context.prefix);
      if (items.length) {
        completion = {items, index: 0, context, seq: requestId};
        paintCompletions();
      }
      const session = sessions.get(language);
      const runtime = await (session || currentSession()).complete(
        context.base,
        context.chain,
        context.chain.length ? '' : type
      );
      if (requestId !== completion.seq) return;
      const currentContext = completionParts(refs.input.value, refs.input.selectionStart);
      if (currentContext.receiver !== context.receiver || currentContext.prefix !== context.prefix) return;
      if (runtime?.methods?.length) {
        const merged = new Map(items.map(item => [item.label, item]));
        for (const name of runtime.methods) {
          if (!name || !/^[A-Za-z_$?][\w$?]*$/.test(name) || name === 'constructor' || name.startsWith('__')) continue;
          if (language === 'javascript' && LEGACY_METHODS.has(name)) continue;
          if (!name.startsWith(context.prefix)) continue;
          if (merged.has(name)) continue;
          const call = methodInsert(language, runtime.receiverType || type, name);
          merged.set(name, {
            label: name,
            insert: call?.insert || name,
            cursorOffset: call?.cursorOffset,
            detail: (runtime.receiverType || type || 'runtime') + ' method',
            receiverType: runtime.receiverType || type
          });
        }
        items = [...merged.values()].sort((a, b) => methodRank(a.label) - methodRank(b.label) || a.label.localeCompare(b.label)).slice(0, 40);
        completion = {items, index: Math.min(completion.index, Math.max(0, items.length - 1)), context: currentContext, seq: requestId};
        paintCompletions();
      } else if (!items.length) {
        closeCompletions();
      }
      return;
    }
    if (!forceCommands) {
      closeCompletions();
      return;
    }
    const commands = commandSuggestions(context.prefix).map(item => ({
      label: item.label,
      insert: item.insert,
      detail: item.detail,
      command: true
    }));
    const keywords = (KEYWORDS[language] || [])
      .filter(word => word.startsWith(context.prefix))
      .map(word => ({label: word, insert: word + ' ', detail: 'keyword'}));
    const items = [...commands, ...keywords];
    if (!items.length) {
      closeCompletions();
      return;
    }
    completion = {items, index: 0, context, seq: requestId};
    paintCompletions();
  }

  function completionOpen() {
    return !refs.complete.hidden && completion.items.length > 0;
  }

  function historyPrev() {
    const rows = histories[language];
    if (!rows.length) return;
    if (historyIndex >= rows.length) {
      historyDraft = refs.input.value;
      historyIndex = rows.length - 1;
    } else if (historyIndex > 0) {
      historyIndex -= 1;
    }
    refs.input.value = rows[historyIndex];
    setCaret(refs.input.value.length);
    autosize();
  }

  function historyNext() {
    const rows = histories[language];
    if (!rows.length) return;
    if (historyIndex < rows.length - 1) {
      historyIndex += 1;
      refs.input.value = rows[historyIndex];
    } else {
      historyIndex = rows.length;
      refs.input.value = historyDraft;
    }
    setCaret(refs.input.value.length);
    autosize();
  }

  async function ensureSession(target = language, {quiet = false} = {}) {
    const session = sessions.get(target) || (() => {
      const created = new Session(target, () => {
        if (target === language) refreshStatus();
      });
      sessions.set(target, created);
      return created;
    })();
    if (!quiet && target === language) refreshStatus();
    try {
      await session.start();
    } catch (error) {
      if (target === language) refreshStatus('error');
      throw error;
    }
    if (target === language) refreshStatus();
    return session;
  }

  async function runCode(code, {auto = false, display = '', kind = 'code', language: entryLanguage = language} = {}) {
    if (busy) {
      refs.status.textContent = 'still running · wait for the current entry';
      return;
    }
    const trimmed = String(code || '').trim();
    if (!trimmed) return;
    closeCompletions();
    const entry = {
      id: ++sequence,
      kind,
      language: entryLanguage,
      code: trimmed,
      display: display || trimmed,
      auto,
      status: 'running',
      result: null,
      visual: null,
      ms: 0
    };
    busy = true;
    refs.run.disabled = true;
    refs.language.disabled = true;
    appendEntry(entry);
    refreshStatus('busy');
    const started = performance.now();
    let session;
    try {
      session = await ensureSession(entryLanguage, {quiet: true});
      const executed = entryLanguage === 'javascript' && kind !== 'command'
        ? promoteTopLevelDeclarations(trimmed)
        : trimmed;
      const result = await session.run(executed);
      const visual = result.ok && !(result.value === '' && !result.type && !result.visualJson)
        ? valueVisual(
          result.visualJson ? result.visualJson : result.value,
          entryLanguage,
          result.visualType || result.type
        )
        : null;
      entry.result = result;
      entry.visual = visual;
      entry.ms = performance.now() - started;
      entry.status = 'done';
      replaceEntry(entry);
      if (visual) lastByLanguage[entryLanguage] = {visual, entry};
      if (entryLanguage === language) {
        // Statements and prints have no value. Keep the last meaningful lens
        // instead of replacing it with “undefined”.
        if (visual) showLens(visual, entry);
        announce(result.ok ? 'Value ready. ' + (visual?.type || '') : 'Error. ' + shorten(result.error || '', 80));
      }
    } catch (error) {
      entry.result = {
        ok: false,
        error: error.message || 'The entry did not run.',
        errorInfo: {detail: error.stack || ''}
      };
      entry.visual = null;
      entry.ms = performance.now() - started;
      entry.status = 'done';
      replaceEntry(entry);
      if (entryLanguage === language) {
        refreshStatus('error');
        announce('Error. ' + shorten(entry.result.error, 80));
      }
      // A dead session should start fresh next time.
      const failed = sessions.get(entryLanguage);
      if (failed && failed.state === 'error') {
        failed.dispose();
        sessions.delete(entryLanguage);
      }
    } finally {
      busy = false;
      refs.run.disabled = false;
      refs.language.disabled = false;
      if (language === entryLanguage) refreshStatus();
      // The input was cleared when the entry started. Do not clear text typed
      // during a slow run: the live runner gets that next.
      if (live && open) scheduleLive();
    }
  }

  function runtimeSnippet(kind, argument) {
    if (kind === 'methods' && !argument) return '';
    if (kind === 'methods') {
      if (language === 'javascript') return 'Object.getOwnPropertyNames(Object.getPrototypeOf(Object(' + argument + '))).sort()';
      if (language === 'ruby') return '((' + argument + ').methods - Object.instance_methods).sort';
      return 'sorted(name for name in dir(' + argument + ') if not name.startswith("_"))';
    }
    if (kind === 'vars') {
      if (language === 'ruby') return '$codefield_binding.local_variables.reject { |name| name == :_ }.sort.map { |name| [name.to_s, $codefield_binding.local_variable_get(name).inspect] }.to_h';
      if (language === 'python') return 'sorted(name for name in globals() if not name.startswith("_"))';
    }
    return '';
  }

  async function useMyCode({history = true} = {}) {
    if (busy) {
      addSystem('Wait for the current entry to finish, then load your code.', 'One moment.');
      return;
    }
    let code = '';
    let source = 'your Playground';
    let page = '';
    try {
      const editor = window.codefieldEditors?.activeEditor?.();
      const editorState = editor?.getState?.();
      code = editor?.getValue?.() ?? editorState?.code ?? '';
      page = editor?.getLanguage?.() || editorState?.language || '';
    } catch {}
    if (code.trim()) {
      source = 'the Playground';
    } else {
      try {
        const savedWork = JSON.parse(localStorage.getItem('codefield.workspace.v2') || 'null');
        const context = contextFromWorkspace(savedWork);
        if (context) {
          code = context.code;
          page = context.language;
          source = 'your saved Playground';
        }
      } catch {}
    }
    if (!code.trim()) {
      addSystem('I could not find code on this page. Open the Playground, write a program, then click Use my code. You can also paste code here.', 'No code found.');
      return;
    }
    if (!supported(page)) {
      addSystem('The current code is ' + (page || 'an unsupported language') + '. This shell runs JavaScript, Ruby and Python. Switch the Playground language first.', 'Unsupported language.');
      return;
    }
    if (page !== language) setLanguage(page, {announce: false, wake: false});
    if (history) remember('use');
    const lines = code.split(/\r?\n/).length;
    addSystem('Loading ' + lines + ' line' + (lines === 1 ? '' : 's') + ' from ' + source + '.', 'Code loaded.');
    await runCode(code, {
      kind: 'load',
      display: 'load code · ' + lines + ' line' + (lines === 1 ? '' : 's'),
      language: page,
      source
    });
  }

  function clearScreen() {
    transcripts[language] = [];
    hideLens();
    renderTranscript();
    updateWelcome();
  }

  function resetSession() {
    const session = sessions.get(language);
    session?.dispose();
    sessions.delete(language);
    clearScreen();
    lastByLanguage[language] = null;
    refreshStatus();
    refs.input.focus();
    announce('New ' + terminalLanguages[language].label + ' session.');
  }

  async function handleCommand(command) {
    const {name, arg, raw} = command;
    if (name === 'clear') {
      clearScreen();
      refs.input.focus();
      return;
    }
    if (name === 'reset') {
      resetSession();
      return;
    }
    if (name === 'help') {
      addHelp();
      return;
    }
    if (name === 'history') {
      addHistory();
      return;
    }
    if (name === 'time') {
      const value = arg.toLowerCase();
      if (value === 'on') showTime = true;
      else if (value === 'off') showTime = false;
      else showTime = !showTime;
      saveStore();
      addSystem('Timing is now ' + (showTime ? 'visible' : 'hidden') + '.');
      return;
    }
    if (name === 'exit') {
      closeTerminal();
      return;
    }
    if (name === 'lang') {
      const next = normalizeLanguage(arg);
      if (!next) {
        addSystem('Choose js, ruby or python. For example: lang ruby', 'Which language?');
        return;
      }
      setLanguage(next, {announce: false});
      addSystem('Now using ' + terminalLanguages[next].label + '. Each language keeps its own session and history.', 'Language switched.');
      return;
    }
    if (name === 'use') {
      return useMyCode();
    }
    if (name === 'methods') {
      if (!arg.trim()) {
        addSystem('Add an expression. For example: methods "hello" or methods [1, 2].', 'Methods needs a value.');
        return;
      }
      return runCode(runtimeSnippet('methods', arg.trim()), {display: raw, kind: 'command'});
    }
    if (name === 'vars') {
      if (language === 'javascript') {
        const session = sessions.get('javascript');
        const names = session?.lastVars || [];
        addSystem(names.length ? 'Names in this session: ' + names.join(', ') : 'No names yet. Use var or an assignment such as total = 3.', 'Session names');
        return;
      }
      return runCode(runtimeSnippet('vars'), {display: raw, kind: 'command'});
    }
    addSystem('That command is not ready yet.');
  }

  async function execute(text, {auto = false} = {}) {
    const raw = String(text ?? '');
    const trimmed = raw.trim();
    if (!trimmed || busy) {
      if (busy) refreshStatus('busy');
      return;
    }
    closeCompletions();
    const parsed = parseTerminalLine(trimmed);
    if (parsed.kind === 'command') {
      remember(trimmed);
      if (!auto) clearInput();
      await handleCommand(parsed);
      return;
    }
    if (parsed.kind !== 'code') return;
    remember(trimmed);
    lastAuto = auto ? trimmed : '';
    if (!auto) clearInput();
    await runCode(parsed.code, {auto, display: trimmed});
  }

  function scheduleLive() {
    clearTimeout(liveTimer);
    if (!live || inputComposing || busy) return;
    const text = refs.input.value;
    if (!text.trim() || text.length > 5000) return;
    const parsed = parseTerminalLine(text);
    if (parsed.kind !== 'code' || !inputComplete(parsed.code, language)) return;
    if (text.trim() === lastAuto) return;
    liveTimer = setTimeout(() => {
      if (!open || !live || busy || inputComposing) return;
      if (refs.input.value !== text) return;
      execute(text, {auto: true});
    }, 850);
  }

  function toggleLive() {
    live = !live;
    refs.live.setAttribute('aria-pressed', String(live));
    refreshStatus();
    saveStore();
    if (live) {
      addSystem('Live runner is on. A complete entry runs after a short pause.', 'Live runner.');
      scheduleLive();
    } else {
      addSystem('Live runner is off. Press Enter or Run to execute.');
    }
    refs.input.focus();
  }

  function setLanguage(next, {announce = true, wake = true} = {}) {
    const target = supported(next);
    if (!target) return;
    const changed = target !== language;
    language = target;
    refs.language.value = target;
    historyIndex = histories[target].length;
    historyDraft = '';
    closeCompletions();
    syncChrome();
    updateWelcome();
    renderTranscript();
    const last = lastByLanguage[target];
    if (last?.visual) showLens(last.visual, last.entry); else showLens(null);
    saveStore();
    if (wake && open) ensureSession(target).catch(() => {});
    if (announce && changed) {
      addSystem(terminalLanguages[target].label + ' selected. ' + (target === 'ruby' || target === 'python' ? 'The first load may download a runtime.' : 'The browser session is ready.'), 'Language');
    }
    refs.input.focus();
  }

  function openTerminal() {
    if (embedded) {
      open = true;
      panel.hidden = false;
      syncChrome();
      updateWelcome();
      renderTranscript();
      refs.input.focus();
      return;
    }
    if (open) {
      refs.input.focus();
      return;
    }
    open = true;
    panel.hidden = false;
    document.getElementById('cf-term-launch')?.setAttribute('aria-expanded', 'true');
    syncChrome();
    updateWelcome();
    renderTranscript();
    refs.input.focus();
    ensureSession(language).catch(() => {});
    if (!unsupportedNoted) {
      let pageLanguage = '';
      try {
        pageLanguage = window.codefieldEditors?.activeEditor?.()?.getLanguage?.() || '';
      } catch {}
      if (pageLanguage && !supported(pageLanguage)) {
        addSystem('Your Playground is ' + pageLanguage[0].toUpperCase() + pageLanguage.slice(1) + '. This shell runs JavaScript, Ruby and Python, so Use my code cannot run it.', 'Language note');
        unsupportedNoted = true;
      }
    }
    setTimeout(() => refs.input.focus(), 60);
  }

  function closeTerminal({focus = true} = {}) {
    if (embedded || !open) return;
    open = false;
    panel.hidden = true;
    document.getElementById('cf-term-launch')?.setAttribute('aria-expanded', 'false');
    clearTimeout(liveTimer);
    closeCompletions();
    refs.lens.classList.remove('is-open');
    lensReturnFocus = null;
    if (focus && panel.contains(document.activeElement)) document.getElementById('cf-term-launch')?.focus?.();
  }

  function toggleTerminal() {
    if (embedded || !open) {
      openTerminal();
      return;
    }
    closeTerminal();
  }

  function embed(nextHost) {
    if (!nextHost || panel.parentElement === nextHost) return;
    embedded = true;
    open = true;
    panel.hidden = false;
    panel.classList.add('is-embedded');
    nextHost.append(panel);
    syncChrome();
    updateWelcome();
    renderTranscript();
  }

  // Wire the shell.
  refs.form.addEventListener('submit', event => {
    event.preventDefault();
    clearTimeout(liveTimer);
    execute(refs.input.value);
  });
  refs.input.addEventListener('compositionstart', () => {
    inputComposing = true;
  });
  refs.input.addEventListener('compositionend', () => {
    inputComposing = false;
    scheduleLive();
  });
  refs.input.addEventListener('input', () => {
    autosize();
    if (!inputComposing && (refs.input.value.endsWith('.') || completionOpen())) requestCompletions().catch(() => {});
    else if (!completionOpen()) closeCompletions();
    scheduleLive();
  });
  refs.input.addEventListener('keydown', event => {
    if (event.isComposing) return;
    if (event.key === 'Tab') {
      // Keep Shift+Tab as an escape from the input, and let Tab leave an empty
      // input for the Run button. Tab still completes names after a dot.
      if (event.shiftKey) return;
      if (!completionOpen() && !refs.input.value.trim()) return;
      event.preventDefault();
      if (completionOpen()) acceptCompletion();
      else requestCompletions({forceCommands: true}).catch(() => {});
      return;
    }
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      clearTimeout(liveTimer);
      if (completionOpen()) acceptCompletion();
      else execute(refs.input.value);
      return;
    }
    if (event.key === 'ArrowDown' && completionOpen()) {
      event.preventDefault();
      moveCompletion(1);
      return;
    }
    if (event.key === 'ArrowUp' && completionOpen()) {
      event.preventDefault();
      moveCompletion(-1);
      return;
    }
    if (event.key === 'ArrowUp' && !refs.input.value.includes('\n') && (refs.input.selectionStart === 0 || refs.input.value === '')) {
      event.preventDefault();
      historyPrev();
      return;
    }
    if (event.key === 'ArrowDown' && !refs.input.value.includes('\n') && refs.input.selectionStart === refs.input.value.length) {
      event.preventDefault();
      historyNext();
      return;
    }
    if (event.key === 'Escape' && completionOpen()) {
      event.preventDefault();
      event.stopPropagation();
      closeCompletions(true);
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'l') {
      event.preventDefault();
      clearScreen();
      return;
    }
  });
  refs.input.addEventListener('blur', () => {
    // Keep the list alive long enough for a pointer choice.
    setTimeout(() => {
      if (!refs.complete.contains(document.activeElement)) closeCompletions();
    }, 120);
  });
  refs.complete.addEventListener('pointerdown', event => event.preventDefault());
  refs.live.addEventListener('click', toggleLive);
  refs.use.addEventListener('click', () => useMyCode());
  refs.clear.addEventListener('click', () => {
    clearScreen();
    refs.input.focus();
  });
  refs.close.addEventListener('click', () => closeTerminal());
  refs.lensClose.addEventListener('click', () => closeLens());
  refs.tall.addEventListener('click', () => {
    if (embedded) return;
    tall = !tall;
    panel.classList.toggle('is-tall', tall);
    syncChrome();
    saveStore();
    refs.input.focus();
  });
  refs.language.addEventListener('change', () => setLanguage(refs.language.value));
  panel.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || completionOpen()) return;
    event.preventDefault();
    if (refs.lens.classList.contains('is-open')) {
      closeLens();
      return;
    }
    if (!embedded) closeTerminal();
  });

  // Drag the top edge to resize the shell.
  refs.resize.addEventListener('pointerdown', event => {
    if (embedded) return;
    event.preventDefault();
    const startY = event.clientY;
    const startHeight = panel.getBoundingClientRect().height;
    const move = moveEvent => {
      const next = clamp(startHeight + startY - moveEvent.clientY, 270, window.innerHeight - 28);
      panel.style.setProperty('--cf-term-height', next + 'px');
      panel.classList.remove('is-tall');
      tall = false;
      syncChrome();
    };
    const stop = () => {
      document.removeEventListener('pointermove', move);
      saveStore();
    };
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', stop, {once: true});
  });

  window.addEventListener('pagehide', () => {
    for (const session of sessions.values()) session.dispose();
    sessions.clear();
  });

  syncChrome();
  updateWelcome();
  renderTranscript();
  showLens(null);

  const api = {
    open: openTerminal,
    close: closeTerminal,
    toggle: toggleTerminal,
    embed,
    focus: () => refs.input.focus(),
    element: panel,
    isEmbedded: () => embedded,
    isOpen: () => open,
    evaluate: text => {
      refs.input.value = text;
      autosize();
      return execute(text);
    },
    runCode: (code, options = {}) => runCode(code, options),
    getState: () => ({
      language,
      live,
      busy,
      open,
      entries: transcripts[language].length,
      lastVisual: lensVisual
    })
  };
  instance = {api};
  window.__codefieldTerminal = api;
  return api;
}
