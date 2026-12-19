/**
 * Cold-load first-intent check for the Playground.
 * Usage: node tools/first-intent-check.mjs http://127.0.0.1:8765
 * Requires the dev server and Microsoft Edge or Google Chrome.
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const base = (process.argv[2] || process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const candidates = [
  process.env.CODECHROME_PATH,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium'
].filter(Boolean);
const browserPath = candidates.find(path => existsSync(path));
if (!browserPath) {
  console.error('No Chrome or Edge found. Set CODECHROME_PATH.');
  process.exit(2);
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const profile = await mkdtemp(join(tmpdir(), 'cf-first-intent-'));
const port = 9720 + Math.floor(Math.random() * 120);
const child = spawn(browserPath, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--disable-extensions', '--mute-audio', '--hide-scrollbars',
  `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, 'about:blank'
], { stdio: 'ignore' });

let version;
for (let attempt = 0; attempt < 100 && !version; attempt += 1) {
  try { version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await sleep(150); }
}
if (!version) {
  child.kill();
  await rm(profile, { recursive: true, force: true }).catch(() => {});
  console.error('Browser did not start.');
  process.exit(2);
}

const socket = new WebSocket(version.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
let id = 0;
const pending = new Map();
const errors = [];
socket.onmessage = event => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const item = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) item.reject(Error(message.error.message));
    else item.resolve(message.result);
  } else if (message.method === 'Runtime.exceptionThrown') {
    errors.push(message.params?.exceptionDetails?.exception?.description || message.params?.exceptionDetails?.text || 'exception');
  } else if (message.method === 'Log.entryAdded' && message.params?.entry?.level === 'error') {
    errors.push(message.params.entry.text);
  }
};
const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
  const messageId = ++id;
  pending.set(messageId, { resolve, reject });
  socket.send(JSON.stringify({ id: messageId, method, params, sessionId }));
});
const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const page = (method, params = {}) => send(method, params, sessionId);
const evaluate = async expression => {
  const result = await page('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result?.value;
};
const waitFor = async (expression, timeout = 12000) => {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    try { if (await evaluate(expression)) return true; } catch {}
    await sleep(80);
  }
  throw Error(`Timed out waiting for ${expression}`);
};
const click = async selector => {
  const rect = await evaluate(`(() => { const el=document.querySelector(${JSON.stringify(selector)}); if(!el) return null; el.scrollIntoView({block:'nearest',inline:'nearest'}); const r=el.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2}; })()`);
  if (!rect) throw Error(`Missing element ${selector}`);
  await page('Input.dispatchMouseEvent', { type: 'mousePressed', x: rect.x, y: rect.y, button: 'left', clickCount: 1 });
  await page('Input.dispatchMouseEvent', { type: 'mouseReleased', x: rect.x, y: rect.y, button: 'left', clickCount: 1 });
};
const freshColdLoad = async tag => {
  const stamp = `${tag}-${Date.now()}`;
  await page('Page.navigate', { url: `${base}/app/index.html?first-intent=${stamp}` });
  await waitFor(`location.search.includes(${JSON.stringify('first-intent=' + stamp)}) && document.readyState === 'complete' && typeof window.__cfHydrate === 'function' && !!document.querySelector('#coach-toggle')`, 15000);
  const hydrated = await evaluate(`document.documentElement.dataset.cfHydrated === '1'`);
  if (hydrated) throw Error('Page hydrated before first intent; the cold-load check needs a fresh profile');
  await sleep(60);
};

const failures = [];
const checks = [];
const check = (name, ok, detail = '') => {
  checks.push({ name, ok: Boolean(ok), detail });
  if (!ok) failures.push({ name, detail });
};

await page('Page.enable');
await page('Runtime.enable');
await page('Log.enable');
await page('Network.enable');
await page('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await page('Network.setCacheDisabled', { cacheDisabled: true });

// 1. First tap on AI coach opens the coach after hydration.
const originHost = new URL(base).host;
await page('Page.navigate', { url: `${base}/app/index.html?first-intent=warm` });
await waitFor(`location.host === ${JSON.stringify(originHost)} && document.readyState === 'complete'`, 15000);
await evaluate(`try{localStorage.removeItem('codefield.playground.rail.v1')}catch{}`);
await freshColdLoad('coach');
await click('#coach-toggle');
try {
  await waitFor(`document.documentElement.dataset.cfHydrated === '1'`, 15000);
  await waitFor(`document.body.classList.contains('coach-open') && !!document.querySelector('#coach.open')`, 12000);
} catch {}
const coachState = await evaluate(`({hydrated:document.documentElement.dataset.cfHydrated==='1',open:document.body.classList.contains('coach-open'),aria:document.querySelector('#coach-toggle')?.getAttribute('aria-expanded'),panel:!!document.querySelector('#coach')})`);
check('cold first tap opens AI coach', coachState.hydrated && coachState.open && coachState.aria === 'true' && coachState.panel, JSON.stringify(coachState));

// 2. First tap on the rail tab collapses the Playground rail after hydration.
await freshColdLoad('rail');
await click('#playground-rail-tab');
try {
  await waitFor(`document.documentElement.dataset.cfHydrated === '1'`, 15000);
  await waitFor(`document.body.classList.contains('playground-rail-collapsed')`, 8000);
} catch {}
const railState = await evaluate(`(() => { const rail=document.querySelector('.rail')?.getBoundingClientRect(); const tab=document.querySelector('#playground-rail-tab'); return {hydrated:document.documentElement.dataset.cfHydrated==='1',collapsed:document.body.classList.contains('playground-rail-collapsed'),width:Math.round(rail?.width||0),expanded:tab?.getAttribute('aria-expanded'),label:tab?.getAttribute('aria-label'),menu:getComputedStyle(document.querySelector('#playground-rail-menu')).display}; })()`);
check('cold first tap collapses the workspace rail', railState.hydrated && railState.collapsed && railState.width <= 45 && railState.expanded === 'false' && railState.label === 'Open menu' && railState.menu === 'none', JSON.stringify(railState));

// 3. First tap on More opens the hydrated menu with links.
await freshColdLoad('more');
await click('.unified-more > summary');
try {
  await waitFor(`document.documentElement.dataset.cfHydrated === '1'`, 15000);
  await waitFor(`!!document.querySelector('.unified-more[open] > div a')`, 8000);
} catch {}
const moreState = await evaluate(`(() => { const more=document.querySelector('.unified-more'); return {hydrated:document.documentElement.dataset.cfHydrated==='1',open:!!more?.open,links:more?.querySelectorAll('a').length||0,empty:!more?.querySelector('a')}; })()`);
check('cold first tap opens the More menu', moreState.hydrated && moreState.open && moreState.links > 0 && !moreState.empty, JSON.stringify(moreState));

// 4. A saved collapsed rail paints collapsed before hydration.
await evaluate(`try{localStorage.setItem('codefield.playground.rail.v1','1')}catch{}`);
const savedStamp = `saved-${Date.now()}`;
await page('Page.navigate', { url: `${base}/app/index.html?first-intent=${savedStamp}` });
await waitFor(`location.search.includes(${JSON.stringify('first-intent=' + savedStamp)}) && document.readyState === 'complete' && typeof window.__cfHydrate === 'function' && !!document.querySelector('#playground-rail-tab')`, 15000);
await sleep(120);
const firstPaint = await evaluate(`(() => { const tab=document.querySelector('#playground-rail-tab'); const rail=document.querySelector('.rail')?.getBoundingClientRect(); return {hydrated:document.documentElement.dataset.cfHydrated==='1',collapsed:document.body.classList.contains('playground-rail-collapsed'),width:Math.round(rail?.width||0),expanded:tab?.getAttribute('aria-expanded'),label:tab?.getAttribute('aria-label'),menu:getComputedStyle(document.querySelector('#playground-rail-menu')).display}; })()`);
check('saved collapsed rail paints collapsed before hydration', !firstPaint.hydrated && firstPaint.collapsed && firstPaint.width <= 45 && firstPaint.expanded === 'false' && firstPaint.label === 'Open menu' && firstPaint.menu === 'none', JSON.stringify(firstPaint));

check('no page errors', errors.length === 0, JSON.stringify(errors));
console.log(JSON.stringify({ ok: failures.length === 0, checks, failures }, null, 2));
socket.close();
child.kill();
await rm(profile, { recursive: true, force: true }).catch(() => {});
process.exit(failures.length ? 1 : 0);
