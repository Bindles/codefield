// A11y polish browser check: level-one headings on the compact surfaces and
// hidden empty value selects in the hydrated Playground.
// Run: node tools/a11y-polish-check.mjs [http://127.0.0.1:8765]
// Evidence: .cache/qa/a11y-polish.json

import { mkdir, writeFile } from 'node:fs/promises';
import { openBrowser } from './lib/browser-session.mjs';

const BASE = (process.argv[2] || process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const OUT = '.cache/qa/a11y-polish.json';
const checks = [];

function record(ok, label, detail = '') {
  checks.push({ ok: Boolean(ok), label, detail: String(detail ?? '') });
  console.log((ok ? '  ok   ' : '  FAIL ') + label + (detail ? ' · ' + detail : ''));
  return Boolean(ok);
}

async function headingState(session) {
  return session.evaluate(`(() => {
    const h1 = document.querySelector('h1');
    const style = h1 ? getComputedStyle(h1) : null;
    const rect = h1 ? h1.getBoundingClientRect() : null;
    return {
      count: document.querySelectorAll('h1').length,
      text: h1?.textContent?.trim() || '',
      hidden: Boolean(style && style.position === 'absolute' && rect && rect.width <= 1 && rect.height <= 1 && style.overflow === 'hidden'),
      clipped: Boolean(style && (style.clip === 'rect(0px, 0px, 0px, 0px)' || style.clipPath === 'inset(50%)')),
      overflow: document.documentElement.scrollWidth - innerWidth
    };
  })()`);
}

async function selectState(session) {
  return session.evaluate(`(() => [...document.querySelectorAll('select[aria-label="Inspect variable"], select[aria-label="Browse operations for this value"]')].map(select => ({
    label: select.getAttribute('aria-label'),
    options: select.options.length,
    hidden: select.hidden,
    painted: select.getClientRects().length > 0
  })))()`);
}

let session = null;
try {
  session = await openBrowser({ url: BASE + '/app/floating.html', width: 1440, height: 900, settleMs: 350 });
  const floating = await headingState(session);
  record(floating.count === 1 && floating.text === 'Codefield second display', 'floating page has one h1', JSON.stringify(floating));
  record(floating.hidden && floating.clipped, 'floating h1 is visually hidden', JSON.stringify(floating));
  record(floating.overflow <= 0, 'floating page has no sideways overflow', String(floating.overflow));
  const floatingChrome = await session.evaluate(`Boolean(document.querySelector('header.companion-bar') && document.querySelector('#companion-main'))`);
  record(floatingChrome, 'floating companion header and main remain in place');

  await session.goto(BASE + '/app/snapshot.html');
  await session.waitFor(`document.readyState === 'complete'`);
  const snapshot = await headingState(session);
  record(snapshot.count === 1 && snapshot.text === 'Codefield snapshot', 'snapshot page has one h1', JSON.stringify(snapshot));
  record(snapshot.hidden && snapshot.clipped, 'snapshot h1 is visually hidden', JSON.stringify(snapshot));
  record(snapshot.overflow <= 0, 'snapshot page has no sideways overflow', String(snapshot.overflow));

  await session.goto(BASE + '/app/snapshot.html?embed=1');
  await session.waitFor(`document.readyState === 'complete'`);
  const embedded = await headingState(session);
  record(embedded.count === 1 && embedded.hidden, 'embedded snapshot keeps the hidden h1', JSON.stringify(embedded));

  await session.goto(BASE + '/app/index.html');
  await session.waitFor(`document.readyState === 'complete'`);
  const hydrated = await session.evaluate(`(async () => {
    if (document.documentElement.dataset.cfHydrated !== '1') window.__cfHydrate?.();
    for (let i = 0; i < 150 && document.documentElement.dataset.cfHydrated !== '1'; i += 1) await new Promise(resolve => setTimeout(resolve, 100));
    for (let i = 0; i < 100 && !document.querySelector('#editor textarea.code-input'); i += 1) await new Promise(resolve => setTimeout(resolve, 100));
    return document.documentElement.dataset.cfHydrated === '1' && Boolean(document.querySelector('#editor textarea.code-input'));
  })()`);
  record(hydrated === true, 'Playground hydrates for the select check');

  const initial = await selectState(session);
  record(initial.length >= 2, 'both value selects exist in the Playground', JSON.stringify(initial));
  record(initial.every(item => item.options > 0 || (item.hidden && !item.painted)), 'no empty value select is visible initially', JSON.stringify(initial));

  const typed = await session.evaluate(`(async () => {
    const input = document.querySelector('#editor textarea.code-input');
    if (!input) return { error: 'editor textarea missing' };
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
    setter.call(input, 'word = "hello"\\nword.chars');
    input.dispatchEvent(new Event('input', { bubbles: true }));
    const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
    for (let i = 0; i < 80; i += 1) {
      const names = document.querySelector('select[aria-label="Inspect variable"]');
      const methods = document.querySelector('select[aria-label="Browse operations for this value"]');
      if (names && names.options.length > 0 && !names.hidden && methods && methods.options.length > 0 && !methods.hidden) break;
      await sleep(100);
    }
    return [...document.querySelectorAll('select[aria-label="Inspect variable"], select[aria-label="Browse operations for this value"]')].map(select => ({
      label: select.getAttribute('aria-label'),
      options: select.options.length,
      hidden: select.hidden,
      painted: select.getClientRects().length > 0
    }));
  })()`);
  record(!typed?.error, 'typing can be simulated for the value selects', typed?.error || '');
  if (!typed?.error) {
    const byLabel = Object.fromEntries(typed.map(item => [item.label, item]));
    const names = byLabel['Inspect variable'];
    const methods = byLabel['Browse operations for this value'];
    record(names && names.options > 0 && names.hidden === false, 'variable select shows when it has options', JSON.stringify(names));
    record(methods && methods.options > 0 && methods.hidden === false, 'operations select shows when it has options', JSON.stringify(methods));
  }
} catch (error) {
  record(false, 'a11y browser check ran', error.message);
} finally {
  if (session) {
    try {
      const errors = [...new Set(session.consoleErrors())];
      record(errors.length === 0, 'no browser console errors', errors[0] || '');
    } catch {}
    await session.close();
  }
}

const report = {
  checkedAt: new Date().toISOString(),
  base: BASE,
  passed: checks.filter(item => item.ok).length,
  failed: checks.filter(item => !item.ok).length,
  checks
};
await mkdir('.cache/qa', { recursive: true });
await writeFile(OUT, JSON.stringify(report, null, 2) + '\n');
console.log('\nChecks: ' + report.passed + '/' + checks.length + ' passed');
console.log('Evidence: ' + OUT);
if (report.failed) process.exitCode = 1;
