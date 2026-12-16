// Focused browser checks for the phone release chain.
//
//   node tools/phone-layout-check.mjs --card=phone02
//   node tools/phone-layout-check.mjs --card=phone02c
//   node tools/phone-layout-check.mjs --card=editor02
//
// The check bypasses the service worker. A cached shell must never make an old
// stylesheet look like a pass. It writes .cache/phone/check.json and exits 1
// when any named check fails.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const args = Object.fromEntries(process.argv.slice(2).reduce((pairs, value, index, all) => {
  if (value.startsWith('--')) {
    const [key, inline] = value.slice(2).split('=', 2);
    pairs.push([key, inline ?? (all[index + 1]?.startsWith('--') ? 'true' : all[index + 1])]);
  }
  return pairs;
}, []));
const base = (args.base || process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const card = args.card || 'phone02';
const out = args.out || '.cache/phone/check.json';
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const browsers = [
  process.env.CODECHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium'
].filter(Boolean);
const browserPath = browsers.find(path => existsSync(path));
if (!browserPath) {
  console.error('No Chrome or Edge found. Set CODECHROME_PATH.');
  process.exit(2);
}

const profile = await mkdtemp(join(tmpdir(), 'codefield-phone-'));
const port = 9600 + Math.floor(Math.random() * 180);
const browser = spawn(browserPath, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--disable-extensions', '--mute-audio', '--hide-scrollbars',
  `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, 'about:blank'
], { stdio: 'ignore' });

let version;
for (let attempt = 0; attempt < 80 && !version; attempt += 1) {
  try { version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await sleep(200); }
}
if (!version) {
  browser.kill();
  await rm(profile, { recursive: true, force: true }).catch(() => {});
  console.error('Browser did not start.');
  process.exit(2);
}

const socket = new WebSocket(version.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
let id = 0;
const pending = new Map();
socket.onmessage = event => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(Error(message.error.message));
    else resolve(message.result);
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
await page('Page.enable');
await page('Runtime.enable');
await page('Network.enable');
await page('Network.setCacheDisabled', { cacheDisabled: true });
await page('Network.setBypassServiceWorker', { bypass: true });

const evaluate = async expression => {
  const result = await page('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result?.value;
};
const waitFor = async (expression, timeout = 12000) => {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    if (await evaluate(expression)) return true;
    await sleep(120);
  }
  return false;
};
const viewport = async (width, height) => {
  await page('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await sleep(250);
};
const goto = async path => {
  await page('Page.navigate', { url: `${base}${path}` });
  await waitFor('document.readyState === "complete"', 20000);
  await sleep(1200);
};

const results = [];
const check = (name, ok, detail = '') => results.push({ name, ok: Boolean(ok), detail: String(detail).slice(0, 3000) });
const box = selector => `(() => {
  const el = document.querySelector(${JSON.stringify(selector)});
  if (!el) return null;
  const r = el.getBoundingClientRect();
  const c = getComputedStyle(el);
  return {x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), bottom: Math.round(r.bottom), display: c.display, position: c.position, overflowY: c.overflowY, flex: c.flex, flexBasis: c.flexBasis, minHeight: c.minHeight, maxHeight: c.maxHeight, order: c.order, cls: el.className, parent: el.parentElement?.className, parentTag: el.parentElement?.tagName, scrollHeight: el.scrollHeight, clientHeight: el.clientHeight};
})()`;

async function measure(selectors) {
  const entries = await Promise.all(Object.entries(selectors).map(async ([key, selector]) => [key, await evaluate(box(selector))]));
  return Object.fromEntries(entries);
}

async function openPlayground(width, height) {
  await viewport(width, height);
  await goto('/app/index.html');
  await waitFor('!!document.querySelector("#editor")', 20000);
  await sleep(900);
}

async function openPractice(width, height) {
  await viewport(width, height);
  await goto('/app/problems-v2.html?p=two-sum');
  await waitFor('!!document.querySelector("#practice-editor")', 20000);
  await evaluate(`(() => { const start = document.querySelector('#briefing-start'); if (start && !document.querySelector('#briefing')?.hidden) start.click(); return true; })()`);
  await sleep(1200);
}

async function openLearn(width, height) {
  await viewport(width, height);
  await goto('/app/learn.html?lesson=arrays-loops&language=javascript');
  await waitFor('!!document.querySelector(".learn-workbench .code-editor")', 20000);
  await evaluate(`(() => { const tab = document.querySelector('button[data-learn-tab="code"]'); if (tab) tab.click(); return true; })()`);
  await sleep(700);
}

async function phone02() {
  for (const [width, height] of [[320, 568], [360, 800], [844, 390]]) {
    const label = `${width}x${height}`;
    await openPlayground(width, height);
    const m = await measure({
      header: 'header', editor: '#editor', panel: '.editor-panel', bar: '.editor-panel > .panel-bar',
      run: '#run', insights: '.insights-panel', rail: '.execution-rail', page: 'html'
    });
    const pageWidth = await evaluate('document.documentElement.scrollWidth');
    const clientWidth = await evaluate('document.documentElement.clientWidth');
    check(`${label} playground has no horizontal page scroll`, pageWidth <= clientWidth + 1, `${pageWidth}/${clientWidth}`);
    check(`${label} playground editor has its floor`, m.editor && m.editor.h >= (width === 844 ? 200 : 280), JSON.stringify(m.editor));
    check(`${label} Run is visible`, m.run && m.run.y >= 0 && m.run.bottom <= height, JSON.stringify(m.run));
    check(`${label} context is one row`, m.bar && m.bar.h <= (width < 600 ? 48 : 70), JSON.stringify(m.bar));
    check(`${label} insights sit below the editor`, m.insights && m.panel && m.insights.y >= m.panel.bottom - 2, `panel ${m.panel?.bottom} insights ${m.insights?.y}`);
    if (width < 600) {
      await evaluate('scrollTo(0, 420); true');
      await sleep(350);
      const sticky = await measure({ header: 'header', run: '#run', bar: '.editor-panel > .panel-bar' });
      const ancestors = await evaluate(`(() => { const out = []; for (let n = document.querySelector('.editor-panel > .panel-bar'); n; n = n.parentElement) { const c = getComputedStyle(n); out.push({tag: n.tagName, cls: (n.className || '').toString().split(' ').slice(0, 2).join('.'), ov: c.overflowY, ovx: c.overflowX, pos: c.position, top: c.top, h: Math.round(n.getBoundingClientRect().height)}); } return out; })()`);
      const overflowRules = await evaluate(`(() => { const el = document.querySelector('.editor-panel'); const out = []; const walk = (rules, media) => { for (const r of rules) { if (r.cssRules) { walk(r.cssRules, r.conditionText || media); continue; } if (!r.selectorText || (!r.style.overflowY && !r.style.overflow)) continue; let hit = false; try { hit = el.matches(r.selectorText); } catch {} if (hit) out.push({sel: r.selectorText, value: r.style.overflowY || r.style.overflow, media}); } }; for (const s of document.styleSheets) { try { walk(s.cssRules, ''); } catch {} } return {inline: el.getAttribute('style'), rules: out.slice(-12)}; })()`);
      check(`${label} Run stays under the header while scrolling`, sticky.run && sticky.header && sticky.run.y >= sticky.header.bottom - 2 && sticky.run.bottom <= height, JSON.stringify({ ...sticky, ancestors, overflowRules }));
      await evaluate('scrollTo(0, 0); true');
      await sleep(200);
    }

    await openPractice(width, height);
    const practice = await measure({ editor: '#practice-editor', run: '#test-run', page: 'html' });
    const practiceWidth = await evaluate('document.documentElement.scrollWidth');
    const practiceClient = await evaluate('document.documentElement.clientWidth');
    check(`${label} practice has no horizontal page scroll`, practiceWidth <= practiceClient + 1, `${practiceWidth}/${practiceClient}`);
    check(`${label} practice editor has its floor`, practice.editor && practice.editor.h >= 240, JSON.stringify(practice.editor));

    await openLearn(width, height);
    const learn = await measure({ editor: '.learn-workbench .code-editor', page: 'html' });
    const learnWidth = await evaluate('document.documentElement.scrollWidth');
    const learnClient = await evaluate('document.documentElement.clientWidth');
    check(`${label} learn has no horizontal page scroll`, learnWidth <= learnClient + 1, `${learnWidth}/${learnClient}`);
    check(`${label} learn editor has its floor`, learn.editor && learn.editor.h >= 240, JSON.stringify(learn.editor));
  }
}

async function selectFirstMethod() {
  let found = await waitFor('!!document.querySelector(".method-dock .selected-method")', 1500);
  if (!found) {
    // Method rows are lazy: type a short receiver so the explorer lists methods.
    await evaluate(`(() => { const ta=document.querySelector('textarea[aria-label="ruby code editor"]'); if(!ta) return false; ta.focus(); ta.select(); return true; })()`);
    await page('Input.insertText', { text: 'word = "hello"\nword.ca' });
    await evaluate(`(() => { const ta=document.querySelector('textarea[aria-label="ruby code editor"]'); if(!ta) return false; const end=ta.value.length; ta.focus(); ta.setSelectionRange(end,end); ta.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText'})); return true; })()`);
    found = await waitFor('!!document.querySelector(".method-dock .selected-method")', 20000);
  }
  if (!found) return false;
  await evaluate(`(() => { document.querySelector('.method-dock .selected-method')?.click(); return true; })()`);
  await waitFor('(() => { const el = document.querySelector(".method-reader"); return el && !el.hidden && getComputedStyle(el).display !== "none"; })()', 8000);
  await sleep(600);
  return true;
}

async function phone02c() {
  for (const [width, height] of [[320, 568], [360, 800], [390, 844], [430, 932]]) {
    const label = `${width}x${height}`;
    await openPlayground(width, height);
    const selected = await selectFirstMethod();
    check(`${label} a method row exists`, selected, 'first method row');
    const m = await measure({
      rail: '.method-rail', dock: '.method-dock', pane: '.method-dock-pane',
      list: '.selected-methods', reader: '.method-reader', title: '.method-reader-title'
    });
    const pageWidth = await evaluate('document.documentElement.scrollWidth');
    const clientWidth = await evaluate('document.documentElement.clientWidth');
    check(`${label} phone split has no horizontal page scroll`, pageWidth <= clientWidth + 1, `${pageWidth}/${clientWidth}`);
    check(`${label} method list stays visible`, m.dock && m.dock.display !== 'none' && m.dock.w > 100 && m.dock.h > 80, JSON.stringify(m.dock));
    check(`${label} method preview stays visible`, m.reader && m.reader.display !== 'none' && m.reader.h >= 96 && m.reader.h <= 140, JSON.stringify(m.reader));
    check(`${label} method list owns its scroll`, m.pane && /auto|scroll/.test(m.pane.overflowY) && m.pane.h > 50, JSON.stringify(m.pane));
    check(`${label} list and preview fit the rail`, m.rail && m.dock && m.reader && m.dock.bottom <= m.reader.y + 2 && m.reader.bottom <= m.rail.bottom + 2, `rail ${JSON.stringify(m.rail)} dock ${JSON.stringify(m.dock)} reader ${JSON.stringify(m.reader)}`);
    check(`${label} selected method has a title`, Boolean(m.title && m.title.h > 0), JSON.stringify(m.title));
  }
}

async function editor02() {
  for (const [width, height] of [[760, 800], [780, 800], [899, 800], [900, 800], [1440, 900]]) {
    const label = `${width}x${height}`;
    await openPlayground(width, height);
    const selected = await selectFirstMethod();
    check(`${label} a method row exists`, selected, 'first method row');
    const m = await measure({
      editor: '.editor-panel', rail: '.method-rail', dock: '.method-dock', pane: '.method-dock-pane',
      list: '.selected-methods', reader: '.method-reader', title: '.method-reader-title'
    });
    const pageWidth = await evaluate('document.documentElement.scrollWidth');
    const clientWidth = await evaluate('document.documentElement.clientWidth');
    check(`${label} method split has no horizontal page scroll`, pageWidth <= clientWidth + 1, `${pageWidth}/${clientWidth}`);
    check(`${label} method list stays visible`, m.dock && m.dock.display !== 'none' && m.dock.w > 100 && m.dock.h > 80, JSON.stringify(m.dock));
    check(`${label} method preview stays visible`, m.reader && m.reader.display !== 'none' && m.reader.h >= 96, JSON.stringify(m.reader));
    check(`${label} method list owns its scroll`, m.pane && /auto|scroll/.test(m.pane.overflowY) && m.pane.h > 50, JSON.stringify(m.pane));
    check(`${label} method list is bounded`, m.pane && m.pane.h < 400 && m.pane.scrollHeight < 1000, JSON.stringify(m.pane));
    check(`${label} selected method has a title`, Boolean(m.title && m.title.h > 0), JSON.stringify(m.title));
    check(`${label} editor and method rail stay side by side`, m.editor && m.rail && m.editor.x + m.editor.w <= m.rail.x + 2, `editor ${m.editor?.x}+${m.editor?.w} rail ${m.rail?.x}`);
    if (width === 780) {
      check(`${label} list and preview fit the rail`, m.rail && m.dock && m.reader && m.dock.bottom <= m.reader.y + 2 && m.reader.bottom <= m.rail.bottom + 2, `rail ${JSON.stringify(m.rail)} dock ${JSON.stringify(m.dock)} reader ${JSON.stringify(m.reader)}`);
    }
  }
}

try {
  if (card === 'phone02') await phone02();
  else if (card === 'phone02c') await phone02c();
  else if (card === 'editor02') await editor02();
  else throw Error(`Unknown card: ${card}`);
} catch (error) {
  check(`${card} check completed`, false, String(error?.message || error));
}

const failed = results.filter(item => !item.ok);
const report = { card, at: new Date().toISOString(), base, total: results.length, passed: results.length - failed.length, failed: failed.length, checks: results };
await mkdir(join(out, '..'), { recursive: true }).catch(() => {});
await writeFile(out, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ card, total: report.total, passed: report.passed, failed: report.failed, failures: failed.map(item => `${item.name}: ${item.detail}`) }, null, 2));
socket.close();
browser.kill();
await sleep(300);
await rm(profile, { recursive: true, force: true }).catch(() => {});
process.exit(failed.length ? 1 : 0);
