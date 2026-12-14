// UX01 · Map the first session.
//
// This tool drives the real app in a fresh browser profile and records how long
// each first-session step takes: start the app, open a problem, run an example,
// hit an error and recover. It is an automated proxy for the five-user study in
// the kanban card. Real user observation is still required.
//
// Usage:
//   node tools/first-session-map.mjs                # both journeys, two widths
//   node tools/first-session-map.mjs --journey practice
//   node tools/first-session-map.mjs --json         # also print raw JSON
//
// Evidence: .cache/ux/first-session.json

import fs from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {openBrowser, sleep, browserAvailable} from './lib/browser-session.mjs';

export const BASE = process.env.CODEFIELD_URL || 'http://127.0.0.1:8765';

const VIEWPORTS = [
  {name: 'desktop', width: 1280, height: 800},
  {name: 'phone', width: 390, height: 844}
];

const BROKEN_RUBY = 'def broken(';
const FIXED_RUBY = 'puts 6 * 7';
const BROKEN_JS = 'var twoSum = function(nums, target) {';
const FIXED_JS = [
  'var twoSum = function(nums, target) {',
  '  const seen = new Map();',
  '  for (let i = 0; i < nums.length; i++) {',
  '    const need = target - nums[i];',
  '    if (seen.has(need)) return [seen.get(need), i];',
  '    seen.set(nums[i], i);',
  '  }',
  '};'
].join('\n');

export const STEP_LABELS = {
  'start-app': 'Open the app and see a usable editor',
  'find-problem': 'Find a problem in the picker',
  'open-problem': 'Open the problem and read it',
  'run-example': 'Run the example and see a result',
  'provoke-error': 'Break the code and see a diagnostic',
  'recover-error': 'Fix the code and see success'
};

export const JOURNEYS = {
  playground: {
    id: 'playground',
    title: 'Playground · Find a problem, run it, recover',
    url: '/app/',
    steps: ['start-app', 'find-problem', 'open-problem', 'run-example', 'provoke-error', 'recover-error']
  },
  practice: {
    id: 'practice',
    title: 'Practice · Open Two Sum, run examples, recover',
    url: '/app/problems-v2.html?problem=two-sum&mode=problem',
    steps: ['start-app', 'run-example', 'provoke-error', 'recover-error']
  }
};

const codeSelector = journeyId => journeyId === 'practice' ? '.code-input' : '#editor textarea';

async function evaluate(session, expression) {
  const value = await session.evaluate(expression);
  if (value && typeof value === 'object' && value.__error) throw new Error(value.__error);
  return value;
}

async function selectAll(session, selector) {
  const quoted = JSON.stringify(selector);
  await evaluate(session, `(()=>{const input=document.querySelector(${quoted});input.focus();input.select();})()`);
  await sleep(60);
}

async function replaceCode(session, journeyId, text) {
  const selector = codeSelector(journeyId);
  const quoted = JSON.stringify(selector);
  const read = () => evaluate(session, `document.querySelector(${quoted})?.value`);
  let actual;
  let retries = 0;
  for (let attempt = 0; attempt < 3; attempt++) {
    await selectAll(session, selector);
    await session.page('Input.insertText', {text});
    for (let poll = 0; poll < 10; poll++) {
      actual = await read();
      if (String(actual ?? '').trimEnd() === text) return retries;
      await sleep(50);
    }
    retries += 1;
  }
  actual = await read();
  throw new Error('The editor did not accept the replacement code. Wanted ' + text.length + ' chars, got ' + String(actual ?? '').length + ': ' + JSON.stringify(String(actual ?? '').slice(0, 80)));
}

async function clickQuiet(session, expression) {
  try { await evaluate(session, expression); } catch { /* the next document replaces this one */ }
}

// A control can exist before its handler is attached. Click again, like a
// person would, and count the extra click as friction.
async function clickUntil(session, selector, ready, {attempts = 3, window = 1000} = {}) {
  const quoted = JSON.stringify(selector);
  let extra = 0;
  for (let attempt = 0; attempt < attempts; attempt++) {
    await clickQuiet(session, 'document.querySelector(' + quoted + ').click()');
    try {
      await waitUntil(session, ready, {timeout: window});
      return extra;
    } catch (error) {
      if (attempt === attempts - 1) throw error;
      extra += 1;
      await sleep(250);
    }
  }
  return extra;
}

// A run can be dropped while the runtime restarts after an error. Click again,
// like a person would, and count the extra click as friction.
async function clickRunUntil(session, button, ready, {attempts = 3, window = 8000, finalWindow = 30000} = {}) {
  const quoted = JSON.stringify(button);
  let extra = 0;
  for (let attempt = 0; attempt < attempts; attempt++) {
    await evaluate(session, 'document.querySelector(' + quoted + ').click()');
    try {
      await waitUntil(session, ready, {timeout: attempt === attempts - 1 ? finalWindow : window});
      return extra;
    } catch (error) {
      if (attempt === attempts - 1) throw error;
      extra += 1;
      await sleep(600);
    }
  }
  return extra;
}

async function typeInto(session, selector, text) {
  const quoted = JSON.stringify(selector);
  await evaluate(session, `document.querySelector(${quoted})?.focus()`);
  await session.page('Input.insertText', {text});
  await sleep(120);
  return evaluate(session, `document.querySelector(${quoted})?.value`);
}

async function waitUntil(session, expression, {timeout = 30000, label = 'step'} = {}) {
  const started = performance.now();
  while (performance.now() - started < timeout) {
    if (await evaluate(session, expression) === true) return Math.round(performance.now() - started);
    await sleep(80);
  }
  throw new Error('Timed out after ' + timeout + ' ms: ' + label);
}

async function runStep(session, step, action) {
  const started = performance.now();
  try {
    const note = await action();
    return {id: step, label: STEP_LABELS[step], ms: Math.round(performance.now() - started), ok: true, note: note || ''};
  } catch (error) {
    return {id: step, label: STEP_LABELS[step], ms: Math.round(performance.now() - started), ok: false, note: error.message};
  }
}

export async function runJourney({journeyId, viewport}) {
  const journey = JOURNEYS[journeyId];
  if (!journey) throw new Error('Unknown journey ' + journeyId);
  const url = BASE.replace(/\/$/, '') + journey.url;
  const session = await openBrowser({url: 'about:blank', width: viewport.width, height: viewport.height});
  const steps = [];
  let retries = 0;
  try {
    for (const step of journey.steps) {
      if (step === 'start-app') {
        steps.push(await runStep(session, step, async () => {
          const started = performance.now();
          // Navigate without the helper's settle delay so the number is the real wait.
          await session.page('Page.navigate', {url});
          const ready = journeyId === 'practice'
            ? '!!document.querySelector("#test-run") && (document.querySelector(".code-editor")?.getBoundingClientRect().width || 0) > 0'
            : 'document.querySelector("#run")?.disabled === false';
          await waitUntil(session, ready, {timeout: 45000, label: step});
          return 'loaded in ' + Math.round(performance.now() - started) + ' ms';
        }));
      } else if (step === 'find-problem') {
        steps.push(await runStep(session, step, async () => {
          // A person needs a moment to read the screen before the first click.
          await sleep(400);
          retries += await clickUntil(session, '#problem-picker-open', 'document.querySelector("#problem-picker")?.open === true');
          await typeInto(session, '#problem-picker-search', 'Two Sum');
          await waitUntil(session, 'document.querySelectorAll("#problem-picker-results button").length > 0', {timeout: 10000, label: step});
          const result = await evaluate(session, 'document.querySelector("#problem-picker-results button")?.textContent.trim()');
          return 'first result: ' + result;
        }));
      } else if (step === 'open-problem') {
        steps.push(await runStep(session, step, async () => {
          await clickQuiet(session, 'document.querySelector("#problem-picker-results button").click()');
          await waitUntil(session, '(document.body?.innerText || "").includes("Two Sum") && document.querySelector("#problem-picker")?.open === false', {timeout: 15000, label: step});
          const code = await evaluate(session, 'document.querySelector("#editor textarea")?.value.slice(0, 60)');
          return 'starter: ' + JSON.stringify(code);
        }));
      } else if (step === 'run-example') {
        steps.push(await runStep(session, step, async () => {
          const button = journeyId === 'practice' ? '#test-run' : '#run';
          await waitUntil(session, '!!document.querySelector(' + JSON.stringify(button) + ') && document.querySelector(' + JSON.stringify(button) + ').disabled !== true', {timeout: 15000, label: step});
          await evaluate(session, 'document.querySelector(' + JSON.stringify(button) + ').click()');
          const ready = journeyId === 'practice'
            ? '/(pass|Could not run|ERROR)/i.test(document.querySelector("#test-status")?.textContent || "")'
            : '/[^\\s]/.test(document.querySelector("#output")?.innerText || "") && !/will appear here/i.test(document.querySelector("#output")?.innerText || "")';
          await waitUntil(session, ready, {timeout: 60000, label: step});
          const output = journeyId === 'practice'
            ? await evaluate(session, 'document.querySelector("#test-status")?.textContent')
            : await evaluate(session, 'document.querySelector("#output")?.innerText.slice(0, 60)');
          return 'result: ' + JSON.stringify(String(output).slice(0, 80));
        }));
      } else if (step === 'provoke-error') {
        steps.push(await runStep(session, step, async () => {
          retries += await replaceCode(session, journeyId, journeyId === 'practice' ? BROKEN_JS : BROKEN_RUBY);
          const button = journeyId === 'practice' ? '#test-run' : '#run';
          await waitUntil(session, '!!document.querySelector(' + JSON.stringify(button) + ') && document.querySelector(' + JSON.stringify(button) + ').disabled !== true', {timeout: 15000, label: step});
          const ready = journeyId === 'practice'
            ? '/Could not run|SyntaxError|ERROR/i.test(document.querySelector("#results")?.innerText || "")'
            : '/SyntaxError|error/i.test(document.querySelector("#output")?.innerText || "")';
          retries += await clickRunUntil(session, button, ready, {attempts: 2, window: 15000});
          const text = journeyId === 'practice'
            ? await evaluate(session, 'document.querySelector("#results")?.innerText.slice(0, 60)')
            : await evaluate(session, 'document.querySelector("#output")?.innerText.slice(0, 60)');
          return 'diagnostic: ' + JSON.stringify(String(text).replace(/\s+/g, ' ').slice(0, 70));
        }));
      } else if (step === 'recover-error') {
        steps.push(await runStep(session, step, async () => {
          retries += await replaceCode(session, journeyId, journeyId === 'practice' ? FIXED_JS : FIXED_RUBY);
          const button = journeyId === 'practice' ? '#test-run' : '#run';
          await waitUntil(session, '!!document.querySelector(' + JSON.stringify(button) + ') && document.querySelector(' + JSON.stringify(button) + ').disabled !== true', {timeout: 15000, label: step});
          const ready = journeyId === 'practice'
            ? '/5\\s*\\/\\s*5/.test(document.querySelector("#test-status")?.textContent || "")'
            : '/42/.test(document.querySelector("#output")?.innerText || "")';
          try {
            retries += await clickRunUntil(session, button, ready);
          } catch (error) {
            const state = await evaluate(session, '({output: (document.querySelector("#output")?.innerText || "").slice(-160), code: (document.querySelector("#editor textarea")?.value || "").slice(0, 60), disabled: document.querySelector("#run")?.disabled})');
            throw new Error(error.message + ' :: ' + JSON.stringify(state));
          }
          const text = journeyId === 'practice'
            ? await evaluate(session, 'document.querySelector("#test-status")?.textContent')
            : await evaluate(session, 'document.querySelector("#output")?.innerText.slice(-40)');
          return 'success: ' + JSON.stringify(String(text).replace(/\s+/g, ' ').slice(0, 70));
        }));
      } else {
        throw new Error('Unknown step ' + step);
      }
    }
  } finally {
    await session.close();
  }
  return {
    journey: journeyId,
    title: journey.title,
    viewport: viewport.name,
    width: viewport.width,
    height: viewport.height,
    steps,
    retries,
    consoleErrors: session.consoleErrors(),
    failedRequests: session.failedRequests()
  };
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : Math.round((sorted[middle - 1] + sorted[middle]) / 2);
}

export function rankFriction(runs) {
  const groups = new Map();
  for (const run of runs) {
    for (const step of run.steps) {
      const group = groups.get(step.id) || {id: step.id, label: step.label, samples: [], failed: 0, journeys: new Set()};
      group.journeys.add(run.journey);
      if (step.ok) group.samples.push(step.ms);
      else group.failed += 1;
      groups.set(step.id, group);
    }
  }
  const rows = [...groups.values()].map(group => ({
    id: group.id,
    label: group.label,
    journeys: [...group.journeys],
    samples: group.samples.length,
    failed: group.failed,
    meanMs: group.samples.length ? Math.round(group.samples.reduce((sum, ms) => sum + ms, 0) / group.samples.length) : null,
    medianMs: group.samples.length ? median(group.samples) : null,
    maxMs: group.samples.length ? Math.max(...group.samples) : null
  }));
  const measured = rows.filter(row => row.medianMs !== null).sort((a, b) => b.medianMs - a.medianMs);
  const total = measured.reduce((sum, row) => sum + row.meanMs, 0);
  for (const row of measured) row.share = total ? row.meanMs / total : 0;
  const failed = rows.filter(row => row.medianMs === null).sort((a, b) => b.failed - a.failed);
  return [...measured, ...failed];
}

export function formatTable(rows) {
  const header = ['#', 'Step', 'Median ms', 'Mean ms', 'Max ms', 'Share', 'Runs', 'Failed'];
  const lines = [header.join(' | '), header.map(() => '---').join(' | ')];
  rows.forEach((row, index) => {
    lines.push([
      String(index + 1),
      row.label,
      row.medianMs === null ? '—' : String(row.medianMs),
      row.meanMs === null ? '—' : String(row.meanMs),
      row.maxMs === null ? '—' : String(row.maxMs),
      row.meanMs === null ? '—' : (row.share * 100).toFixed(1) + '%',
      String(row.samples),
      String(row.failed)
    ].join(' | '));
  });
  return lines.join('\n');
}

function printRun(run) {
  console.log('\n' + run.title + ' · ' + run.viewport + ' ' + run.width + '×' + run.height);
  for (const step of run.steps) {
    const mark = step.ok ? 'ok  ' : 'FAIL';
    console.log('  ' + mark + ' ' + String(step.ms).padStart(6) + ' ms  ' + step.label + (step.note ? ' — ' + step.note : ''));
  }
  if (run.retries) console.log('  retries: ' + run.retries);
  if (run.consoleErrors.length) console.log('  console errors: ' + run.consoleErrors.length);
  if (run.failedRequests.length) console.log('  failed requests: ' + run.failedRequests.length);
}

export async function main(argv = process.argv.slice(2)) {
  const only = argv.includes('--journey') ? argv[argv.indexOf('--journey') + 1] : '';
  const asJson = argv.includes('--json');
  if (!browserAvailable()) {
    console.error('No Chrome or Edge binary found. Set LAB_BROWSER_PATH.');
    return 2;
  }
  const journeys = only ? [JOURNEYS[only]] : Object.values(JOURNEYS);
  if (journeys.some(journey => !journey)) {
    console.error('Unknown journey ' + only + '. Use playground or practice.');
    return 2;
  }
  const startedAt = new Date().toISOString();
  const runs = [];
  for (const journey of journeys) {
    for (const viewport of VIEWPORTS) {
      const run = await runJourney({journeyId: journey.id, viewport});
      runs.push(run);
      printRun(run);
    }
  }
  const ranking = rankFriction(runs);
  console.log('\nFriction ranking by median time lost (all runs)');
  console.log(formatTable(ranking));
  const evidence = {
    card: 'UX01',
    kind: 'automated-proxy',
    generatedAt: startedAt,
    base: BASE,
    viewports: VIEWPORTS,
    runs,
    ranking: ranking.map(row => ({...row, share: row.share === undefined ? null : Number(row.share.toFixed(4))})),
    limitations: [
      'Automated proxy only: no real user was observed.',
      'The five-user first-session study in UX01 is still open.',
      'Times include local headless rendering and the Ruby/JavaScript runtime warm-up on this machine.',
      'Network and device conditions differ from a physical Android phone.'
    ]
  };
  await fs.mkdir('.cache/ux', {recursive: true});
  await fs.writeFile('.cache/ux/first-session.json', JSON.stringify(evidence, null, 2) + '\n');
  console.log('\nEvidence: .cache/ux/first-session.json');
  if (asJson) console.log(JSON.stringify(evidence));
  return runs.every(run => run.steps.every(step => step.ok)) ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().then(code => { process.exitCode = code; }).catch(error => {
    console.error(error.stack || error.message);
    process.exitCode = 1;
  });
}
