// DOC11 browser check: previously viewed reference pages reopen offline with
// version and freshness, and uncached pages offer recovery.
//
// Run after npm run build: node tools/reference-cache-check.mjs [http://127.0.0.1:8765]
// Evidence: .cache/qa/reference-cache.json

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

const STRING_URL = 'https://docs.ruby-lang.org/en/master/String.html';
const ARRAY_URL = 'https://docs.ruby-lang.org/en/master/Array.html';
const HASH_URL = 'https://docs.ruby-lang.org/en/master/Hash.html';

const session = await openBrowser({
  url: BASE + '/app/language-reference.html?language=ruby&doc=codefield%3A%2F%2Fmethods&method=upcase&type=String',
  width: 1280,
  height: 800,
  settleMs: 500
});
try {
  await session.waitFor('document.querySelectorAll(".lr-page").length > 0', {attempts: 120, interval: 100});

  // Seed two viewed-page snapshots through the real module and browser storage.
  const seeded = await session.evaluate(`(async () => {
    const {createReferenceCache} = await import('./reference-cache.js');
    const cache = createReferenceCache({storage: localStorage});
    const now = Date.now();
    cache.save({
      url: ${JSON.stringify(STRING_URL)},
      language: 'ruby',
      title: 'class String',
      text: 'String reference snapshot. Returns a new string.',
      version: 'Ruby 4.0',
      referenceVersion: 'Ruby 4.0',
      viewedAtMs: now - 2 * 3600 * 1000
    });
    cache.save({
      url: ${JSON.stringify(ARRAY_URL)},
      language: 'ruby',
      title: 'class Array',
      text: 'Array reference snapshot. Returns a new array.',
      version: 'Ruby 4.0',
      referenceVersion: 'Ruby 4.0',
      viewedAtMs: now - 8 * 24 * 3600 * 1000
    });
    return {size: cache.size, string: cache.load(${JSON.stringify(STRING_URL)})?.freshness?.label || ''};
  })()`);
  check(seeded?.size >= 2, 'previously viewed snapshots are stored with metadata', JSON.stringify(seeded));
  check(seeded?.string === 'viewed 2 hours ago', 'stored snapshot records freshness', seeded?.string || '');

  // Go offline for real through the browser network emulation.
  await session.page('Network.emulateNetworkConditions', {offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0});
  await sleep(300);

  async function openTreePage(url) {
    await session.evaluate(`(() => {
      const button = [...document.querySelectorAll('.lr-page')].find(item => item.title === ${JSON.stringify(url)});
      button?.click();
      return Boolean(button);
    })()`);
  }

  // Cached fresh page reopens from the offline snapshot.
  await openTreePage(STRING_URL);
  const freshReady = await session.waitFor(`(() => {
    const banner = document.querySelector('#lr-offline-banner[data-kind="snapshot"]:not([hidden])');
    const frame = document.querySelector('#lr-frame[data-snapshot="1"]');
    const doc = frame?.contentDocument;
    return Boolean(banner && doc && doc.body?.textContent?.includes('String reference snapshot'));
  })()`, {attempts: 80, interval: 100}).then(() => true).catch(() => false);
  const fresh = await session.evaluate(`(() => {
    const banner = document.querySelector('#lr-offline-banner');
    const frame = document.querySelector('#lr-frame');
    const doc = frame?.contentDocument;
    return {
      bannerKind: banner?.dataset.kind || '',
      bannerText: banner?.textContent || '',
      badge: document.querySelector('#lr-reader-badge')?.textContent || '',
      note: document.querySelector('#lr-reader-note')?.textContent || '',
      status: document.querySelector('#lr-status')?.textContent || '',
      readerState: document.querySelector('#lr-reader')?.dataset.state || '',
      frameSnapshot: frame?.dataset.snapshot || '',
      frameHidden: Boolean(frame?.hidden),
      title: document.querySelector('#lr-page-title')?.textContent || '',
      scripts: doc ? doc.querySelectorAll('script').length : -1,
      bodyText: doc?.body?.textContent || ''
    };
  })()`);
  check(freshReady && fresh.frameSnapshot === '1', 'cached page reopens offline from a saved snapshot', fresh.readerState);
  check(/Saved reference page/.test(fresh.bannerText) && /Ruby 4\.0/.test(fresh.bannerText) && /viewed 2 hours ago/.test(fresh.bannerText), 'offline snapshot shows version and freshness', fresh.bannerText.slice(0, 160));
  check(fresh.badge === 'offline snapshot' && fresh.readerState === 'offline-snapshot', 'reader state names the offline snapshot', `${fresh.badge} / ${fresh.readerState}`);
  check(/String reference snapshot/.test(fresh.bodyText) && /class String/.test(fresh.bodyText), 'saved page content is readable offline', `${fresh.bodyText.length} chars`);
  check(fresh.scripts === 0 && fresh.frameHidden === false, 'saved page renders without scripts in the reader', `scripts=${fresh.scripts}`);

  // A stale saved page still opens but is marked stale.
  await openTreePage(ARRAY_URL);
  const staleReady = await session.waitFor(`(() => {
    const banner = document.querySelector('#lr-offline-banner[data-kind="snapshot"]:not([hidden])');
    const frame = document.querySelector('#lr-frame[data-snapshot="1"]');
    return Boolean(banner && frame?.contentDocument?.body?.textContent?.includes('Array reference snapshot'));
  })()`, {attempts: 80, interval: 100}).then(() => true).catch(() => false);
  const stale = await session.evaluate(`(() => {
    const banner = document.querySelector('#lr-offline-banner');
    return {kind: banner?.dataset.kind || '', text: banner?.textContent || '', status: document.querySelector('#lr-status')?.textContent || ''};
  })()`);
  check(staleReady && /stale · viewed 8 days ago/.test(stale.text), 'offline snapshot marks stale pages', stale.text.slice(0, 160));
  check(/stale/i.test(stale.status), 'status names the stale snapshot', stale.status);

  // An uncached page offers a recovery action and keeps the reader usable.
  await openTreePage(HASH_URL);
  const recoveryReady = await session.waitFor(`document.querySelector('#lr-offline-banner[data-kind="uncached"]:not([hidden])') !== null`, {attempts: 80, interval: 100}).then(() => true).catch(() => false);
  const recovery = await session.evaluate(`(() => {
    const banner = document.querySelector('#lr-offline-banner');
    const retry = banner?.querySelector('.lr-offline-retry');
    const original = banner?.querySelector('a');
    return {
      kind: banner?.dataset.kind || '',
      text: banner?.textContent || '',
      retry: Boolean(retry),
      retryLabel: retry?.textContent || '',
      original: original?.getAttribute('href') || '',
      frameHidden: Boolean(document.querySelector('#lr-frame')?.hidden),
      status: document.querySelector('#lr-status')?.textContent || '',
      readerState: document.querySelector('#lr-reader')?.dataset.state || ''
    };
  })()`);
  check(recoveryReady && recovery.kind === 'uncached', 'uncached page offers offline recovery', recovery.readerState);
  check(/not saved offline/i.test(recovery.text) && recovery.retry && /Retry connection/.test(recovery.retryLabel), 'recovery explains the gap and offers retry', recovery.text.slice(0, 160));
  check(recovery.original === HASH_URL, 'recovery links to the original page', recovery.original);
  check(recovery.frameHidden === true && recovery.status === 'Not saved offline', 'uncached page does not show an empty reader as ready', `${recovery.status} hidden=${recovery.frameHidden}`);

  // Retry stays honest while the network is still offline.
  await session.evaluate(`document.querySelector('.lr-offline-retry')?.click(); true`);
  await sleep(600);
  const retried = await session.evaluate(`(() => ({
    kind: document.querySelector('#lr-offline-banner')?.dataset.kind || '',
    status: document.querySelector('#lr-status')?.textContent || '',
    frameHidden: Boolean(document.querySelector('#lr-frame')?.hidden)
  }))()`);
  check(retried.kind === 'uncached' && retried.status === 'Not saved offline' && retried.frameHidden === true, 'retry stays honest while offline', JSON.stringify(retried));

  const errors = session.consoleErrors();
  check(errors.length === 0, 'no browser console errors', errors.join(' | '));

  const report = {base: BASE, problems, results};
  await mkdir('.cache/qa', {recursive: true});
  await writeFile('.cache/qa/reference-cache.json', JSON.stringify(report, null, 2) + '\n');
  console.log('Evidence: .cache/qa/reference-cache.json');
} finally {
  await session.page('Network.emulateNetworkConditions', {offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1}).catch(() => {});
  await session.close();
}
if (problems.length) {
  console.error('Problems: ' + problems.join('; '));
  process.exit(1);
}
