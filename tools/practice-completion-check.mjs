// Focused browser check for LC02, LC03 and LC04.
// Usage: node tools/practice-completion-check.mjs http://127.0.0.1:8765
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

const session = await openBrowser({url: `${base}/app/problems-v2.html?p=two-sum&mode=problem`, settleMs: 400});
try {
  const ready = await session.waitFor(
    `!!document.querySelector('#practice-editor textarea.code-input') && !/Loading/.test(document.querySelector('#problem-title')?.textContent || '')`,
    {attempts: 160, interval: 100}
  ).catch(() => false);
  check(ready, 'practice problem and editor load');

  const setEditor = async (code, cursor = 0) => session.evaluate(`(() => {
    const input = document.querySelector('#practice-editor textarea.code-input');
    if (!input) return false;
    input.focus();
    input.value = ${JSON.stringify(code)};
    const at = Math.max(0, Math.min(input.value.length, ${Number(cursor) || 0}));
    input.setSelectionRange(at, at);
    input.dispatchEvent(new Event('input', {bubbles: true}));
    input.setSelectionRange(at, at);
    return true;
  })()`);
  const editorState = () => session.evaluate(`(() => {
    const input = document.querySelector('#practice-editor textarea.code-input');
    return {
      code: input?.value || '',
      start: input?.selectionStart ?? null,
      end: input?.selectionEnd ?? null,
      language: document.querySelector('#practice-language')?.value || '',
      draftStatus: document.querySelector('#draft-status')?.textContent || '',
      testStatus: document.querySelector('#test-status')?.textContent || ''
    };
  })()`);
  const selectLanguage = async language => {
    await session.evaluate(`(() => {
      const select = document.querySelector('#practice-language');
      if (!select) return false;
      select.value = ${JSON.stringify(language)};
      select.dispatchEvent(new Event('change', {bubbles: true}));
      return true;
    })()`);
    await sleep(650);
  };
  const run = async () => {
    await session.evaluate(`document.querySelector('#test-run')?.click(); true`);
  };

  // LC02 — first mismatch shows input, expected, actual and the differing index.
  await setEditor('function twoSum(nums, target) {\n  return [99, 99];\n}', 12);
  await sleep(350);
  await run();
  const mismatchReady = await session.waitFor(
    `!!document.querySelector('.result-row.fail .mismatch-line')`,
    {attempts: 120, interval: 100}
  ).catch(() => false);
  check(mismatchReady, 'failing run shows a first-difference row');
  const mismatch = await session.evaluate(`(() => {
    const row = document.querySelector('.result-row.fail');
    const labels = [...(row?.querySelectorAll('.line') || [])].map(line => line.querySelector('.label')?.textContent || '');
    return {
      text: row?.textContent || '',
      labels,
      mismatchIndex: row?.dataset.mismatchIndex ?? '',
      mismatchPath: row?.dataset.mismatchPath ?? '',
      tip: row?.querySelector('.mismatch-line .value')?.textContent || ''
    };
  })()`);
  check(mismatch.labels.some(label => label.startsWith('case')) && mismatch.labels.includes('expected') && mismatch.labels.includes('actual'), 'mismatch row shows case, expected and actual', JSON.stringify(mismatch.labels));
  check(mismatch.labels.includes('first difference'), 'mismatch row shows the first-difference line');
  check(/First difference at index 0/.test(mismatch.tip), 'mismatch names the differing index', mismatch.tip);
  check(mismatch.mismatchIndex === '0' && mismatch.mismatchPath === '[0]', 'mismatch exposes index and path metadata', `${mismatch.mismatchIndex} ${mismatch.mismatchPath}`);

  // LC03 — examples pass is separate from external acceptance.
  await setEditor(`function twoSum(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    const other = target - nums[i];
    if (seen.has(other)) return [seen.get(other), i];
    seen.set(nums[i], i);
  }
  return [];
}`, 14);
  await sleep(350);
  await run();
  const passReady = await session.waitFor(
    `!!document.querySelector('.results-next-card[data-example-pass="true"]')`,
    {attempts: 120, interval: 100}
  ).catch(() => false);
  check(passReady, 'passing run shows the separated success card');
  const success = await session.evaluate(`(() => {
    const card = document.querySelector('.results-next-card');
    const status = card?.querySelector('.results-success-status');
    const link = card?.querySelector('.results-challenge-link');
    return {
      title: card?.querySelector('strong')?.textContent || '',
      status: status?.textContent || '',
      remaining: card?.querySelector('.results-success-remaining')?.textContent || '',
      link: link?.getAttribute('href') || '',
      linkText: link?.textContent || '',
      examplePass: card?.dataset.examplePass || '',
      externalAcceptance: card?.dataset.externalAcceptance || '',
      cardText: card?.textContent || ''
    };
  })()`);
  check(success.examplePass === 'true' && success.externalAcceptance === 'false', 'success card separates examples from external acceptance', JSON.stringify({examplePass: success.examplePass, externalAcceptance: success.externalAcceptance}));
  check(/External acceptance: not recorded/.test(success.status) && /Published examples: passed/.test(success.status), 'success status names both parts', success.status);
  check(/External acceptance is still open/.test(success.remaining), 'success explains what remains', success.remaining);
  check(/^https:\/\/leetcode\.com\/problems\/two-sum\/?$/.test(success.link), 'success links to the full challenge', success.link);
  check(!/\bLeetCode accepted\b/i.test(success.cardText), 'example pass alone is not called accepted');

  // LC04 — cursor and drafts survive language and variant switches.
  await session.evaluate(`(() => {
    const ed = window.codefieldEditors?.activeEditor?.();
    if (ed?.selectRange) ed.selectRange(14, 14, {focus: true});
    else {
      const input = document.querySelector('#practice-editor textarea.code-input');
      input?.focus();
      input?.setSelectionRange(14, 14);
    }
    document.querySelector('#practice-editor')?.dispatchEvent(new KeyboardEvent('keyup', {bubbles: true}));
    return true;
  })()`);
  await sleep(350);
  const jsBefore = await editorState();
  check(jsBefore.start === 14 && jsBefore.end === 14, 'JavaScript cursor saved before language switch', JSON.stringify({start: jsBefore.start, end: jsBefore.end}));

  await selectLanguage('python');
  const pyCode = 'def two_sum(nums, target):\n    return [0, 1]';
  await setEditor(pyCode, 4);
  await sleep(350);
  check((await editorState()).language === 'python', 'language switched to Python');

  await selectLanguage('javascript');
  const jsRestored = await editorState();
  check(jsRestored.code.includes('const seen = new Map()'), 'JavaScript draft restored after language switch');
  check(jsRestored.start === 14 && jsRestored.end === 14, 'JavaScript cursor restored after language switch', JSON.stringify({start: jsRestored.start, end: jsRestored.end}));
  check(await session.evaluate(`document.querySelector('.results-next-card[data-example-pass="true"]') !== null`), 'JavaScript last run restored after language switch');

  await selectLanguage('python');
  const pyRestored = await editorState();
  check(pyRestored.code === pyCode, 'Python draft restored after switching back');
  check(pyRestored.start === 4 && pyRestored.end === 4, 'Python cursor restored', JSON.stringify({start: pyRestored.start, end: pyRestored.end}));

  await selectLanguage('javascript');
  await sleep(300);
  const variantButton = await session.evaluate(`(() => { const b = document.querySelector('#variant-start'); return !!b && !b.hidden; })()`);
  check(variantButton, 'harder variant button is available after the original pass');
  if (variantButton) {
    await session.evaluate(`document.querySelector('#variant-start').click(); true`);
    await sleep(700);
    const harderCode = 'function twoSum(nums, target) {\n  return [0, 3];\n}';
    await setEditor(harderCode, 5);
    await sleep(350);
    await session.evaluate(`document.querySelector('#variant-exit').click(); true`);
    await sleep(700);
    const afterVariant = await editorState();
    check(afterVariant.code.includes('const seen = new Map()'), 'original draft restored after variant switch');
    check(afterVariant.start === 14 && afterVariant.end === 14, 'original cursor restored after variant switch', JSON.stringify({start: afterVariant.start, end: afterVariant.end}));
    await session.evaluate(`document.querySelector('#variant-start').click(); true`);
    await sleep(700);
    const variantRestored = await editorState();
    check(variantRestored.code === harderCode, 'variant draft restored after switching back');
    check(variantRestored.start === 5 && variantRestored.end === 5, 'variant cursor restored', JSON.stringify({start: variantRestored.start, end: variantRestored.end}));
    await session.evaluate(`document.querySelector('#variant-exit').click(); true`);
    await sleep(700);
  }

  // Refresh and return: original draft, cursor and last run come back.
  await session.evaluate(`location.reload(); true`);
  await sleep(1600);
  const refreshedReady = await session.waitFor(
    `!!document.querySelector('#practice-editor textarea.code-input') && !/Loading/.test(document.querySelector('#problem-title')?.textContent || '')`,
    {attempts: 140, interval: 100}
  ).catch(() => false);
  check(refreshedReady, 'page refreshed with the practice editor');
  await sleep(500);
  const refreshed = await editorState();
  check(refreshed.code.includes('const seen = new Map()'), 'draft restored after refresh');
  check(refreshed.start === 14 && refreshed.end === 14, 'cursor restored after refresh', JSON.stringify({start: refreshed.start, end: refreshed.end}));
  check(await session.evaluate(`document.querySelector('.results-next-card[data-example-pass="true"]') !== null`), 'last run restored after refresh');

  await selectLanguage('python');
  const refreshedPython = await editorState();
  check(refreshedPython.code === pyCode && refreshedPython.start === 4 && refreshedPython.end === 4, 'Python draft and cursor restored after refresh', JSON.stringify({start: refreshedPython.start, end: refreshedPython.end}));

  await selectLanguage('javascript');
  await sleep(300);
  const external = await session.evaluate(`(() => {
    localStorage.setItem('codefield.leetcode.public.v1', JSON.stringify({recent: {'two-sum': {title: 'Two Sum', timestamp: '2026-12-17T00:00:00.000Z'}}}));
    return true;
  })()`);
  if (external) {
    await run();
    await session.waitFor(`document.querySelector('.results-next-card[data-external-acceptance="true"]') !== null`, {attempts: 80, interval: 100}).catch(() => {});
    const accepted = await session.evaluate(`(() => { const card = document.querySelector('.results-next-card'); return {external: card?.dataset.externalAcceptance || '', status: card?.querySelector('.results-success-status')?.textContent || '', remaining: card?.querySelector('.results-success-remaining')?.textContent || ''}; })()`);
    check(accepted.external === 'true', 'recorded LeetCode acceptance is shown separately', accepted.status);
    check(/recorded \(leetcode\)/.test(accepted.status) && /external acceptance is recorded/.test(accepted.remaining), 'accepted status names the real source');
  }

  const errors = session.consoleErrors();
  check(errors.length === 0, 'no browser console errors', errors.join(' | '));
} finally {
  await session.close();
}

await mkdir('.cache/qa', {recursive: true});
await writeFile('.cache/qa/practice-completion.json', JSON.stringify({base, problems, results}, null, 2) + '\n');
console.log('Evidence: .cache/qa/practice-completion.json');
if (problems.length) {
  console.error('Problems: ' + problems.join('; '));
  process.exit(1);
}
