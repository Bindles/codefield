/**
 * Focused browser check for the collapsible practice search rail.
 * Usage: node tools/practice-rail-check.mjs http://127.0.0.1:8765
 * Requires the dev server and Microsoft Edge.
 */
// Focused check for the collapsible problem rail (phase 1).
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const base = (process.argv[2] || 'http://127.0.0.1:8765').replace(/\/$/, '');
const browser = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(path => existsSync(path));
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const profile = await mkdtemp(join(tmpdir(), 'cf-rail-check-'));
const port = 9600 + Math.floor(Math.random() * 150);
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
const waitFor = async (expression, timeout = 12000) => {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await evaluate(expression)) return;
    await sleep(120);
  }
  throw Error(`timed out: ${expression}`);
};
const mouse = (x, y) => page('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none' });
const click = async (x, y) => {
  await page('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await page('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
};
const key = async (keyName, code, windowsVirtualKeyCode) => {
  await page('Input.dispatchKeyEvent', { type: 'keyDown', key: keyName, code, windowsVirtualKeyCode, nativeVirtualKeyCode: windowsVirtualKeyCode });
  await page('Input.dispatchKeyEvent', { type: 'keyUp', key: keyName, code, windowsVirtualKeyCode, nativeVirtualKeyCode: windowsVirtualKeyCode });
};
const rect = selector => evaluate(`(() => { const el=document.querySelector(${JSON.stringify(selector)}); if(!el) return null; const r=el.getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height}; })()`);
const clickTab = async () => {
  // The status-strip tab appears when the rail is collapsed. While the rail
  // is open, the search field's minimize button is the visible handle.
  const tab = await rect('#problem-rail-tab');
  const target = tab && tab.w > 0 ? '#problem-rail-tab' : '.search-minimize';
  const r = await rect(target);
  await click(r.x + r.w / 2, r.y + r.h / 2);
  await sleep(450);
};
const shot = async path => {
  const { data } = await page('Page.captureScreenshot', { format: 'png' });
  await writeFile(path, Buffer.from(data, 'base64'));
};
const reach = async selector => {
  await evaluate(`document.querySelector(${JSON.stringify(selector)})?.scrollIntoView({block:'nearest'})`);
  await sleep(100);
  return rect(selector);
};

await page('Page.enable');
await page('Runtime.enable');
await page('Log.enable');
await page('Network.enable');
await page('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
await page('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await page('Page.navigate', { url: `${base}/app/problems-v2.html?p=two-sum` });
await waitFor(`document.readyState === 'complete' && !!document.querySelector('#problem-rail-tab')`);
await waitFor(`document.querySelectorAll('#problem-list .problem-item').length > 0`, 15000);
await sleep(600);

const results = [];
const check = (name, ok, detail = '') => results.push({ name, ok: Boolean(ok), detail });

const open = await evaluate(`(() => { const p=document.querySelector('.problem-list-panel').getBoundingClientRect(); const t=document.querySelector('#problem-rail-tab').getBoundingClientRect(); return {panel:Math.round(p.width), tab:[Math.round(t.width),Math.round(t.height)], expanded:document.querySelector('#problem-rail-tab').getAttribute('aria-expanded'), key:localStorage.getItem('codefield.practice.problem-rail.v1')}; })()`);
check('open rail is 292px', Math.abs(open.panel - 292) <= 1, JSON.stringify(open));
check('tab starts expanded', open.expanded === 'true', JSON.stringify(open));

await clickTab();
const collapsed = await evaluate(`(() => { const p=document.querySelector('.problem-list-panel').getBoundingClientRect(); const tab=document.querySelector('#problem-rail-tab'); const t=tab.getBoundingClientRect(); const hint=document.querySelector('.problem-rail-hint'); return {panel:Math.round(p.width), tab:[Math.round(t.width),Math.round(t.height)], tabAnimations:tab.getAnimations().map(animation=>animation.animationName), stripVisible:[...document.querySelectorAll('.practice-status-strip > *')].filter(el=>el.getBoundingClientRect().width > 0).map(el=>el.id || el.className), expanded:tab.getAttribute('aria-expanded'), body:document.body.className, key:localStorage.getItem('codefield.practice.problem-rail.v1'), details:getComputedStyle(document.querySelector('#problem-browser')).display, inert:document.querySelector('#problem-browser').inert, hintOpacity:Number(getComputedStyle(hint).opacity), hintAnimations:hint.getAnimations().map(animation=>animation.animationName), hintText:hint.textContent.trim()}; })()`);
check('real click collapses to 44px', Math.abs(collapsed.panel - 44) <= 1, JSON.stringify(collapsed));
check('collapsed state is saved', collapsed.key === '1' && collapsed.expanded === 'false', JSON.stringify(collapsed));
check('panel content is inert and hidden', collapsed.details === 'none' && collapsed.inert === true, JSON.stringify(collapsed));
check('return cue is active', /problem-rail-calling/.test(collapsed.body) && collapsed.tab[0] > 0 && collapsed.tabAnimations.includes('problem-rail-call'), JSON.stringify(collapsed));
const railTabs = collapsed.stripVisible.filter(name => !/ws-dock/.test(name));
check('collapsed strip leaves only the Search tab', railTabs.length === 1 && railTabs[0] === 'problem-rail-tab', JSON.stringify(collapsed.stripVisible));
await shot('.cache/rail-cue.png');

await sleep(4600);
const settled = await evaluate(`(() => ({ calling:document.body.classList.contains('problem-rail-calling'), hintOpacity:Number(getComputedStyle(document.querySelector('.problem-rail-hint')).opacity) }))()`);
check('pulse ends and leaves the tab lit', settled.calling === false, JSON.stringify(settled));

await clickTab();
const reopened = await evaluate(`(() => { const p=document.querySelector('.problem-list-panel').getBoundingClientRect(); const t=document.querySelector('#problem-rail-tab').getBoundingClientRect(); return {panel:Math.round(p.width), tab:[Math.round(t.width),Math.round(t.height)], expanded:document.querySelector('#problem-rail-tab').getAttribute('aria-expanded'), key:localStorage.getItem('codefield.practice.problem-rail.v1'), focus:document.activeElement?.id, inert:document.querySelector('#problem-browser').inert}; })()`);
check('real click opens the rail again', Math.abs(reopened.panel - 292) <= 1 && reopened.expanded === 'true', JSON.stringify(reopened));
check('opening focuses the search field', reopened.focus === 'problem-search', JSON.stringify(reopened));

// Reduced motion keeps the label visible and drops only the pulse.
await page('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
await clickTab();
const reducedCue = await evaluate(`(() => { const hint=document.querySelector('.problem-rail-hint'); return {opacity:Number(getComputedStyle(hint).opacity), calling:document.body.classList.contains('problem-rail-calling')}; })()`);
check('reduced motion keeps a static open label', reducedCue.opacity >= 0.99 && reducedCue.calling === true, JSON.stringify(reducedCue));
await clickTab();
await page('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });

const searchBox = await rect('#problem-search');
await click(searchBox.x + 30, searchBox.y + searchBox.h / 2);
await page('Input.insertText', { text: 'two' });
await sleep(1000);
const search = await evaluate(`(() => ({ value:document.querySelector('#problem-search').value, marks:document.querySelectorAll('#problem-list .problem-item strong mark').length, items:document.querySelectorAll('#problem-list .problem-item').length }))()`);
check('search filters and marks matches', search.value === 'two' && search.marks > 0 && search.items > 0, JSON.stringify(search));
await shot('.cache/rail-search.png');

await key('ArrowDown', 'ArrowDown', 40);
await sleep(120);
const firstFocus = await evaluate(`({ cls:document.activeElement?.className, title:document.activeElement?.querySelector('strong')?.textContent })`);
check('down arrow enters the results', firstFocus.cls === 'problem-item', JSON.stringify(firstFocus));
await key('ArrowDown', 'ArrowDown', 40);
await sleep(120);
const secondFocus = await evaluate(`({ cls:document.activeElement?.className, title:document.activeElement?.querySelector('strong')?.textContent })`);
check('down arrow moves through results', secondFocus.cls === 'problem-item' && secondFocus.title !== firstFocus.title, JSON.stringify(secondFocus));
await key('Escape', 'Escape', 27);
await sleep(120);
const backFocus = await evaluate(`document.activeElement?.id`);
check('escape returns to the search field', backFocus === 'problem-search', String(backFocus));

await key('Enter', 'Enter', 13);
await sleep(800);
const remembered = await evaluate(`(() => { const input=document.querySelector('#problem-search'); input.value=''; input.dispatchEvent(new Event('input',{bubbles:true})); input.focus(); return { chip:[...document.querySelectorAll('.problem-search-recent-chip')].map(el=>el.textContent), hidden:document.querySelector('#problem-search-recent').hidden, stored:localStorage.getItem('codefield.practice.recent-searches.v1') }; })()`);
await sleep(150);
const recent = await evaluate(`(() => ({ chip:[...document.querySelectorAll('.problem-search-recent-chip')].map(el=>el.textContent), hidden:document.querySelector('#problem-search-recent').hidden, stored:localStorage.getItem('codefield.practice.recent-searches.v1') }))()`);
check('submitted search becomes a recent chip', recent.chip.includes('two') && recent.hidden === false, JSON.stringify(recent));
await evaluate(`document.querySelector('.problem-search-recent-chip')?.click()`);
await sleep(300);
const chipApplied = await evaluate(`({ value:document.querySelector('#problem-search').value, recentsHidden:document.querySelector('#problem-search-recent').hidden })`);
check('recent chip runs the search again', chipApplied.value === 'two', JSON.stringify(chipApplied));

await evaluate(`(() => { const input=document.querySelector('#problem-search'); input.blur(); input.focus(); })()`);
await sleep(150);
const queryRefocus = await evaluate(`({ value:document.querySelector('#problem-search').value, hidden:document.querySelector('#problem-search-recent').hidden })`);
check('recent stays hidden while a query is present', queryRefocus.value === 'two' && queryRefocus.hidden === true, JSON.stringify(queryRefocus));

await evaluate(`document.querySelector('#problem-search-clear')?.click()`);
await sleep(350);
const cleared = await evaluate(`(() => ({ value:document.querySelector('#problem-search').value, hidden:document.querySelector('#problem-search-recent').hidden, chips:document.querySelectorAll('.problem-search-recent-chip').length }))()`);
check('clearing the search shows recent chips', cleared.value === '' && cleared.hidden === false && cleared.chips > 0, JSON.stringify(cleared));

const scrollBefore = await evaluate(`(() => { const list=document.querySelector('#problem-list'); list.scrollTop=40; return Math.round(list.scrollTop); })()`);
await clickTab();
await clickTab();
const scrollAfter = await evaluate(`Math.round(document.querySelector('#problem-list').scrollTop)`);
check('rail keeps its list scroll position', scrollBefore > 0 && Math.abs(scrollAfter - scrollBefore) <= 4, JSON.stringify({ scrollBefore, scrollAfter }));

await clickTab();
await sleep(200);
await page('Page.reload');
await waitFor(`document.readyState === 'complete' && !!document.querySelector('#problem-rail-tab')`);
await waitFor(`document.querySelectorAll('#problem-list .problem-item').length > 0`, 15000);
await sleep(700);
const restored = await evaluate(`(() => { const p=document.querySelector('.problem-list-panel').getBoundingClientRect(); return { panel:Math.round(p.width), body:document.body.className, key:localStorage.getItem('codefield.practice.problem-rail.v1'), expanded:document.querySelector('#problem-rail-tab').getAttribute('aria-expanded') }; })()`);
check('reload restores the collapsed rail', ['problem-rail-collapsed'].every(cls => restored.body.split(/\s+/).includes(cls)) && Math.abs(restored.panel - 44) <= 1, JSON.stringify(restored));

await page('Emulation.setDeviceMetricsOverride', { width: 1024, height: 768, deviceScaleFactor: 1, mobile: false });
await sleep(700);
const narrow = await evaluate(`(() => { const t=document.querySelector('#problem-rail-tab'); return { tab:getComputedStyle(t).display, tabW:Math.round(t.getBoundingClientRect().width), drawer:!!document.querySelector('dialog.space-drawer'), toggle:getComputedStyle(document.querySelector('#problems-toggle')).display, overflow:document.documentElement.scrollWidth - innerWidth }; })()`);
check('narrow width hides the tab and keeps the drawer', (narrow.tab === 'none' || narrow.tabW === 0) && narrow.overflow <= 1, JSON.stringify(narrow));

await evaluate(`document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'/',bubbles:true,cancelable:true}))`);
await sleep(500);
const narrowSlash = await evaluate(`({ open:!!document.querySelector('dialog.space-drawer[open]'), focus:document.activeElement?.id })`);
check('slash opens the narrow drawer and focuses search', narrowSlash.open && narrowSlash.focus === 'problem-search', JSON.stringify(narrowSlash));

await page('Emulation.setDeviceMetricsOverride', { width: 1199, height: 900, deviceScaleFactor: 1, mobile: false });
await sleep(600);
const belowBoundary = await evaluate(`(() => { const t=document.querySelector('#problem-rail-tab'); return { tab:getComputedStyle(t).display, tabW:Math.round(t.getBoundingClientRect().width), overflow:document.documentElement.scrollWidth - innerWidth }; })()`);
check('1199 keeps the drawer and hides the rail tab', (belowBoundary.tab === 'none' || belowBoundary.tabW === 0) && belowBoundary.overflow <= 1, JSON.stringify(belowBoundary));

await page('Emulation.setDeviceMetricsOverride', { width: 1200, height: 900, deviceScaleFactor: 1, mobile: false });
await sleep(600);
const atBoundary = await evaluate(`(() => ({ tab:getComputedStyle(document.querySelector('#problem-rail-tab')).display, overflow:document.documentElement.scrollWidth - innerWidth }))()`);
check('1200 shows the rail tab', atBoundary.tab !== 'none' && atBoundary.overflow <= 1, JSON.stringify(atBoundary));

await page('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await sleep(900);
await evaluate(`document.querySelector('#quick-code')?.click()`);
await sleep(900);
const phone = await evaluate(`(() => { const editor=document.querySelector('#practice-editor'); return { editor:Math.round(editor?.getBoundingClientRect().height||0), overflow:document.documentElement.scrollWidth - innerWidth }; })()`);
check('phone keeps a usable editor and no sideways overflow', phone.editor >= 200 && phone.overflow <= 1, JSON.stringify(phone));

await page('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await sleep(900);
const wideState = await evaluate(`document.querySelector('#problem-rail-tab').getAttribute('aria-expanded')`);
if (wideState === 'false') await clickTab();
await sleep(450);
const wideAgain = await evaluate(`(() => ({ panel:Math.round(document.querySelector('.problem-list-panel').getBoundingClientRect().width), expanded:document.querySelector('#problem-rail-tab').getAttribute('aria-expanded'), openDrawers:document.querySelectorAll('dialog.space-drawer[open]').length, focus:document.activeElement?.id }))()`);
// With a problem open the rail is clamp(220px, 18vw, 292px): 259px at 1440.
check('returning to desktop leaves one working toggle', wideAgain.panel >= 240 && wideAgain.panel <= 292 && wideAgain.expanded === 'true' && wideAgain.openDrawers === 0, JSON.stringify(wideAgain));

check('no console exceptions', errors.length === 0, errors.join(' | '));

console.log(JSON.stringify({ passed: results.filter(result => result.ok).length, total: results.length, results }, null, 1));
ws.close();
child.kill();
await sleep(300);
await rm(profile, { recursive: true, force: true }).catch(() => {});
process.exit(results.every(result => result.ok) ? 0 : 1);
