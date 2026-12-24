/**
 * Focused browser check for the Playground workspace rail.
 * Usage: node tools/playground-rail-check.mjs http://127.0.0.1:8765
 * Requires the dev server and Microsoft Edge (or Chrome).
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const base = (process.argv[2] || 'http://127.0.0.1:8765').replace(/\/$/, '');
const browser = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(path => existsSync(path));
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const profile = await mkdtemp(join(tmpdir(), 'cf-play-rail-'));
const port = 9820 + Math.floor(Math.random() * 100);
const child = spawn(browser, ['--headless=new', '--disable-gpu', '--no-first-run', '--mute-audio', `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, 'about:blank'], { stdio: 'ignore' });
let version;
for (let i = 0; i < 100 && !version; i += 1) { try { version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await sleep(150); } }
if (!version) { console.error('browser did not start'); process.exit(2); }
const ws = new WebSocket(version.webSocketDebuggerUrl);
await new Promise(resolve => { ws.onopen = resolve; });
let id = 0;
const pending = new Map();
const errors = [];
ws.onmessage = event => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const item = pending.get(message.id); pending.delete(message.id);
    if (message.error) item.reject(Error(message.error.message)); else item.resolve(message.result);
  } else if (message.method === 'Runtime.exceptionThrown') errors.push(message.params?.exceptionDetails?.exception?.description || message.params?.exceptionDetails?.text || 'exception');
  else if (message.method === 'Log.entryAdded' && message.params?.entry?.level === 'error') errors.push(message.params.entry.text);
};
const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => { const messageId = ++id; pending.set(messageId, { resolve, reject }); ws.send(JSON.stringify({ id: messageId, method, params, sessionId })); });
const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const page = (method, params = {}) => send(method, params, sessionId);
const evaluate = async expression => { const result = await page('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text); return result.result?.value; };
const waitFor = async (expression, timeout = 12000) => { const start = Date.now(); while (Date.now() - start < timeout) { if (await evaluate(expression)) return; await sleep(120); } throw Error(`timed out: ${expression}`); };
const rect = selector => evaluate(`(() => { const el=document.querySelector(${JSON.stringify(selector)}); if(!el) return null; const r=el.getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height}; })()`);
const clickTab = async () => { const selector = await evaluate(`document.body.classList.contains('playground-rail-collapsed')`)?'#workspace-switch':'#playground-rail-tab'; await waitFor(`!!document.querySelector(${JSON.stringify(selector)})`, 8000); const r = await rect(selector); if (!r) throw Error('tab missing'); const x = r.x + r.w / 2, y = r.y + r.h / 2; await page('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 }); await page('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 }); await sleep(500); };
const shot = async path => { const { data } = await page('Page.captureScreenshot', { format: 'png' }); await writeFile(path, Buffer.from(data, 'base64')); };
const state = () => evaluate(`(() => { const rail=document.querySelector('.rail'), tab=document.querySelector('#playground-rail-tab'), menu=document.querySelector('#playground-rail-menu'), view=document.querySelector('.rail-view'); const r=rail?.getBoundingClientRect(), t=tab?.getBoundingClientRect(); return { rail:r?Math.round(r.width):null, tab:t?[Math.round(t.width),Math.round(t.height)]:null, expanded:tab?.getAttribute('aria-expanded')||null, key:localStorage.getItem('codefield.playground.rail.v1'), body:document.body.className, menuDisplay:menu?getComputedStyle(menu).display:null, viewDisplay:view?getComputedStyle(view).display:null, inert:menu?menu.inert:null, focus:document.activeElement?.id||document.activeElement?.className||'', label:tab?.textContent.replace(/\s+/g,' ').trim()||'' }; })()`);
await page('Page.enable'); await page('Runtime.enable'); await page('Log.enable'); await page('Network.enable');
await page('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
await page('Page.navigate', { url: `${base}/app/index.html` });
await waitFor(`document.readyState === 'complete' && !!document.querySelector('#playground-rail-tab')`);
await sleep(900);
const results = []; const check = (name, ok, detail = '') => results.push({ name, ok: Boolean(ok), detail });
const open = await state(); check('open rail is 80px', Math.abs(open.rail - 80) <= 1, JSON.stringify(open)); check('tab starts expanded', open.expanded === 'true' && open.menuDisplay !== 'none', JSON.stringify(open));
await clickTab(); const collapsed = await state();
check('real click collapses to the 44px handle', Math.abs(collapsed.rail - 44) <= 1 && collapsed.tab[0] > 0, JSON.stringify(collapsed));
check('collapsed state is saved', collapsed.key === '1' && collapsed.expanded === 'false', JSON.stringify(collapsed));
check('menu is hidden and inert', collapsed.menuDisplay === 'none' && collapsed.inert === true, JSON.stringify(collapsed));
check('handle carries the return label', await evaluate(`document.querySelector('#workspace-switch')?.getAttribute('aria-label') === 'Open workspace menu'`), JSON.stringify(collapsed));
check('focus stays on the handle', collapsed.focus === 'workspace-switch', JSON.stringify(collapsed));
await shot('.cache/playground-rail-collapsed.png');
await page('Page.reload'); await waitFor(`document.readyState === 'complete' && !!document.querySelector('#playground-rail-tab')`); await sleep(800);
const restored = await state(); check('reload restores the collapsed rail', Math.abs(restored.rail - 44) <= 1 && restored.expanded === 'false', JSON.stringify(restored));
await clickTab(); const reopened = await state();
check('real click opens the rail', Math.abs(reopened.rail - 80) <= 1 && reopened.expanded === 'true' && reopened.key === '0', JSON.stringify(reopened));
check('opening focuses the current destination', /rail-item active/.test(reopened.focus), JSON.stringify(reopened));
await clickTab(); await page('Page.navigate', { url: `${base}/app/learn.html` }); await waitFor(`document.readyState === 'complete' && !!document.querySelector('.unified-header')`); await sleep(500);
const elsewhere = await evaluate(`localStorage.getItem('codefield.playground.rail.v1')`); check('preference is shared with other routes', elsewhere === '1', String(elsewhere));
await page('Page.navigate', { url: `${base}/app/index.html` }); await waitFor(`document.readyState === 'complete' && !!document.querySelector('#playground-rail-tab')`); await sleep(800);
const returned = await state(); check('returning to Playground keeps the rail collapsed', Math.abs(returned.rail - 44) <= 1 && returned.expanded === 'false', JSON.stringify(returned));
await page('Emulation.setDeviceMetricsOverride', { width: 1099, height: 900, deviceScaleFactor: 1, mobile: false }); await sleep(700);
const narrow = await evaluate(`(() => ({ tab:getComputedStyle(document.querySelector('#playground-rail-tab')).display, rail:getComputedStyle(document.querySelector('.rail')).display, overflow:document.documentElement.scrollWidth - innerWidth }))()`);
check('below 1100 the tab and rail stay hidden', narrow.rail === 'none' && narrow.overflow <= 1, JSON.stringify(narrow));
await page('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false }); await sleep(700);
const wideAgain = await state(); check('returning to desktop restores the collapsed handle', Math.abs(wideAgain.rail - 44) <= 1 && wideAgain.expanded === 'false', JSON.stringify(wideAgain));
await clickTab();
for (const [width, expected] of [[1279, 72], [1280, 80], [1100, 72]]) {
  await page('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false });
  await sleep(350);
  const openWidth = await evaluate(`Math.round(document.querySelector('.rail').getBoundingClientRect().width)`);
  check(`open rail is ${expected}px at ${width}`, Math.abs(openWidth - expected) <= 1, `${openWidth}px`);
}
await page('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await sleep(350);
await clickTab();
// The static tab and inline scripts must agree before the module arrives.
await page('Network.setCacheDisabled', { cacheDisabled: true });
await page('Network.setBlockedURLs', { urls: ['*route-index*.bundle.js'] });
await page('Page.navigate', { url: `${base}/app/index.html?rail=first-paint` });
await waitFor(`document.readyState !== 'loading' && !!document.querySelector('#playground-rail-tab')`);
await sleep(350);
const firstPaint = await evaluate(`(() => { const tab=document.querySelector('#playground-rail-tab'); const rail=document.querySelector('.rail').getBoundingClientRect(); const menu=document.querySelector('#playground-rail-menu'); return { rail:Math.round(rail.width), expanded:tab.getAttribute('aria-expanded'), label:tab.getAttribute('aria-label'), title:tab.title, menu:getComputedStyle(menu).display, body:document.body.className }; })()`);
check('stored collapse sets the static handle before the module', Math.abs(firstPaint.rail - 44) <= 1 && firstPaint.expanded === 'false' && firstPaint.label === 'Open menu' && firstPaint.title === 'Open menu' && firstPaint.menu === 'none', JSON.stringify(firstPaint));
await page('Network.setBlockedURLs', { urls: [] });
check('no page errors', errors.length === 0, JSON.stringify(errors));
for (const result of results) console.log(`${result.ok ? 'PASS' : 'FAIL'} ${result.name}${result.ok ? '' : ` :: ${result.detail}`}`);
console.log(`${results.filter(result => result.ok).length}/${results.length} checks passed`);
ws.close(); child.kill(); await rm(profile, { recursive: true, force: true }).catch(() => {});
process.exit(results.every(result => result.ok) ? 0 : 1);
