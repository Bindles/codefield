// Focused browser check for the CORE-02 voice contract and the CORE-14 run
// lifecycle outside the Playground. Covers:
//   - Playground: readiness resolves, one real core "run code" click, duplicate
//     request rejected, one start and one settle.
//   - Voice page: ready resolves, Run emits one start + one settle + one
//     complete, selection changes emit.
//   - Learn checkpoint: Run & check emits the same lifecycle once.
//   - Practice example run: Run examples emits it once and stays stable after
//     the auto trace settles.
// Run with a local server:
//   node tests/voice-core-browser.check.mjs http://127.0.0.1:8765
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const base = (process.argv.slice(2).find(arg => /^https?:\/\//.test(arg)) || 'http://127.0.0.1:8766').replace(/\/$/, '');
const browsers = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome'];
const browser = browsers.find(path => existsSync(path));
if (!browser) throw new Error('No Chrome or Edge found');
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const profile = await mkdtemp(join(tmpdir(), 'cf-voice-'));
const port = 9700 + Math.floor(Math.random() * 200);
const child = spawn(browser, ['--headless=new', '--disable-gpu', '--no-first-run', '--mute-audio', `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, 'about:blank'], { stdio: 'ignore' });
let version;
for (let i = 0; i < 60 && !version; i += 1) {
  try { version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await sleep(200); }
}
if (!version) { child.kill(); throw new Error('Browser did not start'); }
const ws = new WebSocket(version.webSocketDebuggerUrl);
await new Promise(resolve => { ws.onopen = resolve; });
let id = 0;
const pending = new Map();
const events = [];
ws.onmessage = event => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const request = pending.get(message.id);
    pending.delete(message.id);
    message.error ? request.reject(new Error(message.error.message)) : request.resolve(message.result);
  } else if (message.method) events.push(message);
};
const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
  const requestId = ++id;
  pending.set(requestId, { resolve, reject });
  ws.send(JSON.stringify({ id: requestId, method, params, sessionId }));
});
const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const page = (method, params = {}) => send(method, params, sessionId);
await page('Page.enable');
await page('Runtime.enable');
await page('Log.enable');
await page('Network.setCacheDisabled', { cacheDisabled: true });
await page('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await page('Page.addScriptToEvaluateOnNewDocument', {
  source: `window.__voiceReadyEvents = 0;
window.__cfRunEvents = [];
window.__cfSelectionEvents = 0;
document.addEventListener('codefield:core-ready', () => { window.__voiceReadyEvents += 1; });
document.addEventListener('codefield:run-state', event => { window.__cfRunEvents.push({type: 'state', detail: event.detail}); });
document.addEventListener('codefield:run-complete', event => { window.__cfRunEvents.push({type: 'complete', detail: event.detail}); });
document.addEventListener('codefield:selection-change', () => { window.__cfSelectionEvents += 1; });
window.__voiceReadyAtDocumentStart = typeof window.codefieldCoreReady;`
});
const evaluate = async expression => {
  const result = await page('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result?.value;
};
const goto = async path => {
  events.length = 0;
  await page('Page.navigate', { url: `${base}${path}` });
  for (let i = 0; i < 150; i += 1) {
    if (await evaluate(`document.readyState === 'complete'`)) break;
    await sleep(100);
  }
  await sleep(1300);
};
const consoleErrors = () => [...new Set(events
  .filter(event => event.method === 'Runtime.exceptionThrown' || (event.method === 'Log.entryAdded' && event.params?.entry?.level === 'error'))
  .map(event => event.params?.exceptionDetails?.exception?.description || event.params?.entry?.text))];
const snapshot = () => evaluate(`(() => {
  const list = Array.isArray(window.__cfRunEvents) ? window.__cfRunEvents : [];
  return {
    events: list,
    readyEvents: window.__voiceReadyEvents || 0,
    selection: window.__cfSelectionEvents || 0,
    core: typeof window.codefieldCore,
    coreVersion: window.codefieldCore?.version ?? null,
    corePromise: typeof window.codefieldCoreReady?.then === 'function'
  };
})()`);
const resetEvents = () => evaluate(`(() => { window.__cfRunEvents = []; window.__cfSelectionEvents = 0; return true; })()`);
const waitForManualComplete = async (timeoutMs = 25000) => {
  const end = Date.now() + timeoutMs;
  let last = null;
  while (Date.now() < end) {
    last = await snapshot();
    if ((last.events || []).some(event => event.type === 'complete' && event.detail?.source === 'manual')) return last;
    await sleep(250);
  }
  return last;
};
// One manual run must be exactly: state start -> state settle|error -> complete.
function singleRun(snap, source = 'manual', {expectOk = null} = {}) {
  const eventsFor = (snap?.events || []).filter(event => event.detail?.source === source);
  const starts = eventsFor.filter(event => event.type === 'state' && event.detail?.state === 'start');
  const terminals = eventsFor.filter(event => event.type === 'state' && ['settle', 'error'].includes(event.detail?.state));
  const completes = eventsFor.filter(event => event.type === 'complete');
  const complete = completes[0]?.detail || {};
  const terminal = terminals[0]?.detail || {};
  const ordered = eventsFor.length === 3 &&
    eventsFor[0].type === 'state' && eventsFor[0].detail?.state === 'start' &&
    eventsFor[1].type === 'state' && ['settle', 'error'].includes(eventsFor[1].detail?.state) &&
    eventsFor[2].type === 'complete';
  const stateMatches = terminal.state === (complete.ok ? 'settle' : 'error');
  const fields = typeof complete.ok === 'boolean' && typeof complete.output === 'string' &&
    typeof complete.error === 'string' && 'value' in complete && typeof complete.language === 'string' &&
    complete.language.length > 0 && complete.source === source && Number.isFinite(complete.durationMs) &&
    complete.durationMs >= 0;
  const okExpectation = expectOk === null || complete.ok === expectOk;
  const all = ordered && starts.length === 1 && terminals.length === 1 && completes.length === 1 &&
    stateMatches && fields && okExpectation;
  return {
    ok: all,
    ordered,
    stateMatches,
    fields,
    counts: {starts: starts.length, terminals: terminals.length, completes: completes.length},
    states: eventsFor.filter(event => event.type === 'state').map(event => event.detail),
    complete: completes.map(event => event.detail)
  };
}
const report = {playground: null, voice: null, learn: null, practice: null, errors: {}};
try {
  // ── Playground: CORE-02 readiness and the guarded core run command ──────
  await goto('/app/index.html');
  const playgroundReady = await evaluate(`Promise.race([
    Promise.resolve(window.codefieldCoreReady).then(() => ({type: typeof window.codefieldCoreReady, hasThen: typeof window.codefieldCoreReady?.then === 'function', core: typeof window.codefieldCore, atStart: window.__voiceReadyAtDocumentStart})),
    new Promise((_, reject) => setTimeout(() => reject(new Error('readiness timeout')), 8000))
  ])`);
  const playlist = await evaluate(`(() => {
    const select = document.querySelector('#language');
    select.value = 'javascript';
    select.dispatchEvent(new Event('change'));
    const toggle = document.querySelector('#live-preview-toggle');
    if (toggle?.checked) { toggle.checked = false; toggle.dispatchEvent(new Event('change', {bubbles: true})); }
    const editor = window.codefieldEditors?.activeEditor?.();
    if (!editor) return {error: 'No active editor'};
    editor.replaceAll('console.log("voice browser ok");');
    return {language: editor.getLanguage(), code: editor.getValue()};
  })()`);
  await sleep(900);
  await resetEvents();
  const coreRun = await evaluate(`(() => {
    const core = window.codefieldCore;
    if (!core?.spoken) return {missing: true};
    const first = core.spoken.apply('run code');
    const second = core.spoken.apply('run code');
    return {first, second, coreVersion: core.version, readyEvents: window.__voiceReadyEvents || 0};
  })()`);
  let playgroundOutput = '';
  let playgroundSnap = null;
  for (let i = 0; i < 60; i += 1) {
    await sleep(250);
    playgroundOutput = await evaluate(`document.querySelector('#output')?.innerText || ''`);
    playgroundSnap = await snapshot();
    if ((playgroundSnap.events || []).some(event => event.type === 'complete' && event.detail?.source === 'manual') && /voice browser ok/.test(playgroundOutput)) break;
  }
  report.playground = {
    ready: playgroundReady,
    setup: playlist,
    core: coreRun,
    run: singleRun(playgroundSnap, 'manual', {expectOk: true}),
    output: playgroundOutput.slice(-300),
    readyEvents: coreRun?.readyEvents,
    errors: consoleErrors()
  };

  // ── Voice page: ready, one Run, selection change ─────────────────────────
  await goto('/app/voice.html');
  const voiceReady = await evaluate(`Promise.race([
    Promise.resolve(window.codefieldCoreReady).then(() => ({ok: true, core: typeof window.codefieldCore})),
    new Promise(resolve => setTimeout(() => resolve({ok: false, timeout: true}), 10000))
  ]).catch(error => ({ok: false, error: String(error?.message || error)}))`);
  let voiceSetup = null;
  for (let i = 0; i < 60; i += 1) {
    voiceSetup = await evaluate(`(() => {
      const select = document.querySelector('#language');
      if (select && select.value !== 'javascript') { select.value = 'javascript'; select.dispatchEvent(new Event('change')); }
      const input = document.querySelector('#editor textarea, #editor .code-input');
      return {edge: Boolean(input), language: select?.value || '', disabled: document.querySelector('#run')?.disabled === true, core: typeof window.codefieldCore};
    })()`);
    if (voiceSetup?.edge && voiceSetup.language === 'javascript' && voiceReady?.ok) break;
    await sleep(200);
  }
  const voiceTyped = await evaluate(`(() => {
    const input = document.querySelector('#editor textarea, #editor .code-input');
    if (!input) return {error: 'No voice editor'};
    input.focus();
    input.value = 'console.log("voice page ok");';
    input.dispatchEvent(new Event('input', {bubbles: true}));
    return {value: input.value, run: Boolean(document.querySelector('#run'))};
  })()`);
  await sleep(150);
  await resetEvents();
  // ── Auto preview: one start, one settle, one complete for source auto ──
  let voiceAutoSnap = null;
  for (let i = 0; i < 60; i += 1) {
    await sleep(250);
    voiceAutoSnap = await snapshot();
    if ((voiceAutoSnap.events || []).some(event => event.type === 'complete' && event.detail?.source === 'auto')) break;
  }
  await resetEvents();
  await evaluate(`document.querySelector('#run')?.click()`);
  let voiceOutput = '';
  let voiceSnap = null;
  for (let i = 0; i < 80; i += 1) {
    await sleep(250);
    voiceOutput = await evaluate(`document.querySelector('#output')?.innerText || ''`);
    voiceSnap = await snapshot();
    if ((voiceSnap.events || []).some(event => event.type === 'complete' && event.detail?.source === 'manual')) break;
  }
  const voiceSelection = await evaluate(`(() => {
    const input = document.querySelector('#editor textarea, #editor .code-input');
    if (!input) return 0;
    input.focus();
    input.setSelectionRange(0, 3);
    input.dispatchEvent(new Event('selectionchange', {bubbles: true}));
    return window.__cfSelectionEvents || 0;
  })()`);
  // Edits during a manual run cancel it silently: a stale run must not complete.
  await resetEvents();
  await evaluate(`(() => {
    const run = document.querySelector('#run');
    const input = document.querySelector('#editor textarea, #editor .code-input');
    run?.click();
    if (input) {
      input.value = 'console.log("stale voice code");';
      input.dispatchEvent(new Event('input', {bubbles: true}));
    }
    return Boolean(run);
  })()`);
  await sleep(600);
  const voiceStaleSnap = await snapshot();
  const voiceStaleManual = (voiceStaleSnap.events || []).filter(event => event.detail?.source === 'manual');
  const voiceStale = {
    starts: voiceStaleManual.filter(event => event.type === 'state' && event.detail?.state === 'start').length,
    completes: voiceStaleManual.filter(event => event.type === 'complete').length
  };
  report.voice = {
    ready: voiceReady,
    setup: voiceSetup,
    typed: voiceTyped,
    auto: singleRun(voiceAutoSnap, 'auto', {expectOk: true}),
    run: singleRun(voiceSnap, 'manual', {expectOk: true}),
    stale: voiceStale,
    output: voiceOutput.slice(-300),
    selection: voiceSelection,
    errors: consoleErrors()
  };

  // ── Learn: one checkpoint run emits the lifecycle once ───────────────────
  await goto('/app/learn.html?lesson=arrays-loops&language=javascript');
  let learnSetup = null;
  for (let i = 0; i < 100; i += 1) {
    learnSetup = await evaluate(`(() => {
      const run = [...document.querySelectorAll('.checkpoint-actions .run')].find(button => button.getClientRects().length);
      const input = document.querySelector('#checkpoint-editor textarea, #checkpoint-editor .code-input');
      return {run: Boolean(run), disabled: run?.disabled === true, editor: Boolean(input), valueLength: input?.value?.length || 0};
    })()`);
    if (learnSetup?.run && !learnSetup.disabled && learnSetup.editor) break;
    await sleep(250);
  }
  await sleep(300);
  await resetEvents();
  await evaluate(`(() => { const run = [...document.querySelectorAll('.checkpoint-actions .run')].find(button => button.getClientRects().length); run?.click(); return Boolean(run); })()`);
  const learnSnap = await waitForManualComplete(30000);
  const learnResult = await evaluate(`document.querySelector('.checkpoint-result')?.textContent?.replace(/\\s+/g, ' ').trim().slice(0, 200) || ''`);
  const learnSelection = await evaluate(`(() => {
    const input = document.querySelector('#checkpoint-editor textarea, #checkpoint-editor .code-input');
    if (!input) return 0;
    input.focus();
    input.setSelectionRange(0, 2);
    input.dispatchEvent(new Event('selectionchange', {bubbles: true}));
    return window.__cfSelectionEvents || 0;
  })()`);
  report.learn = {
    ready: await evaluate(`({core: typeof window.codefieldCore, promise: typeof window.codefieldCoreReady?.then === 'function'})`),
    setup: learnSetup,
    run: singleRun(learnSnap, 'manual'),
    result: learnResult,
    selection: learnSelection,
    errors: consoleErrors()
  };

  // ── Practice: one example run emits the lifecycle once ───────────────────
  await goto('/app/problems-v2.html?p=two-sum');
  await sleep(700);
  await evaluate(`(() => { const start = document.querySelector('#briefing-start'); if (start && document.querySelector('#briefing')?.hidden === false) start.click(); return true; })()`);
  await sleep(900);
  const twoSum = 'var twoSum = function(nums, target) { for (let i = 0; i < nums.length; i += 1) { for (let j = i + 1; j < nums.length; j += 1) { if (nums[i] + nums[j] === target) return [i, j]; } } return []; };';
  let practiceSetup = null;
  for (let i = 0; i < 80; i += 1) {
    practiceSetup = await evaluate(`(() => {
      const select = document.querySelector('#practice-language');
      if (select && select.value !== 'javascript') { select.value = 'javascript'; select.dispatchEvent(new Event('change')); }
      const input = document.querySelector('#practice-editor textarea, #practice-editor .code-input');
      const run = document.querySelector('#test-run');
      return {editor: Boolean(input), run: Boolean(run), disabled: run?.disabled === true, language: select?.value || ''};
    })()`);
    if (practiceSetup?.editor && practiceSetup.run && practiceSetup.language === 'javascript') break;
    await sleep(250);
  }
  await sleep(600);
  const practiceTyped = await evaluate(`(() => {
    const input = document.querySelector('#practice-editor textarea, #practice-editor .code-input');
    if (!input) return {error: 'No practice editor'};
    input.focus();
    input.value = ${JSON.stringify(twoSum)};
    input.dispatchEvent(new Event('input', {bubbles: true}));
    return {value: input.value.length, disabled: document.querySelector('#test-run')?.disabled === true};
  })()`);
  await sleep(250);
  await resetEvents();
  await evaluate(`document.querySelector('#test-run')?.click()`);
  let practiceSnap = await waitForManualComplete(30000);
  const practiceStatus = await evaluate(`({status: document.querySelector('#test-status')?.textContent || '', results: document.querySelector('#results')?.innerText.slice(0, 300) || ''})`);
  const practiceSelection = await evaluate(`(() => {
    const input = document.querySelector('#practice-editor textarea, #practice-editor .code-input');
    if (!input) return 0;
    input.focus();
    input.setSelectionRange(0, 3);
    input.dispatchEvent(new Event('selectionchange', {bubbles: true}));
    return window.__cfSelectionEvents || 0;
  })()`);
  await sleep(2200);
  const practiceLater = await snapshot();
  report.practice = {
    ready: await evaluate(`({core: typeof window.codefieldCore, promise: typeof window.codefieldCoreReady?.then === 'function'})`),
    setup: practiceSetup,
    typed: practiceTyped,
    run: singleRun(practiceSnap, 'manual', {expectOk: true}),
    stable: singleRun(practiceLater, 'manual', {expectOk: true}),
    status: practiceStatus,
    selection: practiceSelection,
    errors: consoleErrors()
  };
} catch (error) {
  report.failure = String(error?.stack || error?.message || error);
}
const playgroundCore = report.playground;
const passed = !report.failure &&
  playgroundCore?.ready?.type === 'object' && playgroundCore?.ready?.hasThen === true &&
  playgroundCore?.ready?.core === 'object' &&
  playgroundCore?.setup?.language === 'javascript' && /voice browser ok/.test(playgroundCore?.setup?.code || '') &&
  playgroundCore?.core?.first?.ok === true && playgroundCore?.core?.second?.ok === false &&
  /voice browser ok/.test(playgroundCore?.output || '') && playgroundCore?.run?.ok === true &&
  playgroundCore?.core?.coreVersion === 1 && playgroundCore?.readyEvents === 1 &&
  playgroundCore?.run?.counts?.starts === 1 && (playgroundCore?.errors || []).length === 0 &&
  report.voice?.ready?.ok === true && report.voice?.setup?.core === 'object' &&
  report.voice?.typed?.run === true && report.voice?.auto?.ok === true &&
  report.voice?.run?.ok === true && report.voice?.stale?.starts === 1 &&
  report.voice?.stale?.completes === 0 &&
  /voice page ok/.test(report.voice?.output || '') && report.voice?.selection >= 1 &&
  (report.voice?.errors || []).length === 0 &&
  report.learn?.ready?.core === 'object' && report.learn?.setup?.run === true &&
  report.learn?.setup?.disabled === false && report.learn?.setup?.editor === true &&
  report.learn?.run?.ok === true && report.learn?.selection >= 1 &&
  (report.learn?.errors || []).length === 0 &&
  report.practice?.ready?.core === 'object' && report.practice?.setup?.editor === true &&
  report.practice?.typed?.disabled === false && report.practice?.run?.ok === true &&
  report.practice?.stable?.ok === true && report.practice?.selection >= 1 &&
  (report.practice?.errors || []).length === 0;
console.log(JSON.stringify(report, null, 2));
ws.close();
child.kill();
await sleep(300);
await rm(profile, {recursive: true, force: true}).catch(() => {});
if (!passed) {
  console.error('CORE-02/CORE-14 browser check failed');
  process.exit(1);
}
console.log('CORE-02/CORE-14 browser check passed');
