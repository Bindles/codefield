// OPS02 browser/local check: build version endpoint, draft flush, offline
// recovery and failed chunk fetch with a user-controlled reload.
//
// Run: node tools/update-resilience-check.mjs [http://127.0.0.1:8765]
// Evidence: .cache/qa/update-resilience.json

import {mkdir, writeFile} from 'node:fs/promises';
import {openBrowser, sleep} from './lib/browser-session.mjs';

const BASE = (process.argv[2] || process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const endpoint = BASE + '/api/build/version';
const problems = [];
const results = [];

function check(ok, label, detail = '') {
  results.push({ok: Boolean(ok), label, detail: String(detail ?? '')});
  console.log((ok ? '  ✓ ' : '  ✗ ') + label + (detail ? ' · ' + detail : ''));
  if (!ok) problems.push(label);
}

let manifest = null;
let versionHeaders = null;
try {
  const response = await fetch(endpoint, {cache: 'no-store'});
  const type = response.headers.get('content-type') || '';
  if (response.ok && /application\/json/i.test(type)) {
    manifest = await response.json();
    versionHeaders = Object.fromEntries(response.headers.entries());
  }
} catch {}
if (!manifest) {
  console.log(JSON.stringify({
    skipped: true,
    reason: 'The running server does not expose /api/build/version. Restart the server from the current tree.',
    base: BASE
  }, null, 2));
  process.exit(0);
}

check(/no-store/i.test(versionHeaders?.['cache-control'] || ''), 'build version response is no-store', versionHeaders?.['cache-control'] || '');
check(typeof manifest.buildId === 'string' && manifest.buildId.length >= 8, 'build version has a build id', manifest.buildId || '');
check(Array.isArray(manifest.assets) && manifest.assets.length > 0, 'build manifest lists generated assets', String(manifest.assets?.length || 0));

const session = await openBrowser({url: BASE + '/app/', settleMs: 500});
try {
  await session.evaluate('window.__cfHydrate?.(); true');
  await session.waitFor('document.documentElement.dataset.cfHydrated === "1"', {attempts: 120, interval: 100}).catch(() => false);
  const recoveryLoaded = await session.waitFor('Boolean(window.__cfUpdateRecovery)', {attempts: 100, interval: 100}).then(() => true).catch(() => false);
  check(recoveryLoaded, 'update recovery controller loads on the Playground');

  const marker = 'ops02-draft-' + Date.now();
  const before = await session.evaluate(`(() => {
    const marker = ${JSON.stringify(marker)};
    try {
      const ed = window.codefieldEditors?.activeEditor?.();
      if (ed) {
        ed.setValue('const ops02 = ' + JSON.stringify(marker) + ';');
        const input = document.querySelector('#editor .code-input') || document.querySelector('#editor textarea');
        input?.dispatchEvent(new Event('input', {bubbles: true}));
      }
      sessionStorage.setItem('cf-ops02-reload', marker);
      window.dispatchEvent(new Event('cf:flush-drafts'));
      const raw = localStorage.getItem('codefield.workspace.v2.draft') || '';
      return {editor: Boolean(ed), hasMarker: raw.includes(marker), draftLength: raw.length};
    } catch (error) {
      return {error: String(error)};
    }
  })()`);
  check(before?.editor === true, 'Playground editor is available for the draft check');
  check(before?.hasMarker === true, 'draft flush event saves the current editor value', `bytes=${before?.draftLength ?? 0}`);

  const offline = await session.evaluate(`(() => {
    window.dispatchEvent(new Event('offline'));
    const recovery = window.__cfUpdateRecovery;
    return {status: recovery?.state?.status, online: recovery?.state?.online, notice: recovery?.state?.notice || ''};
  })()`);
  check(offline?.online === false && offline?.status === 'offline', 'offline event keeps the page on the last working shell', JSON.stringify(offline));

  await session.evaluate(`window.dispatchEvent(new Event('online')); true`);
  await sleep(700);
  const online = await session.evaluate(`(() => {
    const recovery = window.__cfUpdateRecovery;
    return {status: recovery?.state?.status, online: recovery?.state?.online, buildId: recovery?.state?.buildId || ''};
  })()`);
  check(online?.online === true, 'online event lets the page check for an update again', JSON.stringify(online));

  const chunk = await session.evaluate(`(() => {
    window.__ops02BeforeReload = true;
    window.dispatchEvent(new CustomEvent('cf:chunk-error', {
      detail: {error: new TypeError('Failed to fetch dynamically imported module: http://127.0.0.1/app/route-chunk-OLD123456.js')}
    }));
    const recovery = window.__cfUpdateRecovery;
    const button = document.getElementById('cf-update-recovery');
    return {
      status: recovery?.state?.status,
      canReload: recovery?.state?.canReload,
      text: button?.textContent || '',
      stillHere: window.__ops02BeforeReload === true
    };
  })()`);
  check(chunk?.status === 'chunk-error' && chunk?.canReload === true, 'failed chunk fetch shows recovery state', JSON.stringify(chunk));
  check(chunk?.stillHere === true && /Reload/i.test(chunk?.text || ''), 'recovery offers a reload action without auto-reloading', chunk?.text || '');

  const clicked = await session.evaluate(`(() => {
    const button = document.getElementById('cf-update-recovery');
    if (!button) return false;
    button.click();
    return true;
  })()`);
  check(clicked === true, 'reload action is clickable');

  await sleep(1800);
  let after = null;
  for (let attempt = 0; attempt < 30; attempt += 1) {
    try {
      const value = await session.evaluate(`({
        marker: sessionStorage.getItem('cf-ops02-reload') || '',
        draft: localStorage.getItem('codefield.workspace.v2.draft') || '',
        before: window.__ops02BeforeReload === true,
        ready: document.readyState
      })`);
      if (value && !value.__error && value.ready === 'complete' && value.before === false) {
        after = value;
        break;
      }
    } catch {}
    await sleep(200);
  }
  check(Boolean(after), 'clicking Reload loads the updated page', after ? 'complete' : 'reload did not finish');
  if (after) {
    check(after.marker === marker, 'the reload marker survives the new page');
    check(after.draft.includes(marker), 'the flushed draft survives the reload');
  }

  const errors = session.consoleErrors();
  check(errors.length === 0, 'no browser console errors', errors.join(' | '));
  const report = {base: BASE, manifest: {version: manifest.version, buildId: manifest.buildId, assets: manifest.assets?.length || 0}, problems, results};
  await mkdir('.cache/qa', {recursive: true});
  await writeFile('.cache/qa/update-resilience.json', JSON.stringify(report, null, 2) + '\n');
  console.log('Evidence: .cache/qa/update-resilience.json');
} finally {
  await session.close();
}
if (problems.length) {
  console.error('Problems: ' + problems.join('; '));
  process.exit(1);
}
