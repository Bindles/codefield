// Focused browser check for LC05 progressive hints.
// Usage: node tools/practice-hints-check.mjs http://127.0.0.1:8765
// Requires a local server and Microsoft Edge/Chrome.
import {mkdir, writeFile} from 'node:fs/promises';
import {openBrowser} from './lib/browser-session.mjs';

const base = (process.argv[2] || 'http://127.0.0.1:8765').replace(/\/$/, '');
const problems = [];
const results = [];
const check = (ok, label, detail = '') => {
  results.push({ok: Boolean(ok), label, detail: String(detail ?? '')});
  console.log((ok ? '  ✓ ' : '  ✗ ') + label + (detail !== '' ? ' · ' + detail : ''));
  if (!ok) problems.push(label);
};
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

const session = await openBrowser({url: `${base}/app/problems-v2.html?p=cf-reserve-floor&mode=problem`, settleMs: 400});
try {
  const ready = await session.waitFor(
    `!!document.querySelector('#practice-editor textarea.code-input') && !/Loading/.test(document.querySelector('#problem-title')?.textContent || '')`,
    {attempts: 180, interval: 100}
  ).catch(() => false);
  check(ready, 'field problem and editor load');

  const learnerCode = 'function reserveFloor(values) {\n  // learner work stays here\n}';
  await session.evaluate(`(() => {
    const input = document.querySelector('#practice-editor textarea.code-input');
    if (!input) return false;
    input.focus();
    input.value = ${JSON.stringify(learnerCode)};
    input.dispatchEvent(new Event('input', {bubbles: true}));
    input.blur();
    return true;
  })()`);
  await sleep(400);
  const code = () => session.evaluate(`document.querySelector('#practice-editor textarea.code-input')?.value || ''`);
  check(await code() === learnerCode, 'learner code is set before hints');

  await session.evaluate(`(() => { const toggle = document.querySelector('#beginner-toggle'); if (toggle && toggle.getAttribute('aria-pressed') !== 'true') toggle.click(); return true; })()`);
  await sleep(150);
  await session.evaluate(`document.querySelector('#beginner-hint')?.click(); true`);
  await sleep(200);
  const beginner = await session.evaluate(`(() => {
    const panel = document.querySelector('#practice-hints');
    const items = [...(panel?.querySelectorAll('.hint-item') || [])];
    return {hidden: panel?.hidden, count: items.length, level: items[0]?.dataset.hintLevel || '', text: items[0]?.textContent || ''};
  })()`);
  check(beginner.hidden === false && beginner.count === 1, 'beginner hint reveals one hint at a time', JSON.stringify({hidden: beginner.hidden, count: beginner.count}));
  check(beginner.level === '1' && /Idea/.test(beginner.text), 'first hint names the idea', beginner.text);
  check(await code() === learnerCode, 'beginner hint does not replace code');

  await session.evaluate(`document.querySelector('.statement-tabs button[data-tab="hints"]')?.click(); true`);
  await sleep(250);
  const tabState = () => session.evaluate(`(() => {
    const body = document.querySelector('#statement-body');
    return {
      visible: body?.querySelectorAll('.hint-item').length || 0,
      progress: body?.querySelector('.hint-progress')?.textContent || '',
      reveal: body?.querySelector('#hint-reveal')?.textContent || '',
      disabled: body?.querySelector('#hint-reveal')?.disabled === true,
      levels: [...(body?.querySelectorAll('.hint-item') || [])].map(item => item.dataset.hintLevel)
    };
  })()`);
  const first = await tabState();
  check(first.visible === 1 && /1 of 3 hints shown/.test(first.progress), 'hints tab keeps the revealed hint and shows progress', JSON.stringify(first));
  check(/Show hint 2 of 3/.test(first.reveal), 'hints tab offers the next hint', first.reveal);

  await session.evaluate(`document.querySelector('#hint-reveal')?.click(); true`);
  await sleep(200);
  check(await code() === learnerCode, 'second hint does not replace code');
  const second = await tabState();
  check(second.visible === 2 && second.levels.join(',') === '1,2', 'second hint adds one new idea', JSON.stringify(second));

  await session.evaluate(`document.querySelector('#hint-reveal')?.click(); true`);
  await sleep(200);
  const third = await tabState();
  check(third.visible === 3 && third.levels.join(',') === '1,2,3', 'third hint completes the sequence', JSON.stringify(third));
  check(third.disabled && /All hints shown/.test(third.reveal), 'reveal control stops after three hints', JSON.stringify({disabled: third.disabled, reveal: third.reveal}));
  check(await code() === learnerCode, 'all three hints leave learner code unchanged');

  const errors = session.consoleErrors();
  check(errors.length === 0, 'no browser console errors', errors.join(' | '));
} finally {
  await session.close();
}

const report = {base, problems, results};
await mkdir('.cache/qa', {recursive: true});
await writeFile('.cache/qa/practice-hints.json', JSON.stringify(report, null, 2) + '\n');
console.log('Evidence: .cache/qa/practice-hints.json');
if (problems.length) {
  console.error('Problems: ' + problems.join('; '));
  process.exit(1);
}
