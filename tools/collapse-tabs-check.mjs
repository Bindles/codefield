/**
 * Focused browser check for the phase-2 collapse tab on the practice statement
 * column and the playground Method explorer no-collapse contract.
 * Usage: node tools/collapse-tabs-check.mjs http://127.0.0.1:8765
 * Requires the dev server and Microsoft Edge or Chrome.
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const base = (process.argv[2] || 'http://127.0.0.1:8765').replace(/\/$/, '');
const browser = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(path => existsSync(path));
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const profile = await mkdtemp(join(tmpdir(), 'cf-collapse-check-'));
const port = 9750 + Math.floor(Math.random() * 150);
const child = spawn(browser, ['--headless=new', '--disable-gpu', '--no-first-run', '--mute-audio', `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, 'about:blank'], { stdio: 'ignore' });
let version;
for (let i = 0; i < 80 && !version; i += 1) {
  try { version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await sleep(200); }
}
if (!version) { console.error('browser did not start'); process.exit(2); }
const ws = new WebSocket(version.webSocketDebuggerUrl);
await new Promise(resolve => { ws.onopen = resolve; });
let id = 0;
const pending = new Map();
const errors = [];
ws.onmessage = event => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const item = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) item.reject(Error(`${item.method}: ${message.error.message}`));
    else item.resolve(message.result);
  } else if (message.method === 'Runtime.exceptionThrown') {
    errors.push(message.params?.exceptionDetails?.exception?.description || message.params?.exceptionDetails?.text || 'exception');
  } else if (message.method === 'Log.entryAdded' && message.params?.entry?.level === 'error') {
    errors.push(message.params.entry.text);
  }
};
const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
  const messageId = ++id;
  pending.set(messageId, { resolve, reject, method });
  ws.send(JSON.stringify({ id: messageId, method, params, sessionId }));
});
const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const page = (method, params = {}) => send(method, params, sessionId);
const evaluate = async expression => {
  const result = await page('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result?.value;
};
const waitFor = async (expression, timeout = 15000) => {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    try { if (await evaluate(expression)) return; } catch {}
    await sleep(120);
  }
  throw Error(`timed out: ${expression}${errors.length ? `\nconsole: ${errors.join(' | ')}` : ''}`);
};
const click = async (x, y) => {
  await page('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await page('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
};
const key = async (keyName, code, windowsVirtualKeyCode, text = '') => {
  const base = { key: keyName, code, windowsVirtualKeyCode, nativeVirtualKeyCode: windowsVirtualKeyCode };
  if (text) { base.text = text; base.unmodifiedText = text; }
  await page('Input.dispatchKeyEvent', { type: 'keyDown', ...base });
  await page('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
};
const rect = selector => evaluate(`(() => { const el=document.querySelector(${JSON.stringify(selector)}); if(!el) return null; const r=el.getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height}; })()`);
const clickEl = async selector => {
  const r = await rect(selector);
  if (!r) throw Error(`missing ${selector}`);
  await click(r.x + r.w / 2, r.y + r.h / 2);
  await sleep(500);
};
const shot = async path => {
  const { data } = await page('Page.captureScreenshot', { format: 'png' });
  await writeFile(path, Buffer.from(data, 'base64'));
};
const results = [];
const check = (name, ok, detail = '') => results.push({ name, ok: Boolean(ok), detail });

await page('Page.enable');
await page('Runtime.enable');
await page('Log.enable');
await page('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
await page('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

// ── Statement column ──────────────────────────────────────────────────────
const openPractice = async () => {
  await waitFor(`document.readyState === 'complete'`);
  await waitFor(`!!document.querySelector('#quick-code')`, 20000);
  await waitFor(`document.querySelector('#problem-title')?.textContent.trim() !== 'Choose a problem'`, 20000);
  await waitFor(`!!document.querySelector('#statement-rail-tab')`, 20000);
  await sleep(700);
  await evaluate(`document.querySelector('#quick-code').click()`);
  await waitFor(`!document.querySelector('#problem-grid')?.hidden`, 20000);
  await sleep(900);
};
await page('Page.navigate', { url: `${base}/app/problems-v2.html?p=two-sum` });
await openPractice();
await evaluate(`(() => { try { localStorage.removeItem('codefield.brief-collapsed'); } catch {} return true; })()`);
await page('Page.reload');
await openPractice();

const readStatement = () => evaluate(`(() => {
  const s = document.querySelector('.statement');
  const t = document.querySelector('#statement-rail-tab');
  const g = document.querySelector('#problem-grid');
  const w = document.querySelector('.workbench');
  const hint = t?.querySelector('.collapsible-tab-hint');
  const r = s?.getBoundingClientRect();
  return {
    width: Math.round(r?.width || 0),
    grid: getComputedStyle(g).gridTemplateColumns,
    workbench: Math.round(w?.getBoundingClientRect().width || 0),
    collapsed: s?.classList.contains('is-collapsed'),
    body: document.body.className,
    expanded: t?.getAttribute('aria-expanded'),
    label: t?.getAttribute('aria-label'),
    tab: t ? [Math.round(t.getBoundingClientRect().width), Math.round(t.getBoundingClientRect().height)] : null,
    tabDisplay: t ? getComputedStyle(t).display : null,
    inert: [...s.children].filter(n => !n.classList.contains('statement-rail-tab')).every(n => n.inert),
    tabsHidden: getComputedStyle(s.querySelector('.statement-tabs')).display,
    stored: localStorage.getItem('codefield.brief-collapsed'),
    hintOpacity: hint ? Number(getComputedStyle(hint).opacity) : null,
    hintDisplay: hint ? getComputedStyle(hint).display : null,
    hintText: hint?.textContent.trim(),
    tabAnimation: t ? getComputedStyle(t).animationName : null,
    overflow: document.documentElement.scrollWidth - innerWidth
  };
})()`);
const setStatementOpen = async open => {
  const collapsed = await evaluate(`document.querySelector('.statement')?.classList.contains('is-collapsed')`);
  if (collapsed !== !open) {
    await clickEl('#statement-rail-tab');
    await sleep(500);
  }
};

const open = await readStatement();
check('statement starts open at the spec width', open.collapsed === false && open.width >= 340 && open.tabDisplay !== 'none' && open.expanded === 'true', JSON.stringify(open));
check('open tab reads Hide statement', /Hide statement/.test(open.label || ''), JSON.stringify(open));

await clickEl('#statement-rail-tab');
const closed = await readStatement();
check('tab collapses the statement to a 44px rail', closed.collapsed === true && Math.abs(closed.width - 44) <= 1, JSON.stringify(closed));
check('collapsed statement is inert and saved', closed.inert === true && closed.tabsHidden === 'none' && closed.stored === '1' && closed.expanded === 'false', JSON.stringify(closed));
check('the code column takes the released width', closed.workbench > open.workbench + 200, JSON.stringify({ open: open.workbench, closed: closed.workbench }));
check('return cue shows Open statement', closed.hintDisplay !== 'none' && closed.hintOpacity > 0.05 && /Open statement/.test(closed.hintText || '') && /statement-rail-call/.test(closed.tabAnimation || ''), JSON.stringify(closed));
await shot('.cache/statement-collapsed.png');

await sleep(4600);
const settled = await evaluate(`({ calling: document.body.classList.contains('statement-rail-calling'), opacity: Number(getComputedStyle(document.querySelector('#statement-rail-tab .collapsible-tab-hint')).opacity) })`);
check('pulse ends and leaves the tab lit', settled.calling === false, JSON.stringify(settled));

await clickEl('#statement-rail-tab');
const reopened = await readStatement();
const focusAfterOpen = await evaluate(`document.activeElement?.closest('.statement-tabs') ? 'statement-tab' : (document.activeElement?.id || document.activeElement?.tagName)`);
check('tab restores the statement column', reopened.collapsed === false && reopened.width >= 340 && reopened.stored === '0', JSON.stringify(reopened));
check('opening moves focus into the statement', focusAfterOpen === 'statement-tab', String(focusAfterOpen));

// Keyboard parity: Enter collapses, and focus lands on the tab.
await evaluate(`document.querySelector('#statement-rail-tab').focus()`);
await key('Enter', 'Enter', 13, '\r');
await sleep(500);
const keyboard = await readStatement();
const focusAfterCollapse = await evaluate(`document.activeElement?.id`);
check('Enter collapses and focus returns to the tab', keyboard.collapsed === true && focusAfterCollapse === 'statement-rail-tab', JSON.stringify({ keyboard, focusAfterCollapse }));

// Reload keeps the collapsed state.
await page('Page.reload');
await openPractice();
const restored = await readStatement();
check('reload restores the collapsed statement', restored.collapsed === true && Math.abs(restored.width - 44) <= 1, JSON.stringify(restored));

// Reduced motion keeps the label and drops the pulse.
await setStatementOpen(true);
await page('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
await setStatementOpen(false);
const reduced = await evaluate(`(() => { const h = document.querySelector('#statement-rail-tab .collapsible-tab-hint'); const t = document.querySelector('#statement-rail-tab'); return { collapsed: document.querySelector('.statement').classList.contains('is-collapsed'), display: getComputedStyle(h).display, opacity: Number(getComputedStyle(h).opacity), animations: h.getAnimations().length, tabAnimations: t.getAnimations().length, transition: getComputedStyle(document.querySelector('#problem-grid')).transitionDuration }; })()`);
check('reduced motion keeps a static open label', reduced.collapsed === true && reduced.display !== 'none' && reduced.opacity >= 0.99 && reduced.animations === 0 && reduced.tabAnimations === 0, JSON.stringify(reduced));
await setStatementOpen(true);
await page('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });

// Split band keeps the tab; the phone band hands it to Study/Code.
await page('Emulation.setDeviceMetricsOverride', { width: 900, height: 800, deviceScaleFactor: 1, mobile: false });
await sleep(700);
await setStatementOpen(true);
const split = await readStatement();
check('split band keeps the statement tab', split.tabDisplay !== 'none' && split.collapsed === false, JSON.stringify(split));
await page('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await sleep(800);
await evaluate(`document.querySelector('[data-practice-tab="study"]')?.click()`);
await sleep(500);
const phone = await readStatement();
check('phone hides the tab and shows the statement', phone.tabDisplay === 'none' && phone.collapsed === false && phone.width > 200 && phone.overflow <= 1, JSON.stringify(phone));
await page('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await sleep(700);

// ── Method explorer: no collapse ──────────────────────────────────────────
await page('Page.navigate', { url: `${base}/app/` });
await waitFor(`document.readyState === 'complete' && !!document.querySelector('textarea[aria-label="ruby code editor"]')`, 20000);
await sleep(700);
// Seed the retired key: boot must remove it and opening a method must keep it gone.
await evaluate(`(() => { try { localStorage.setItem('codefield.playground.method-card.v1','seeded'); } catch {} return true; })()`);
await page('Page.reload');
await waitFor(`document.readyState === 'complete' && !!document.querySelector('textarea[aria-label="ruby code editor"]')`, 20000);
// Type into the hydrated shared editor; the static placeholder resets on boot.
await waitFor(`document.documentElement.dataset.cfHydrated === '1' && !!document.querySelector('#editor .code-editor textarea.code-input')`, 20000);
await sleep(600);
const seeded = await evaluate(`({ old: localStorage.getItem('codefield.playground.method-card.v1') })`);
check('boot removes the retired method collapse key', seeded.old === null, JSON.stringify(seeded));
// Drive the real editor so the Method explorer lists Ruby String methods.
await evaluate(`(() => { const ta=document.querySelector('textarea[aria-label="ruby code editor"]'); ta.focus(); ta.select(); return true; })()`);
await page('Input.insertText', { text: 'word = "hello"\nword.ca' });
await evaluate(`(() => { const ta=document.querySelector('textarea[aria-label="ruby code editor"]'); const end=ta.value.length; ta.focus(); ta.setSelectionRange(end,end); ta.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText'})); return true; })()`);
await waitFor(`!!document.querySelector('#selected-methods button[data-method="capitalize"]')`, 15000);
await waitFor(`/Browse all · \\d+/.test(document.querySelector('.method-browse-all')?.textContent || '')`, 10000);
await sleep(300);

const readMethod = () => evaluate(`(() => {
  const reader = document.querySelector('.method-reader');
  const r = reader?.getBoundingClientRect();
  const body = document.querySelector('#method-reader-body');
  const dock = document.querySelector('#method-pane-methods .method-dock, .method-rail > .method-dock');
  return {
    hidden: reader?.hidden,
    height: Math.round(r?.height || 0),
    collapsed: reader?.classList.contains('is-collapsed'),
    tab: !!document.querySelector('#method-card-tab, .method-card-tab'),
    collapsedClass: !!document.querySelector('.is-card-collapsed'),
    close: !!document.querySelector('.method-reader-back'),
    rows: document.querySelectorAll('#selected-methods .selected-method').length,
    dockHeight: Math.round(dock?.getBoundingClientRect().height || 0),
    bodyDisplay: body ? getComputedStyle(body).display : null,
    stored: localStorage.getItem('codefield.playground.method-card.v1'),
    rail: reader?.closest('.method-rail')?.className || '',
    overflow: document.documentElement.scrollWidth - innerWidth
  };
})()`);
const openMethod = async () => {
  await evaluate(`document.querySelector('#selected-methods .selected-method')?.click()`);
  await waitFor(`!document.querySelector('.method-reader')?.hidden`, 8000);
  await sleep(600);
};

await openMethod();
const methodOpen = await readMethod();
check('method explorer opens with no collapse tab or Close control', methodOpen.hidden === false && methodOpen.height > 120 && methodOpen.tab === false && methodOpen.collapsed === false && methodOpen.collapsedClass === false && methodOpen.close === false, JSON.stringify(methodOpen));
check('method list stays visible', methodOpen.rows > 0 && methodOpen.rows <= 6, JSON.stringify(methodOpen));
check('method reader stays open and writes no collapse key', methodOpen.bodyDisplay !== 'none' && methodOpen.stored === null && /is-reading/.test(methodOpen.rail), JSON.stringify(methodOpen));
await sleep(300);
const methodStillOpen = await readMethod();
check('selected method stays open after a pause', methodStillOpen.hidden === false && methodStillOpen.collapsed === false && methodStillOpen.bodyDisplay !== 'none', JSON.stringify(methodStillOpen));

await page('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await sleep(700);
if (await evaluate(`document.querySelector('.method-reader')?.hidden !== false`)) await openMethod();
const phoneMethod = await readMethod();
check('phone method reader opens without sideways overflow', phoneMethod.hidden === false && phoneMethod.collapsed === false && phoneMethod.tab === false && phoneMethod.rows > 0 && phoneMethod.overflow <= 1, JSON.stringify(phoneMethod));
await page('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await sleep(500);

check('no console exceptions', errors.length === 0, errors.join(' | '));

console.log(JSON.stringify({ passed: results.filter(result => result.ok).length, total: results.length, results }, null, 1));
ws.close();
child.kill();
await sleep(300);
await rm(profile, { recursive: true, force: true }).catch(() => {});
process.exit(results.every(result => result.ok) ? 0 : 1);
