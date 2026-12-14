// Core endurance audit: repeat the three learning loops in a real browser and
// watch for leaks, stuck busy states, console errors, and broken requests.
//
// Full run (30 minutes by default):
//   node tools/core-soak.js
// Short smoke (safe for every change):
//   node tools/core-soak.js --smoke
//
// Options:
//   --minutes=30       length of the run
//   --url=http://...   existing server; no server is started here
//   --smoke            about 15 seconds, small sample interval
//
// Results are written to .cache/core/soak-<timestamp>.json.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const options = new Map();
for (const arg of process.argv.slice(2)) {
  const [key, ...rest] = arg.split('=');
  options.set(key, rest.join('='));
}
const smoke = options.has('--smoke');
const base = (options.get('--url') || process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const minutes = Math.max(0.05, Number(options.get('--minutes') || process.env.SOAK_MINUTES || (smoke ? 0.25 : 30)));
const durationMs = minutes * 60_000;
const sampleEveryMs = smoke ? 5_000 : 5 * 60_000;
const origin = new URL(base).origin;

const preflight = await fetch(`${base}/app/index.html`, { signal: AbortSignal.timeout(4000) }).catch(() => null);
if (!preflight?.ok) {
  console.error(`No server at ${base}. Start the app first (for example: npm start) and pass --url=http://127.0.0.1:8765.`);
  process.exit(2);
}

const browsers = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome'];
const browser = browsers.find(path => existsSync(path));
if (!browser) { console.error('No Chrome or Edge found'); process.exit(2); }

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const profile = await mkdtemp(join(tmpdir(), 'cf-soak-'));
const port = 9900 + Math.floor(Math.random() * 80);
const child = spawn(browser, ['--headless=new', '--disable-gpu', '--no-first-run', '--mute-audio', `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, 'about:blank'], { stdio: 'ignore' });
let version;
for (let i = 0; i < 60 && !version; i += 1) {
  try { version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await sleep(200); }
}
if (!version) { console.error('Browser did not start'); child.kill(); process.exit(2); }

const ws = new WebSocket(version.webSocketDebuggerUrl);
await new Promise(resolve => { ws.onopen = resolve; });
let id = 0;
const pending = new Map();
const events = [];
const requestUrls = new Map();
ws.onmessage = event => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const item = pending.get(message.id);
    pending.delete(message.id);
    message.error ? item.reject(Error(message.error.message)) : item.resolve(message.result);
  } else if (message.method) {
    events.push(message);
    if (message.method === 'Network.requestWillBeSent') requestUrls.set(message.params.requestId, message.params.request.url);
  }
};
const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
  const current = ++id;
  pending.set(current, { resolve, reject });
  ws.send(JSON.stringify({ id: current, method, params, sessionId }));
});
const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const page = (method, params = {}) => send(method, params, sessionId);
await page('Page.enable');
await page('Runtime.enable');
await page('Network.enable');
await page('Log.enable');
await page('Performance.enable');
await page('HeapProfiler.enable');
await page('Network.setCacheDisabled', { cacheDisabled: true });

// Count add/remove calls without touching app code. This is approximate (a
// duplicate listener is not added twice by the platform), but it shows growth.
await page('Page.addScriptToEvaluateOnNewDocument', {
  source: `(() => {
    window.__cfListenerCount = 0;
    const add = EventTarget.prototype.addEventListener;
    const remove = EventTarget.prototype.removeEventListener;
    const key = (type, options) => type + ':' + String(typeof options === 'object' ? Boolean(options?.capture) : Boolean(options));
    const store = new WeakMap();
    EventTarget.prototype.addEventListener = function (type, listener, options) {
      if (listener) {
        const map = store.get(this) || new Map();
        const k = key(type, options);
        map.set(k, (map.get(k) || 0) + 1);
        store.set(this, map);
        window.__cfListenerCount += 1;
      }
      return add.call(this, type, listener, options);
    };
    EventTarget.prototype.removeEventListener = function (type, listener, options) {
      if (listener) {
        const map = store.get(this);
        const k = key(type, options);
        if (map && map.get(k)) { map.set(k, map.get(k) - 1); window.__cfListenerCount = Math.max(0, window.__cfListenerCount - 1); }
      }
      return remove.call(this, type, listener, options);
    };
  })();`
});

const ev = async expression => {
  const result = await page('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) return { __error: result.exceptionDetails.exception?.description || result.exceptionDetails.text };
  return result.result?.value;
};
const goto = async url => {
  await page('Page.navigate', { url });
  for (let i = 0; i < 150; i += 1) {
    if (await ev('document.readyState === "complete"')) break;
    await sleep(100);
  }
  await sleep(1100);
};
const consoleErrors = () => [...new Set(events
  .filter(event => event.method === 'Runtime.exceptionThrown' || (event.method === 'Log.entryAdded' && event.params?.entry?.level === 'error'))
  .map(event => event.params?.exceptionDetails?.exception?.description || event.params?.entry?.text))];
const failedRequests = () => [...new Set(events
  .filter(event => event.method === 'Network.loadingFailed' && !event.params?.canceled)
  .filter(event => {
    const url = requestUrls.get(event.params.requestId) || '';
    return !url || url.startsWith(origin);
  })
  .map(event => requestUrls.get(event.params.requestId) || event.params.errorText))];

const samples = [];
const cycleErrors = [];
const failures = [];
let cycles = 0;
let busySince = 0;
const startedAt = Date.now();
let lastSample = 0;

const sample = async () => {
  await page('HeapProfiler.collectGarbage').catch(() => {});
  const metrics = await page('Performance.getMetrics').catch(() => ({ metrics: [] }));
  const heap = Number(metrics.metrics?.find(item => item.name === 'JSHeapUsedSize')?.value || 0);
  const dom = await ev(`({ nodes: document.getElementsByTagName('*').length, listeners: window.__cfListenerCount || 0 })`);
  const targets = await send('Target.getTargets').catch(() => ({ targetInfos: [] }));
  const workers = (targets.targetInfos || []).filter(target => target.type === 'worker' || target.type === 'shared_worker').length;
  const busy = await ev(`(() => {
    const runner = document.querySelector('.compact-runner-state')?.dataset.state;
    const status = document.querySelector('#output-status')?.textContent || '';
    const tests = document.querySelector('#test-status')?.textContent || '';
    return { running: runner === 'running' || /\\bRUNNING\\b/.test(status) || /^Running/i.test(tests), runner, status, tests };
  })()`);
  if (busy?.running) busySince ||= Date.now();
  else busySince = 0;
  const entry = { at: new Date().toISOString(), elapsedMs: Date.now() - startedAt, cycles, heapBytes: heap, domNodes: dom?.nodes || 0, listeners: dom?.listeners || 0, workers, busy: Boolean(busy?.running), errorCount: consoleErrors().length, failedRequestCount: failedRequests().length };
  samples.push(entry);
  lastSample = Date.now();
  console.log(`[soak] ${entry.elapsedMs}ms cycle=${cycles} heap=${Math.round(heap / 1e6)}MB nodes=${entry.domNodes} listeners=${entry.listeners} workers=${workers}${entry.busy ? ' BUSY' : ''}`);
};

const playgroundCycle = async () => {
  await goto(`${base}/app/index.html`);
  await sleep(900);
  const javaScript = `const nums = [1, 2, 3]; const total = nums.reduce((sum, n) => sum + n, 0); console.log(total);`;
  await ev(`(() => {
    const select = document.querySelector('#language');
    if (select) { select.value = 'javascript'; select.dispatchEvent(new Event('change')); }
    return true;
  })()`);
  await sleep(700);
  await ev(`window.codefieldEditors.activeEditor().replaceAll(${JSON.stringify(javaScript)})`);
  await sleep(1800);
  await ev(`(async () => {
    const launch = document.querySelector('.editor-panel .editor-tools .atlas-launch, .editor-panel .insights-heading .atlas-launch');
    if (!launch) return false;
    launch.click();
    for (let i = 0; i < 25; i += 1) {
      const overlay = document.querySelector('.trace-atlas');
      if (overlay && !overlay.hidden) break;
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    document.querySelector('.trace-atlas .atlas-close')?.click();
    return true;
  })()`);
  await sleep(500);
  await ev(`(() => { const select = document.querySelector('#language'); if (select) { select.value = 'ruby'; select.dispatchEvent(new Event('change')); } return true; })()`);
  await sleep(700);
  await ev(`(() => { const select = document.querySelector('#language'); if (select) { select.value = 'javascript'; select.dispatchEvent(new Event('change')); } return true; })()`);
  await sleep(700);
};

const learnCycle = async () => {
  await goto(`${base}/app/learn.html?lesson=arrays-loops&language=javascript`);
  await sleep(700);
  await ev(`(() => {
    const mark = document.querySelector('.checkpoint-actions [data-mark]');
    if (mark && !mark.hidden && !mark.disabled) { mark.click(); return true; }
    const run = document.querySelector('.checkpoint-actions [data-core-run], .checkpoint .run');
    if (run && !run.disabled) run.click();
    return true;
  })()`);
  await sleep(1100);
  const state = await ev(`({ lesson: Boolean(document.querySelector('.lesson-pane')), checkpoint: Boolean(document.querySelector('.checkpoint')), run: document.querySelector('.checkpoint-actions [data-core-run], .checkpoint .run')?.disabled === false })`);
  if (!state?.lesson || !state?.checkpoint) failures.push({ check: 'learn lesson surface', cycle: cycles, detail: state });
};

const practiceCycle = async () => {
  await goto(`${base}/app/problems-v2.html?p=two-sum`);
  await sleep(900);
  const state = await ev(`({ editor: Boolean(document.querySelector('#practice-editor .code-editor, .code-editor')), statement: Boolean(document.querySelector('.statement')) })`);
  if (!state?.editor || !state?.statement) failures.push({ check: 'practice surface', cycle: cycles, detail: state });
  await ev(`document.querySelector('#test-run')?.click()`);
  await sleep(1600);
};

try {
  await goto(`${base}/app/index.html`);
  await ev(`(() => { try { localStorage.clear(); } catch {} return true; })()`);
  await goto(`${base}/app/index.html`);
  await sample();

  while (Date.now() - startedAt < durationMs) {
    cycles += 1;
    const beforeErrors = consoleErrors().length;
    const beforeFailed = failedRequests().length;
    await playgroundCycle();
    await learnCycle();
    await practiceCycle();
    await goto(`${base}/app/index.html`);
    await sleep(700);

    // A busy state that survives a short settle is a stuck spinner, not a run.
    const busyNow = await ev(`(() => {
      const runner = document.querySelector('.compact-runner-state')?.dataset.state;
      const status = document.querySelector('#output-status')?.textContent || '';
      return runner === 'running' || /\bRUNNING\b/.test(status);
    })()`);
    if (busyNow) {
      await sleep(4000);
      const stillBusy = await ev(`(() => {
        const runner = document.querySelector('.compact-runner-state')?.dataset.state;
        const status = document.querySelector('#output-status')?.textContent || '';
        return runner === 'running' || /\bRUNNING\b/.test(status);
      })()`);
      if (stillBusy) failures.push({ check: 'stuck busy state', cycle: cycles, detail: 'still running after 4s' });
    }

    const newErrors = consoleErrors().slice(beforeErrors);
    const newFailed = failedRequests().slice(beforeFailed);
    if (newErrors.length) cycleErrors.push({ cycle: cycles, errors: newErrors.slice(0, 5) });
    if (newFailed.length) cycleErrors.push({ cycle: cycles, failed: newFailed.slice(0, 5) });

    if (Date.now() - lastSample >= sampleEveryMs) await sample();
  }

  await sample();
  const first = samples[0];
  const last = samples.at(-1);
  const heapGrowth = last.heapBytes - first.heapBytes;
  const domGrowth = last.domNodes - first.domNodes;
  const workerGrowth = last.workers - first.workers;

  if (consoleErrors().length) failures.push({ check: 'console errors', detail: consoleErrors().slice(0, 8) });
  if (failedRequests().length) failures.push({ check: 'failed same-origin requests', detail: failedRequests().slice(0, 8) });
  if (busySince) failures.push({ check: 'stuck busy state', detail: `busy for ${Date.now() - busySince}ms` });
  if (!smoke && samples.length >= 3 && heapGrowth > 120 * 1024 * 1024) failures.push({ check: 'unbounded heap growth', detail: { heapGrowth, first: first.heapBytes, last: last.heapBytes } });
  if (!smoke && samples.length >= 3 && domGrowth > first.domNodes * 1.5 + 500) failures.push({ check: 'unbounded DOM growth', detail: { domGrowth, first: first.domNodes, last: last.domNodes } });
  if (!smoke && samples.length >= 3 && last.listeners > first.listeners * 2 + 100) failures.push({ check: 'listener growth', detail: { first: first.listeners, last: last.listeners } });
  if (!smoke && workerGrowth > 4) failures.push({ check: 'worker leak', detail: { workerGrowth, first: first.workers, last: last.workers } });

  const report = {
    mode: smoke ? 'smoke' : 'full',
    base,
    requestedMinutes: minutes,
    elapsedMs: Date.now() - startedAt,
    cycles,
    sampleEveryMs,
    samples,
    growth: { heapBytes: heapGrowth, domNodes: domGrowth, workers: workerGrowth },
    failureCount: failures.length,
    failures,
    recentErrors: cycleErrors.slice(-8),
    consoleErrors: consoleErrors().slice(0, 20),
    failedRequests: failedRequests().slice(0, 20)
  };
  await mkdir('.cache/core', { recursive: true });
  const output = join('.cache/core', `soak-${Date.now()}.json`);
  await writeFile(output, JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ mode: report.mode, cycles, elapsedMs: report.elapsedMs, samples: samples.length, growth: report.growth, failures: report.failures, output }, null, 1));
  process.exitCode = failures.length ? 1 : 0;
} finally {
  ws.close();
  child.kill();
  await sleep(300);
  await rm(profile, { recursive: true, force: true }).catch(() => {});
}
