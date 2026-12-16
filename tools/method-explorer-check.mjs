/**
 * Focused browser check for the Method explorer.
 * Usage: node tools/method-explorer-check.mjs http://127.0.0.1:8765
 * Requires the dev server and Microsoft Edge or Google Chrome.
 *
 * It drives the real editor and the real DOM. It does not use a fixture page or
 * a model of the UI. The check covers the no-collapse contract, the six-row
 * shortlist, the sticky transform, the full-list dialog, full modal text,
 * Escape focus return, and console/request errors at 1440 and 390.
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const base = (process.argv[2] || 'http://127.0.0.1:8765').replace(/\/$/, '');
// Fixed contract: these 30 Ruby String methods must appear in the full list at
// every width. The runtime may add more methods; this subset stays stable.
const METHOD_FIXTURE = [
  'capitalize', 'chars', 'chomp', 'chop', 'count', 'downcase', 'empty?',
  'end_with?', 'gsub', 'include?', 'index', 'length', 'lines', 'match?',
  'next', 'ord', 'reverse', 'rindex', 'scan', 'size', 'slice', 'split',
  'start_with?', 'strip', 'sub', 'succ', 'to_i', 'to_s', 'to_sym', 'upcase'
];
const candidates = [
  process.env.CODECHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
].filter(Boolean);
const browserPath = candidates.find(path => existsSync(path));
if (!browserPath) {
  console.error('No Chrome or Edge found. Set CODECHROME_PATH.');
  process.exit(2);
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const profile = await mkdtemp(join(tmpdir(), 'cf-method-check-'));
const port = 9900 + Math.floor(Math.random() * 90);
const child = spawn(browserPath, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--disable-extensions', '--mute-audio', '--hide-scrollbars',
  `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, 'about:blank'
], { stdio: 'ignore' });

let version;
for (let attempt = 0; attempt < 80 && !version; attempt += 1) {
  try { version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await sleep(200); }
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
const events = [];
const requestUrls = new Map();
socket.onmessage = event => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const item = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) item.reject(Error(message.error.message));
    else item.resolve(message.result);
    return;
  }
  if (message.method) {
    events.push(message);
    if (message.method === 'Network.requestWillBeSent') requestUrls.set(message.params.requestId, message.params.request.url);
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
const waitFor = async (expression, timeout = 15000) => {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    if (await evaluate(expression)) return;
    await sleep(120);
  }
  throw Error(`Timed out waiting for ${expression}`);
};
const rect = selector => evaluate(`(() => { const el=document.querySelector(${JSON.stringify(selector)}); if(!el) return null; const r=el.getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height}; })()`);
const click = async (x, y) => {
  await page('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await page('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
};
const key = async (keyName, code, windowsVirtualKeyCode, modifiers = 0) => {
  await page('Input.dispatchKeyEvent', { type: 'keyDown', key: keyName, code, windowsVirtualKeyCode, nativeVirtualKeyCode: windowsVirtualKeyCode, modifiers });
  await page('Input.dispatchKeyEvent', { type: 'keyUp', key: keyName, code, windowsVirtualKeyCode, nativeVirtualKeyCode: windowsVirtualKeyCode, modifiers });
};
const clickSelector = async selector => {
  await evaluate(`document.querySelector(${JSON.stringify(selector)})?.scrollIntoView({block:'center', inline:'center'})`);
  await sleep(120);
  const box = await rect(selector);
  if (!box) throw Error(`Missing element: ${selector}`);
  await click(box.x + box.w / 2, box.y + box.h / 2);
  await sleep(120);
};
const errorsSince = mark => [...new Set(events.slice(mark)
  .filter(event => event.method === 'Runtime.exceptionThrown' || (event.method === 'Log.entryAdded' && event.params?.entry?.level === 'error'))
  .map(event => event.params?.exceptionDetails?.exception?.description || event.params?.entry?.text)
  .filter(Boolean))];
const failedSince = mark => [...new Set(events.slice(mark)
  .filter(event => {
    if (event.method !== 'Network.loadingFailed' || event.params?.canceled) return false;
    const url = requestUrls.get(event.params.requestId) || '';
    return url.startsWith(base);
  })
  .map(event => event.params?.errorText || 'request failed'))];

const results = [];
let buildModule = '';
const check = (name, ok, detail = '') => results.push({ name, ok: Boolean(ok), detail });

async function setViewport(width, height) {
  await page('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
}

async function load() {
  const token = String(Date.now()) + '-' + Math.random().toString(36).slice(2, 7);
  await page('Page.navigate', { url: `${base}/app/?method-check=${token}` });
  // Do not let the previous viewport's DOM satisfy this wait while the next
  // navigation is still in flight.
  await waitFor(`location.search.includes('method-check=${token}') && document.readyState === 'complete' && !!document.querySelector('textarea[aria-label="ruby code editor"]')`);
  buildModule = await evaluate(`document.querySelector('script[type="module"]')?.src || ''`);
  await sleep(500);
}

async function typeCode() {
  // Focus the real textarea and replace its selected text. A coordinate click
  // is unreliable at 390 px, where the editor sits below sticky chrome.
  const focused = await evaluate(`(() => {
    const ta=document.querySelector('textarea[aria-label="ruby code editor"]');
    if(!ta)return false;
    ta.focus();ta.select();return document.activeElement===ta;
  })()`);
  if (!focused) throw Error('Editor textarea could not take focus.');
  await page('Input.insertText', { text: 'word = "hello"\nword.ca' });
  // Some headless runs leave the caret at the start after insertText, so the
  // delayed inference pass sees an empty expression. Put the real caret back
  // at the end and let the editor's own input handler run.
  await evaluate(`(() => { const ta=document.querySelector('textarea[aria-label="ruby code editor"]'); if(!ta)return false; ta.focus(); const end=ta.value.length; ta.setSelectionRange(end,end); ta.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText'})); return true; })()`);
  try {
    await waitFor(`!!document.querySelector('#selected-methods button[data-method="capitalize"]')`, 6000);
  } catch {
    // A fresh headless page can move focus during its first paint. Re-focus
    // the real editor once before giving up on the keyboard path.
    await evaluate(`(() => { const ta=document.querySelector('textarea[aria-label="ruby code editor"]'); ta?.focus(); ta?.select(); return true; })()`);
    await page('Input.insertText', { text: 'word = "hello"\nword.ca' });
    await evaluate(`(() => { const ta=document.querySelector('textarea[aria-label="ruby code editor"]'); if(!ta)return false; ta.focus(); const end=ta.value.length; ta.setSelectionRange(end,end); ta.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText'})); return true; })()`);
    try {
      await waitFor(`!!document.querySelector('#selected-methods button[data-method="capitalize"]')`, 15000);
    } catch {
      // The first insert can be lost when the page moves focus during its
      // first paint. Verify the real textarea value before filtering.
      const typed = await evaluate(`document.querySelector('textarea[aria-label="ruby code editor"]')?.value.includes('word.ca') || false`);
      if (!typed) {
        await evaluate(`(() => { const ta=document.querySelector('textarea[aria-label="ruby code editor"]'); if(!ta)return false; ta.focus(); ta.select(); document.execCommand('insertText', false, 'word = "hello"\\nword.ca'); return true; })()`);
        await sleep(350);
      }
      // On a busy page the first six rows can be owned by another active row.
      // Filtering is a real user action and proves the method is available.
      await evaluate(`(() => { const q=document.querySelector('#selected-search'); if(!q)return false; q.value='capitalize'; q.dispatchEvent(new Event('input',{bubbles:true})); return true; })()`);
      await waitFor(`!!document.querySelector('#selected-methods button[data-method="capitalize"]')`, 8000);
      await evaluate(`(() => { const q=document.querySelector('#selected-search'); if(!q)return false; q.value=''; q.dispatchEvent(new Event('input',{bubbles:true})); return true; })()`);
      await sleep(120);
    }
  }
  // Ruby adds official methods after the local list first paints. Wait for a
  // stable count; the modal must match whatever full list was available.
  await waitFor(`/Browse all · \\d+/.test(document.querySelector('.method-browse-all')?.textContent || '')`, 10000);
}

async function openBrowse() {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    await clickSelector('.method-browse-all');
    try { await waitFor(`!!document.querySelector('.method-explorer-dialog[open]')`, 1800); return; } catch { await sleep(180); }
  }
  throw Error('Browse-all dialog did not open after four clicks.');
}

async function openInline() {
  // Inference/hydration can rebuild the six-row list as the row is clicked.
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const ready = await evaluate(`!!document.querySelector('#selected-methods button[data-method="capitalize"]')`);
    if (ready) {
      try {
        await clickSelector('#selected-methods button[data-method="capitalize"]');
        await waitFor(`!!document.querySelector('.method-reader:not([hidden])')`);
        // Confirm the click pinned the reader before the state check.
        await waitFor(`!!document.querySelector('.method-reader:not([hidden])') && document.querySelector('#selected-methods button.is-active')?.dataset.method === 'capitalize'`, 1000);
        return;
      } catch {}
    }
    await sleep(220);
  }
  const debug = await evaluate(`(() => ({ rows:[...document.querySelectorAll('#selected-methods button.selected-method')].map(b=>b.dataset.method), query:document.querySelector('#selected-search')?.value, message:document.querySelector('#selected-message')?.textContent, value:document.querySelector('textarea[aria-label="ruby code editor"]')?.value }))()`);
  throw Error('capitalize stayed outside the six-row shortlist: ' + JSON.stringify(debug));
}

async function checkViewport(label, width, height, mark) {
  await setViewport(width, height);
  // localStorage is unavailable on about:blank; open the app origin first.
  const origin = await evaluate(`location.origin`);
  if (origin !== base) {
    await page('Page.navigate', { url: `${base}/app/` });
    await waitFor(`document.readyState === 'complete'`);
  }
  // Seed the removed collapse key before a real reload. Boot must remove it.
  await evaluate(`localStorage.setItem('codefield.playground.method-card.v1','seeded')`);
  await load();
  const seeded = await evaluate(`({ old: localStorage.getItem('codefield.playground.method-card.v1') })`);
  check(`${label}: seed/reload removes the old method collapse key`, seeded.old === null, JSON.stringify(seeded));
  await typeCode();
  await openInline();

  const state = await evaluate(`(() => {
    const reader = document.querySelector('.method-reader');
    const body = document.querySelector('#method-reader-body');
    const list = document.querySelector('#selected-methods');
    const transform = document.querySelector('.method-reader .method-transform-preview, .method-reader .method-transform-note, .method-reader .method-loop-preview');
    const rb = body?.getBoundingClientRect();
    const tr = transform?.getBoundingClientRect();
    return {
      readerOpen: !!reader && !reader.hidden,
      tab: !!document.querySelector('.method-card-tab'),
      close: !!document.querySelector('.method-reader-back'),
      rows: list?.querySelectorAll('button.selected-method').length || 0,
      listScroll: list ? list.scrollHeight : 0,
      listClient: list ? list.clientHeight : 0,
      transform: transform?.className || '',
      transformText: transform?.textContent || '',
      bodyTop: rb?.top,
      transformTop: tr?.top,
      transformBottom: tr?.bottom,
      bodyBottom: rb?.bottom,
      bodyScroll: body?.scrollTop || 0,
      browse: document.querySelector('.method-browse-all')?.textContent || ''
    };
  })()`);
  check(`${label}: no collapse tab`, !state.tab, JSON.stringify({ tab: state.tab }));
  check(`${label}: no Close control`, !state.close, JSON.stringify({ close: state.close }));
  check(`${label}: reader is open`, state.readerOpen, JSON.stringify({ readerOpen: state.readerOpen }));
  const methodState = await evaluate(`({ old: localStorage.getItem('codefield.playground.method-card.v1') })`);
  check(`${label}: opening a method writes no collapse key`, methodState.old === null, JSON.stringify(methodState));
  check(`${label}: six rows or fewer`, state.rows > 0 && state.rows <= 6, JSON.stringify({ rows: state.rows }));
  check(`${label}: list has no scrollbar`, state.listScroll <= state.listClient + 1, JSON.stringify({ scroll: state.listScroll, client: state.listClient }));
  check(`${label}: preview is visible before scroll`, state.transform && state.bodyScroll === 0 && state.transformTop >= state.bodyTop - 1 && state.transformBottom <= state.bodyBottom + 1, JSON.stringify(state));

  // Choose a method whose reader actually scrolls, then prove the transform
  // stays pinned. `capitalize` usually fits in the short phone reader.
  await evaluate(`(() => { const q=document.querySelector('#selected-search'); q.value='split'; q.dispatchEvent(new Event('input',{bubbles:true})); return true; })()`);
  await waitFor(`!!document.querySelector('#selected-methods button[data-method="split"]')`);
  await clickSelector('#selected-methods button[data-method="split"]');
  // Wait for the async reader update to finish; it resets scrollTop to zero.
  await waitFor(`document.querySelector('#selected-methods button.is-active')?.dataset.method === 'split' && !!document.querySelector('.method-reader .method-signature')`, 10000);
  await sleep(120);
  let sticky = null;
  for (let attempt = 0; attempt < 6; attempt += 1) {
    await evaluate(`document.querySelector('#method-reader-body').scrollTop = 9999`);
    await sleep(120);
    sticky = await evaluate(`(() => {
      const body = document.querySelector('#method-reader-body');
      const transform = document.querySelector('.method-reader .method-transform-preview, .method-reader .method-transform-note, .method-reader .method-loop-preview');
      const rb = body.getBoundingClientRect();
      const tr = transform.getBoundingClientRect();
      return { scroll: body.scrollTop, scrollHeight: body.scrollHeight, clientHeight: body.clientHeight, top: tr.top, bodyTop: rb.top, bottom: tr.bottom, bodyBottom: rb.bottom };
    })()`);
    if (sticky.scroll > 0 || sticky.scrollHeight <= sticky.clientHeight) break;
  }
  const pinned = sticky.scrollHeight > sticky.clientHeight
    ? sticky.scroll > 0 && sticky.top <= sticky.bodyTop + 8 && sticky.bottom <= sticky.bodyBottom + 1
    : sticky.top >= sticky.bodyTop - 1 && sticky.bottom <= sticky.bodyBottom + 1;
  check(`${label}: transform stays at the top after scroll`, pinned, JSON.stringify({ ...sticky, mode: sticky.scrollHeight > sticky.clientHeight ? 'scrolled' : 'fits' }));

  // Return to the original method before opening the full list. Filter to it
  // first; clearing the filter while `split` is active would keep `split` in
  // the six and could push `capitalize` out of the shortlist.
  await evaluate(`(() => { const q=document.querySelector('#selected-search'); q.value='capitalize'; q.dispatchEvent(new Event('input',{bubbles:true})); return true; })()`);
  await waitFor(`!!document.querySelector('#selected-methods button[data-method="capitalize"]')`);
  await clickSelector('#selected-methods button[data-method="capitalize"]');
  await sleep(100);
  await evaluate(`(() => { const q=document.querySelector('#selected-search'); q.value=''; q.dispatchEvent(new Event('input',{bubbles:true})); return true; })()`);
  await sleep(100);

  await openBrowse();
  await waitFor(`document.querySelectorAll('.method-modal-row').length > 0`, 10000);
  await sleep(250);
  const expected = Number((state.browse.match(/\d+/) || [0])[0]);
  const modal = await evaluate(`(() => {
    const dialog = document.querySelector('.method-explorer-dialog');
    const rows = dialog?.querySelectorAll('.method-modal-row').length || 0;
    const detail = dialog?.querySelector('.method-modal-detail');
    const description = detail?.querySelector('.method-modal-description');
    const style = description ? getComputedStyle(description) : null;
    return {
      open: dialog?.open,
      rows,
      description: description?.textContent || '',
      clamp: style?.webkitLineClamp || 'none',
      ellipsis: style?.textOverflow || 'clip',
      descriptionOverflow: style?.overflow || '',
      detailScroll: detail?.scrollHeight || 0,
      detailClient: detail?.clientHeight || 0,
      detailOverflow: detail ? getComputedStyle(detail).overflowY : '',
      width: dialog?.getBoundingClientRect().width || 0,
      height: dialog?.getBoundingClientRect().height || 0,
      innerWidth: innerWidth,
      innerHeight: innerHeight,
      locked: document.documentElement.classList.contains('method-modal-open'),
      overflow: getComputedStyle(document.documentElement).overflow
    };
  })()`);
  check(`${label}: Browse all opens the full modal`, modal.open && modal.rows >= expected && modal.rows > 0, JSON.stringify({ open: modal.open, rows: modal.rows, expected }));
  const fixture = await evaluate(`(() => {
    const names = new Set([...document.querySelectorAll('.method-modal-row')].map(row => row.dataset.method));
    return { missing: ${JSON.stringify(METHOD_FIXTURE)}.filter(name => !names.has(name)), count: names.size };
  })()`);
  check(`${label}: fixed 30-method fixture is present`, fixture.missing.length === 0, JSON.stringify(fixture));
  check(`${label}: modal fits the viewport`, modal.width > 0 && modal.width <= modal.innerWidth && modal.height <= modal.innerHeight, JSON.stringify({ width: modal.width, height: modal.height, viewport: [modal.innerWidth, modal.innerHeight] }));
  check(`${label}: modal locks the page`, modal.locked === true && modal.overflow === 'hidden', JSON.stringify({ locked: modal.locked, overflow: modal.overflow }));
  check(`${label}: modal text has no clamp`, modal.clamp === 'none', JSON.stringify({ clamp: modal.clamp }));
  check(`${label}: modal text has no ellipsis`, modal.ellipsis !== 'ellipsis', JSON.stringify({ ellipsis: modal.ellipsis }));
  check(`${label}: modal detail is a scroll container`, modal.detailOverflow === 'auto' && modal.detailScroll >= modal.detailClient, JSON.stringify({ overflow: modal.detailOverflow, scroll: modal.detailScroll, client: modal.detailClient }));
  const modalSticky = await evaluate(`(() => {
    const detail=document.querySelector('.method-explorer-dialog .method-modal-detail');
    const transform=detail?.querySelector('.method-transform-preview, .method-transform-note, .method-loop-preview');
    if(!detail||!transform)return {missing:true};
    detail.scrollTop=detail.scrollHeight;
    const d=detail.getBoundingClientRect(), t=transform.getBoundingClientRect();
    return {scroll:detail.scrollTop, scrollHeight:detail.scrollHeight, clientHeight:detail.clientHeight, top:t.top, bottom:t.bottom, detailTop:d.top, detailBottom:d.bottom};
  })()`);
  const modalPinned = !modalSticky.missing && (modalSticky.scrollHeight <= modalSticky.clientHeight
    ? modalSticky.top >= modalSticky.detailTop - 1 && modalSticky.bottom <= modalSticky.detailBottom + 1
    : modalSticky.scroll > 0 && modalSticky.top <= modalSticky.detailTop + 24 && modalSticky.bottom <= modalSticky.detailBottom + 1);
  check(`${label}: modal preview stays visible after scroll`, modalPinned, JSON.stringify(modalSticky));
  const focusBefore = await evaluate(`document.activeElement?.dataset.method || ''`);
  await key('ArrowDown', 'ArrowDown', 40);
  const focusAfter = await evaluate(`document.activeElement?.dataset.method || ''`);
  check(`${label}: modal arrow keys move focus`, Boolean(focusBefore && focusAfter && focusBefore !== focusAfter), JSON.stringify({ focusBefore, focusAfter }));

  await key('Escape', 'Escape', 27);
  await waitFor(`!document.querySelector('.method-explorer-dialog')`, 3000);
  await sleep(120);
  const closed = await evaluate(`(() => ({ dialog: !!document.querySelector('.method-explorer-dialog'), focus: document.activeElement?.className || '', tag: document.activeElement?.tagName }))()`);
  check(`${label}: Escape closes and returns focus`, !closed.dialog && closed.focus === 'method-browse-all', JSON.stringify(closed));

  // The visible close control must do the same and return focus. Select a
  // different method too, then prove the modal remembers it on reopen.
  await openBrowse();
  await waitFor(`!!document.querySelector('.method-modal-row[data-method="split"]')`, 10000);
  await clickSelector('.method-modal-row[data-method="split"]');
  await sleep(180);
  await clickSelector('.method-explorer-close');
  await waitFor(`!document.querySelector('.method-explorer-dialog')`, 3000);
  const buttonClosed = await evaluate(`(() => ({ dialog:!!document.querySelector('.method-explorer-dialog'), focus:document.activeElement?.className || '' }))()`);
  check(`${label}: close button closes and returns focus`, !buttonClosed.dialog && buttonClosed.focus === 'method-browse-all', JSON.stringify(buttonClosed));
  await openBrowse();
  const persisted = await evaluate(`document.querySelector('.method-modal-row.is-active')?.dataset.method || ''`);
  check(`${label}: modal remembers the selected method on reopen`, persisted === 'split', JSON.stringify({ persisted }));
  await clickSelector('.method-explorer-close');
  await waitFor(`!document.querySelector('.method-explorer-dialog')`, 3000);

  // Search must reach a method that is outside the six-row shortlist.
  await evaluate(`(() => { const q=document.querySelector('#selected-search'); q.value='split'; q.dispatchEvent(new Event('input',{bubbles:true})); return true; })()`);
  const searchState = await evaluate(`(() => ({ rows:[...document.querySelectorAll('#selected-methods button.selected-method')].map(b=>b.dataset.method), browse:document.querySelector('.method-browse-all')?.textContent || '' }))()`);
  check(`${label}: search finds a method outside the six-row list`, searchState.rows.includes('split'), JSON.stringify(searchState));

  const errors = errorsSince(mark);
  const failures = failedSince(mark);
  check(`${label}: no console errors`, errors.length === 0, JSON.stringify(errors.slice(0, 3)));
  check(`${label}: no failed same-origin requests`, failures.length === 0, JSON.stringify(failures.slice(0, 3)));

  await page('Page.navigate', { url: 'about:blank' });
  await sleep(150);
}

await page('Page.enable');
await page('Runtime.enable');
await page('Log.enable');
await page('Network.enable');
await page('Network.setCacheDisabled', { cacheDisabled: true });
await page('Network.clearBrowserCache');
await page('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });

try {
  let mark = events.length;
  for (const [label, width, height] of [
    ['1440', 1440, 900],
    ['900', 900, 900],
    ['780', 780, 800],
    ['390', 390, 844],
    ['320', 320, 568]
  ]) {
    mark = events.length;
    await checkViewport(label, width, height, mark);
  }
} catch (error) {
  check('run', false, error.message);
}

const failed = results.filter(result => !result.ok);
console.log(JSON.stringify({ base, route: '/app/', build: buildModule, browser: browserPath, viewports: ['1440x900','900x900','780x800','390x844','320x568'], results, failed: failed.length }, null, 2));
child.kill();
await rm(profile, { recursive: true, force: true }).catch(() => {});
process.exit(failed.length ? 1 : 0);
