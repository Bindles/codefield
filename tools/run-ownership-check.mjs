// Prove one run owner on both surfaces.
//
// Part A drives app/run-owner.js through 100 reordered completions, with no
// browser and no timers. Part B drives the real pages: a slow run is edited
// during execution, and the late result must not reach the screen.
//
// Run: node tools/run-ownership-check.mjs [http://127.0.0.1:8765]
// Evidence: .cache/qa/run-ownership.json

import {mkdir, writeFile} from 'node:fs/promises';
import {openBrowser, sleep} from './lib/browser-session.mjs';
import {createRunOwner} from '../app/run-owner.js';

const BASE = (process.argv[2] || process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const OUT = '.cache/qa/run-ownership.json';
const SLOW_RUBY = 'total = 0\n25_000_000.times { total += 1 }\nputs total\n';
const SLOW_JS = [
  'function twoSum(nums, target) {',
  '  let total = 0;',
  '  for (let i = 0; i < 4e8; i += 1) total += i % 7;',
  '  return [0, 1];',
  '}'
].join('\n');

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function reorderedRuns() {
  const random = seeded(20261214);
  const failures = [];
  let applied = 0;
  for (let round = 0; round < 100; round++) {
    const owner = createRunOwner();
    const auto = owner.begin({trigger: 'auto', revision: 'rev-b'});
    const first = owner.begin({trigger: 'manual', revision: 'rev-a'});
    const last = owner.begin({trigger: 'manual', revision: 'rev-c'});
    const runs = [
      {id: auto, name: 'auto', revision: 'rev-b'},
      {id: first, name: 'first manual', revision: 'rev-a'},
      {id: last, name: 'last manual', revision: 'rev-c'}
    ];
    for (let index = runs.length - 1; index > 0; index--) {
      const swap = Math.floor(random() * (index + 1));
      [runs[index], runs[swap]] = [runs[swap], runs[index]];
    }
    let applies = 0;
    for (const run of runs) {
      const revisionNow = run.name === 'first manual' && random() < 0.5 ? 'rev-c' : run.revision;
      if (owner.shouldApply(run.id, {revisionNow})) {
        applies += 1;
        applied += 1;
        if (run.name !== 'last manual') failures.push({round, applied: run.name});
      }
      owner.settle(run.id);
    }
    if (applies !== 1) failures.push({round, applies});
  }
  return {rounds: 100, applied, failures};
}

async function browserRuns() {
  const session = await openBrowser({url: BASE + '/app/?debug=run', width: 1280, height: 900, settleMs: 1400});
  const cases = [];
  try {
    await session.waitFor('typeof window.__codefieldRuns === "function"', {attempts: 150});
    await session.waitFor('!!document.querySelector("#editor textarea.code-input")', {attempts: 100});
    await session.evaluate('window.__codefieldRunsReset()');
    const setCode = async value => session.evaluate(`(()=>{const input=document.querySelector("#editor textarea.code-input");if(!input)return false;const setter=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,"value").set;setter.call(input,${JSON.stringify(value)});input.dispatchEvent(new Event("input",{bubbles:true}));input.dispatchEvent(new Event("change",{bubbles:true}));return true})()`);
    await setCode(SLOW_RUBY);
    await sleep(300);
    await session.evaluate('document.querySelector("#run").click();true');
    await sleep(900);
    await setCode('puts 2');
    await session.waitFor('!/RUNNING|STARTING/.test(document.querySelector("#output-status").textContent)', {attempts: 240});
    await sleep(500);
    const playground = await session.evaluate('({status:document.querySelector("#output-status").textContent,note:document.querySelector("#execution-note").textContent,output:document.querySelector("#output").textContent.slice(0,80),journal:window.__codefieldRuns()})');
    const stale = /25000000/.test(playground.output);
    cases.push({
      case: 'playground: edit during a slow run',
      ok: !stale && /STALE/.test(playground.status),
      staleResultOnScreen: stale,
      status: playground.status,
      note: playground.note,
      journal: (playground.journal.entries || []).map(entry => ({id: entry.id, status: entry.status, applied: entry.applied})),
      violations: (playground.journal.violations || []).map(item => item.kind)
    });

    await session.goto(BASE + '/app/problems-v2.html?slug=two-sum&mode=problem&debug=run');
    await session.waitFor('typeof window.__codefieldRuns === "function"', {attempts: 150});
    await session.waitFor('!!document.querySelector("#practice-editor textarea.code-input")', {attempts: 150});
    await session.evaluate('const t=document.querySelector("#trace-toggle");if(t&&t.checked){t.checked=false;t.dispatchEvent(new Event("change",{bubbles:true}))}');
    await session.evaluate('window.__codefieldRunsReset()');
    const setPractice = async value => session.evaluate(`(()=>{const input=document.querySelector("#practice-editor textarea.code-input");if(!input)return false;const setter=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,"value").set;setter.call(input,${JSON.stringify(value)});input.dispatchEvent(new Event("input",{bubbles:true}));input.dispatchEvent(new Event("change",{bubbles:true}));return true})()`);
    await setPractice(SLOW_JS);
    await sleep(300);
    await session.evaluate('document.querySelector("#test-run").click();true');
    await sleep(150);
    await setPractice(SLOW_JS + '\n// edited during the run');
    await session.waitFor('window.__codefieldRuns().pending.length === 0', {attempts: 300});
    await sleep(400);
    const practice = await session.evaluate('({status:document.querySelector("#test-status").textContent,results:document.querySelector("#results").textContent.slice(0,80),journal:window.__codefieldRuns()})');
    const entry = (practice.journal.entries || []).at(-1) || {};
    cases.push({
      case: 'practice: edit during a slow run',
      ok: entry.status === 'superseded' && entry.applied === false,
      status: practice.status,
      results: practice.results,
      journal: {id: entry.id, status: entry.status, applied: entry.applied},
      violations: (practice.journal.violations || []).map(item => item.kind)
    });
    return {cases, consoleErrors: session.consoleErrors(), failedRequests: session.failedRequests().length};
  } finally {
    await session.close();
  }
}

const reordered = reorderedRuns();
console.log('Reordered completions: ' + reordered.rounds + ' rounds, ' + reordered.applied + ' applied, ' + reordered.failures.length + ' failures');

let browser = {cases: [], consoleErrors: [], failedRequests: 0, error: ''};
try {
  browser = await browserRuns();
} catch (error) {
  browser.error = error.message;
}
for (const item of browser.cases) {
  console.log((item.ok ? '  ✓ ' : '  ✗ ') + item.case + ' | status: ' + item.status + ' | stale on screen: ' + Boolean(item.staleResultOnScreen));
  if (!item.ok) console.log('    journal: ' + JSON.stringify(item.journal) + ' violations: ' + item.violations.join(','));
}
if (browser.error) console.log('Browser check failed: ' + browser.error);

const failed = reordered.failures.length > 0 || Boolean(browser.error) || browser.cases.length !== 2 || browser.cases.some(item => !item.ok) || browser.consoleErrors.length > 0;
const report = {
  checkedAt: new Date().toISOString(),
  base: BASE,
  reordered,
  browser,
  failed
};

await mkdir('.cache/qa', {recursive: true});
await writeFile(OUT, JSON.stringify(report, null, 2) + '\n');

console.log('Console errors: ' + browser.consoleErrors.length);
console.log('Evidence: ' + OUT);
if (failed) process.exitCode = 1;
