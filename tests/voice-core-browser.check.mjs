// Focused browser check for the CORE-02 voice contract: readiness, one real
// run, and a rejected duplicate request. Run with a local server:
//   node tests/voice-core-browser.check.mjs http://127.0.0.1:8766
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
  source: `window.__voiceReadyEvents = 0; document.addEventListener('codefield:core-ready', () => { window.__voiceReadyEvents += 1; }); window.__voiceReadyAtDocumentStart = typeof window.codefieldCoreReady;`
});
const evaluate = async expression => {
  const result = await page('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result?.value;
};
await page('Page.navigate', { url: `${base}/app/index.html` });
for (let i = 0; i < 150; i += 1) {
  if (await evaluate(`document.readyState === 'complete'`)) break;
  await sleep(100);
}
await sleep(2600);
const readyAtLoad = await evaluate(`({ type: typeof window.codefieldCoreReady, hasThen: typeof window.codefieldCoreReady?.then === 'function', atStart: window.__voiceReadyAtDocumentStart })`);
await evaluate(`Promise.race([Promise.resolve(window.codefieldCoreReady), new Promise((_, reject) => setTimeout(() => reject(new Error('readiness timeout')), 5000))])`);
const setup = await evaluate(`(() => {
  const select = document.querySelector('#language');
  select.value = 'javascript';
  select.dispatchEvent(new Event('change'));
  const toggle = document.querySelector('#live-preview-toggle');
  if (toggle?.checked) { toggle.checked = false; toggle.dispatchEvent(new Event('change', { bubbles: true })); }
  const editor = window.codefieldEditors?.activeEditor?.();
  if (!editor) return { error: 'No active editor' };
  editor.replaceAll('console.log("voice browser ok");');
  window.__voiceRunStarts = 0;
  document.addEventListener('codefield:run-state', event => { if (event.detail?.state === 'start') window.__voiceRunStarts += 1; });
  return { language: editor.getLanguage(), code: editor.getValue() };
})()`);
await sleep(900);
await evaluate(`window.__voiceRunStarts = 0`);
const voice = await evaluate(`(() => {
  const core = window.codefieldCore;
  if (!core?.spoken) return { missing: true };
  const first = core.spoken.apply('run code');
  const second = core.spoken.apply('run code');
  return { first, second, coreVersion: core.version, events: window.__voiceReadyEvents };
})()`);
let output = '';
let runStarts = 0;
for (let i = 0; i < 40; i += 1) {
  await sleep(250);
  const state = await evaluate(`({ output: document.querySelector('#output')?.innerText || '', starts: window.__voiceRunStarts || 0, readyEvents: window.__voiceReadyEvents || 0 })`);
  output = state.output;
  runStarts = state.starts;
  if (/voice browser ok/.test(output)) break;
}
const errors = [...new Set(events.filter(event => event.method === 'Runtime.exceptionThrown' || (event.method === 'Log.entryAdded' && event.params?.entry?.level === 'error')).map(event => event.params?.exceptionDetails?.exception?.description || event.params?.entry?.text))];
const report = { readyAtLoad, setup, voice, runStarts, output: output.slice(-300), readyEvents: voice?.events, errors };
console.log(JSON.stringify(report, null, 2));
const passed = readyAtLoad?.type === 'object' && readyAtLoad.hasThen === true &&
  setup?.language === 'javascript' && /voice browser ok/.test(setup.code) &&
  voice?.first?.ok === true && voice?.second?.ok === false &&
  /voice browser ok/.test(output) && runStarts === 1 && voice?.events === 1 &&
  voice?.coreVersion === 1 && errors.length === 0;
ws.close();
child.kill();
await sleep(300);
await rm(profile, { recursive: true, force: true }).catch(() => {});
if (!passed) {
  console.error('CORE-02 browser check failed');
  process.exit(1);
}
console.log('CORE-02 browser check passed');
