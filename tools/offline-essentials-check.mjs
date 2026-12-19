// OPS03 browser/local check: cached workspace starts offline, edits, searches,
// saves and reloads without losing work; runtime availability is honest offline
// and re-checks local capabilities after reconnect.
//
// Run after npm run build: node tools/offline-essentials-check.mjs [http://127.0.0.1:8765]
// Evidence: .cache/qa/offline-essentials.json

import {mkdir, writeFile} from 'node:fs/promises';
import {openBrowser, sleep} from './lib/browser-session.mjs';

const BASE = (process.argv[2] || process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const problems = [];
const results = [];

function check(ok, label, detail = '') {
  results.push({ok: Boolean(ok), label, detail: String(detail ?? '')});
  console.log((ok ? '  ✓ ' : '  ✗ ') + label + (detail ? ' · ' + detail : ''));
  if (!ok) problems.push(label);
}

const session = await openBrowser({url: BASE + '/app/projects.html', width: 1280, height: 900, settleMs: 500});
try {
  // Online seed: create a workspace file through the real import flow.
  await session.evaluate('window.__cfHydrate?.(); true');
  await session.waitFor('!!document.querySelector("#folder-input")', {attempts: 120, interval: 100});
  await session.evaluate(`(() => {
    window.confirm = () => true;
    const transfer = new DataTransfer();
    const file = new File(['export function offlineValue() {\\n  return 41;\\n}\\n'], 'offline.js');
    Object.defineProperty(file, 'webkitRelativePath', {value: 'Offline/offline.js'});
    transfer.items.add(file);
    const input = document.querySelector('#folder-input');
    input.files = transfer.files;
    input.dispatchEvent(new Event('change', {bubbles: true}));
    return true;
  })()`);
  await session.waitFor('document.querySelector("#folder-preview")?.open === true', {attempts: 80, interval: 100});
  await session.evaluate('document.querySelector("#folder-preview-confirm").click(); true');
  await session.waitFor('document.querySelector("#file-breadcrumb")?.textContent.includes("offline.js")', {attempts: 120, interval: 100});
  check(true, 'Files workspace created a seeded file online');

  // Wait for the service worker to become active and cache the current page.
  const swReady = await session.waitFor(`(async () => {
    if (!('serviceWorker' in navigator)) return false;
    try { const reg = await navigator.serviceWorker.ready; return Boolean(reg?.active); } catch { return false; }
  })()`, {attempts: 150, interval: 100}).then(() => true).catch(() => false);
  check(swReady, 'service worker is active for the cached workspace');
  const projectsCached = await session.waitFor(`(async () => {
    try {
      if (!('caches' in window)) return false;
      for (const name of await caches.keys()) {
        const cache = await caches.open(name);
        for (const key of await cache.keys()) {
          try { if (new URL(key.url).pathname === '/app/projects.html') return true; } catch {}
        }
      }
    } catch {}
    return false;
  })()`, {attempts: 120, interval: 100}).then(() => true).catch(() => false);
  check(projectsCached, 'service worker cached the Files workspace page');

  // Warm the Playground online so its page and route chunks are cached too.
  await session.goto(BASE + '/app/');
  await session.evaluate('window.__cfHydrate?.(); true');
  await session.waitFor('document.documentElement.dataset.cfHydrated === "1"', {attempts: 150, interval: 100});
  await session.waitFor('Boolean(window.__cfOfflineReadiness?.state?.initialized)', {attempts: 150, interval: 100}).catch(() => false);
  const indexCached = await session.waitFor(`(async () => {
    try {
      if (!('caches' in window)) return false;
      for (const name of await caches.keys()) {
        const cache = await caches.open(name);
        for (const key of await cache.keys()) {
          try { if (new URL(key.url).pathname === '/app/' || new URL(key.url).pathname === '/app/index.html') return true; } catch {}
        }
      }
    } catch {}
    return false;
  })()`, {attempts: 120, interval: 100}).then(() => true).catch(() => false);
  check(indexCached, 'service worker cached the Playground page');

  // Turn the network off for real with CDP.
  await session.page('Network.emulateNetworkConditions', {offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0});
  await sleep(400);
  const offlineFlag = await session.evaluate(`(() => ({online: navigator.onLine, stateOnline: window.__cfOfflineReadiness?.state?.online}))()`);
  if (offlineFlag.stateOnline !== false) {
    await session.evaluate(`window.dispatchEvent(new Event('offline')); true`);
    await sleep(200);
  }
  check(offlineFlag.online === false || offlineFlag.stateOnline === false, 'browser network is offline', JSON.stringify(offlineFlag));

  // Files workspace offline: reload from cache, edit, search, save, reload.
  await session.goto(BASE + '/app/projects.html');
  await session.evaluate('window.__cfHydrate?.(); true');
  await session.waitFor('!!document.querySelector(".editor-host textarea")', {attempts: 150, interval: 100});
  const restored = await session.evaluate(`document.querySelector('.editor-host textarea')?.value || ''`);
  check(restored.includes('offlineValue'), 'Files workspace opens from cache offline with the saved file', `${restored.length} bytes`);

  const editMarker = 'offline-edit-' + Date.now();
  await session.evaluate(`(() => {
    const input = document.querySelector('.editor-host textarea');
    input.value += '\\n// ${editMarker}\\n';
    input.dispatchEvent(new Event('input', {bubbles: true}));
    return input.value.includes(${JSON.stringify(editMarker)});
  })()`);
  await sleep(700);
  const offlineEdit = await session.evaluate(`(() => ({
    saveState: document.querySelector('#save-state')?.textContent || '',
    stored: (localStorage.getItem('codefield.workspace.library.v2') || '').includes(${JSON.stringify(editMarker)})
  }))()`);
  check(offlineEdit.stored === true, 'offline edit saves to the local workspace library', offlineEdit.saveState);
  check(/Saved/i.test(offlineEdit.saveState), 'Files save status is shown offline', offlineEdit.saveState);

  const offlineSearch = await session.evaluate(`(() => {
    const search = document.querySelector('#file-search');
    search.value = ${JSON.stringify(editMarker)};
    search.dispatchEvent(new Event('input', {bubbles: true}));
    return document.querySelector('#file-tree')?.innerText || '';
  })()`);
  check(offlineSearch.includes('offline.js'), 'offline search finds the edited file', offlineSearch.slice(0, 120));

  // Reload offline; the page must come from cache with the edit intact.
  await session.goto(BASE + '/app/projects.html');
  await session.evaluate('window.__cfHydrate?.(); true');
  await session.waitFor('!!document.querySelector(".editor-host textarea")', {attempts: 150, interval: 100});
  const afterOfflineReload = await session.evaluate(`(() => ({
    title: document.title,
    code: document.querySelector('.editor-host textarea')?.value || '',
    offlinePage: location.pathname.endsWith('/offline.html')
  }))()`);
  check(afterOfflineReload.offlinePage === false, 'offline reload returns the workspace, not the offline fallback');
  check(afterOfflineReload.code.includes(editMarker), 'offline edit survives an offline reload');

  // Playground offline: route cached page, honest availability and JS run.
  await session.goto(BASE + '/app/');
  await session.evaluate('window.__cfHydrate?.(); true');
  await session.waitFor('Boolean(document.querySelector("#run"))', {attempts: 120, interval: 100});
  await session.waitFor('Boolean(window.__cfOfflineReadiness?.state?.initialized)', {attempts: 120, interval: 100}).catch(() => false);
  const availability = await session.evaluate(`(() => {
    const controller = window.__cfOfflineReadiness;
    const lang = id => window.__cfRuntimeAvailability?.(id) || controller?.availability?.(id) || null;
    return {
      page: location.pathname,
      online: navigator.onLine,
      stateOnline: controller?.state?.online,
      javascript: lang('javascript'),
      ruby: lang('ruby'),
      python: lang('python'),
      rust: lang('rust'),
      go: lang('go'),
      csharp: lang('csharp'),
      elixir: lang('elixir')
    };
  })()`);
  check(availability.page === '/app/', 'Playground opens from cache offline', JSON.stringify({online: availability.online, stateOnline: availability.stateOnline}));
  check(availability.javascript?.available === true, 'JavaScript is available offline from the cached shell', availability.javascript?.label || '');
  check(availability.ruby?.available === false && availability.python?.available === false, 'uncached Ruby and Python runtimes are unavailable offline', JSON.stringify({ruby: availability.ruby?.reason, python: availability.python?.reason}));
  check(availability.rust?.available === false && availability.go?.available === false && availability.csharp?.available === false, 'local and remote compiled runtimes are unavailable offline', JSON.stringify({rust: availability.rust?.reason, go: availability.go?.reason, csharp: availability.csharp?.reason}));
  check(availability.elixir?.available === false, 'Elixir stays unavailable offline');

  const rustBlocked = await session.evaluate(`(() => {
    const select = document.querySelector('#language');
    select.value = 'rust';
    select.dispatchEvent(new Event('change', {bubbles: true}));
    const run = document.querySelector('#run');
    return {disabled: run?.disabled === true, aria: run?.getAttribute('aria-disabled') || '', note: document.querySelector('#execution-note')?.textContent || '', available: window.__cfRuntimeAvailability?.('rust')?.available};
  })()`);
  check(rustBlocked.disabled === true, 'Run is disabled for Rust while offline', rustBlocked.note);

  const jsRun = await session.evaluate(`(async () => {
    const select = document.querySelector('#language');
    select.value = 'javascript';
    select.dispatchEvent(new Event('change', {bubbles: true}));
    await new Promise(resolve => setTimeout(resolve, 250));
    const run = document.querySelector('#run');
    const editor = window.codefieldEditors?.activeEditor?.();
    if (editor) editor.setValue('console.log("offline-ok-js")');
    const input = document.querySelector('#editor textarea') || document.querySelector('#editor .code-input');
    input?.dispatchEvent(new Event('input', {bubbles: true}));
    const enabled = run?.disabled === false;
    run?.click();
    return {enabled, note: document.querySelector('#execution-note')?.textContent || ''};
  })()`);
  check(jsRun.enabled === true, 'Run stays enabled for cached JavaScript offline', jsRun.note);
  const jsOutput = await session.waitFor(`(async () => {
    const text = document.querySelector('#output')?.textContent || '';
    const history = [...document.querySelectorAll('.history-entry')].map(node => node.textContent).join('\\n');
    return text.includes('offline-ok-js') || history.includes('offline-ok-js');
  })()`, {attempts: 100, interval: 100}).then(() => true).catch(() => false);
  check(jsOutput === true, 'cached JavaScript runs offline and shows output');

  // Reconnect; the runtime state clears and capabilities are checked again.
  const beforeReconnect = await session.evaluate(`window.__cfOfflineReadiness?.state?.lastCapabilityCheck || 0`);
  await session.page('Network.emulateNetworkConditions', {offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1});
  await sleep(800);
  if (await session.evaluate('navigator.onLine !== true')) await session.evaluate(`window.dispatchEvent(new Event('online')); true`);
  await sleep(800);
  const reconnected = await session.evaluate(`(() => {
    const controller = window.__cfOfflineReadiness;
    return {
      online: navigator.onLine,
      stateOnline: controller?.state?.online,
      check: controller?.state?.lastCapabilityCheck || 0,
      rust: controller?.availability?.('rust') || window.__cfRuntimeAvailability?.('rust'),
      python: controller?.availability?.('python') || window.__cfRuntimeAvailability?.('python'),
      providers: controller?.state?.localProviders || []
    };
  })()`);
  check(reconnected.stateOnline === true || reconnected.online === true, 'reconnect clears the offline state', JSON.stringify({online: reconnected.online, stateOnline: reconnected.stateOnline}));
  check(reconnected.check > beforeReconnect, 'reconnect re-checks local capabilities', `${beforeReconnect} -> ${reconnected.check}`);
  check(reconnected.rust?.available === true && reconnected.python?.available === true, 'online runtimes become available after reconnect', JSON.stringify({rust: reconnected.rust?.mode, python: reconnected.python?.mode, providers: reconnected.providers}));
  const rustRestored = await session.evaluate(`(() => {
    const select = document.querySelector('#language');
    select.value = 'rust';
    select.dispatchEvent(new Event('change', {bubbles: true}));
    const run = document.querySelector('#run');
    return {disabled: run?.disabled === true, aria: run?.getAttribute('aria-disabled') || '', available: window.__cfRuntimeAvailability?.('rust')?.available, note: document.querySelector('#execution-note')?.textContent || ''};
  })()`);
  check(rustRestored.disabled === false && rustRestored.available === true, 'Run is enabled for Rust after reconnect', JSON.stringify({disabled: rustRestored.disabled, note: rustRestored.note}));

  const errors = session.consoleErrors();
  check(errors.length === 0, 'no browser console errors', errors.join(' | '));

  const report = {base: BASE, problems, results};
  await mkdir('.cache/qa', {recursive: true});
  await writeFile('.cache/qa/offline-essentials.json', JSON.stringify(report, null, 2) + '\n');
  console.log('Evidence: .cache/qa/offline-essentials.json');
} finally {
  await session.close();
}
if (problems.length) {
  console.error('Problems: ' + problems.join('; '));
  process.exit(1);
}
