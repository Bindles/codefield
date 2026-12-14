// Reproduce manual and auto-run races on Playground and Practice.
//
// Each case drives the real page, then reads the run journal that the app keeps
// in window.__codefieldRuns. A race is reported only when the journal shows one:
// a stale apply, a duplicate apply, a late apply or an auto result that landed
// after a manual run started. A case that the app cancels correctly is recorded
// as guarded, not as a race.
//
// Run: node tools/run-race-check.mjs [http://127.0.0.1:8765]
// Evidence: .cache/qa/run-races.json

import {mkdir, writeFile} from 'node:fs/promises';
import {openBrowser, sleep} from './lib/browser-session.mjs';

const BASE = (process.argv[2] || process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const OUT = '.cache/qa/run-races.json';
const SLOW_RUBY = 'total = 0\n25_000_000.times { total += 1 }\nputs total\n';
const SLOW_JS = [
  'function twoSum(nums, target) {',
  '  let total = 0;',
  '  for (let i = 0; i < 4e8; i += 1) total += i % 7;',
  '  return [0, 1];',
  '}'
].join('\n');

const cases = [];

function summary(snapshot) {
  return {
    entries: (snapshot?.entries || []).map(entry => ({
      id: entry.id,
      surface: entry.surface,
      trigger: entry.trigger,
      revision: entry.revision,
      revisionNow: entry.revisionNow,
      status: entry.status,
      applied: entry.applied,
      applies: entry.applies,
      pending: !entry.settled,
      output: String(entry.output || '').slice(0, 160)
    })),
    pending: snapshot?.pending || [],
    violations: snapshot?.violations || []
  };
}

async function installHelpers(session) {
  await session.evaluate(`window.__setCode=function(selector,text){
    const input=document.querySelector(selector);
    if(!input)return false;
    const setter=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set;
    setter.call(input,text);
    input.dispatchEvent(new Event('input',{bubbles:true}));
    input.dispatchEvent(new Event('change',{bubbles:true}));
    input.focus();
    return true;
  };window.__select=function(selector,value){
    const select=document.querySelector(selector);
    if(!select)return false;
    select.value=value;
    select.dispatchEvent(new Event('change',{bubbles:true}));
    return true;
  };true`);
}

async function snapshot(session) {
  const value = await session.evaluate('window.__codefieldRuns?window.__codefieldRuns():null');
  return summary(value);
}

async function caseRun(name, action) {
  const startedAt = Date.now();
  try {
    const detail = await action();
    cases.push({name, ok: true, durationMs: Date.now() - startedAt, ...detail});
    console.log('  ✓ ' + name + ' (' + (Date.now() - startedAt) + ' ms)');
  } catch (error) {
    cases.push({name, ok: false, durationMs: Date.now() - startedAt, error: error.message});
    console.log('  ✗ ' + name + ': ' + error.message);
  }
}

async function resetPlayground(session, {auto = false, code = 'word = "hello"\nword.chars.tally\n'} = {}) {
  await session.evaluate('window.__codefieldRunsReset()');
  if (await session.evaluate('document.querySelector("#language").value') !== 'ruby') {
    await session.evaluate('window.__select("#language","ruby")');
    await sleep(1200);
  }
  await session.evaluate('const t=document.querySelector("#live-preview-toggle");if(t&&t.checked!==' + auto + '){t.checked=' + auto + ';t.dispatchEvent(new Event("change",{bubbles:true}))}');
  await session.evaluate('window.__setCode("#editor textarea.code-input",' + JSON.stringify(code) + ')');
  await sleep(400);
  await session.evaluate('window.__codefieldRunsReset()');
}

async function playground(session) {
  await session.goto(BASE + '/app/?debug=run');
  await session.waitFor('typeof window.__codefieldRuns === "function"', {attempts: 150});
  await session.waitFor('!!document.querySelector("#editor textarea.code-input")', {attempts: 100});
  await installHelpers(session);
  await resetPlayground(session);

  await caseRun('playground: double click Run', async () => {
    await resetPlayground(session, {code: SLOW_RUBY});
    await session.evaluate('document.querySelector("#run").click();setTimeout(()=>document.querySelector("#run").click(),150)');
    await sleep(250);
    const busy = await session.evaluate('document.querySelector("#run").disabled');
    await session.waitFor('!/RUNNING|STARTING/.test(document.querySelector("#output-status").textContent)', {attempts: 160});
    await sleep(300);
    const journal = await snapshot(session);
    return {busyAfterFirstClick: busy, status: await session.evaluate('document.querySelector("#output-status").textContent'), journal};
  });

  await caseRun('playground: slow run', async () => {
    await session.evaluate('window.__codefieldRunsReset()');
    await resetPlayground(session, {code: SLOW_RUBY});
    const started = Date.now();
    await session.evaluate('document.querySelector("#run").click()');
    await sleep(400);
    const busy = await session.evaluate('document.querySelector("#run").disabled');
    await session.waitFor('!/RUNNING|STARTING/.test(document.querySelector("#output-status").textContent)', {attempts: 200});
    const journal = await snapshot(session);
    return {busyAt400ms: busy, wallMs: Date.now() - started, status: await session.evaluate('document.querySelector("#output-status").textContent'), journal};
  });

  await caseRun('playground: rapid edit during run', async () => {
    await session.evaluate('window.__codefieldRunsReset()');
    await resetPlayground(session, {code: SLOW_RUBY});
    await session.evaluate('document.querySelector("#run").click()');
    await sleep(900);
    const edited = await session.evaluate('window.__setCode("#editor textarea.code-input","puts 2")');
    await session.waitFor('!/RUNNING|STARTING/.test(document.querySelector("#output-status").textContent)', {attempts: 200});
    await sleep(400);
    const output = await session.evaluate('document.querySelector("#output").textContent.slice(0,200)');
    const journal = await snapshot(session);
    return {edited, outputAfterRun: output, journal};
  });

  await caseRun('playground: language change during run', async () => {
    await session.evaluate('window.__codefieldRunsReset()');
    await resetPlayground(session, {code: SLOW_RUBY});
    await session.evaluate('document.querySelector("#run").click()');
    await sleep(900);
    const switched = await session.evaluate('window.__select("#language","javascript")');
    await sleep(1800);
    const journal = await snapshot(session);
    return {switched, language: await session.evaluate('document.querySelector("#language").value'), status: await session.evaluate('document.querySelector("#output-status").textContent'), journal};
  });

  await caseRun('playground: manual Run during auto-run', async () => {
    // Start from a fresh page so the default Ruby auto-run setting is active.
    await session.goto(BASE + '/app/?debug=run');
    await session.waitFor('typeof window.__codefieldRuns === "function"', {attempts: 150});
    await session.waitFor('!!document.querySelector("#editor textarea.code-input")', {attempts: 100});
    await installHelpers(session);
    if (await session.evaluate('document.querySelector("#language").value') !== 'ruby') {
      await session.evaluate('window.__select("#language","ruby")');
      await sleep(1200);
    }
    await session.evaluate('localStorage.setItem("codefield.playground.autorun","1");const t=document.querySelector("#live-preview-toggle");if(t&&!t.checked){t.checked=true;t.dispatchEvent(new Event("change",{bubbles:true}))}');
    await sleep(250);
    const autoOn = await session.evaluate('document.querySelector("#live-preview-toggle").checked');
    await session.evaluate('window.__setCode("#editor textarea.code-input",' + JSON.stringify(SLOW_RUBY) + ')');
    await sleep(1500);
    const autoStarted = await session.evaluate('window.__codefieldRuns().entries.some(entry=>entry.trigger==="auto")');
    const previewStatus = await session.evaluate('document.querySelector("#live-preview-status").textContent');
    await session.evaluate('document.querySelector("#run").click()');
    await session.waitFor('!/RUNNING|STARTING/.test(document.querySelector("#output-status").textContent)', {attempts: 250});
    await sleep(900);
    const journal = await snapshot(session);
    return {autoOn, autoStarted, previewStatus, journal};
  });
}

async function practice(session) {
  await session.goto(BASE + '/app/problems-v2.html?slug=two-sum&mode=problem&debug=run');
  await session.waitFor('typeof window.__codefieldRuns === "function"', {attempts: 150});
  await session.waitFor('!!document.querySelector("#practice-editor textarea.code-input")', {attempts: 150});
  await installHelpers(session);
  await session.evaluate('window.__codefieldRunsReset()');
  await session.evaluate('const t=document.querySelector("#trace-toggle");if(t&&t.checked){t.checked=false;t.dispatchEvent(new Event("change",{bubbles:true}))}');
  await sleep(300);

  await caseRun('practice: double click Run examples', async () => {
    await session.evaluate('window.__codefieldRunsReset()');
    await session.evaluate('window.__setCode("#practice-editor textarea.code-input",' + JSON.stringify(SLOW_JS) + ')');
    await sleep(400);
    await session.evaluate('document.querySelector("#test-run").click();setTimeout(()=>document.querySelector("#test-run").click(),150)');
    await sleep(200);
    const busy = await session.evaluate('document.querySelector("#test-run").disabled');
    await session.waitFor('!document.querySelector("#test-run").disabled', {attempts: 200});
    await sleep(400);
    const journal = await snapshot(session);
    return {busyAfterFirstClick: busy, status: await session.evaluate('document.querySelector("#test-status").textContent'), journal};
  });

  await caseRun('practice: slow run (heavy loop)', async () => {
    await session.evaluate('window.__codefieldRunsReset()');
    await session.evaluate('window.__setCode("#practice-editor textarea.code-input",' + JSON.stringify(SLOW_JS) + ')');
    await sleep(400);
    const started = Date.now();
    await session.evaluate('document.querySelector("#test-run").click()');
    await sleep(300);
    const busy = await session.evaluate('document.querySelector("#test-run").disabled');
    await session.waitFor('!document.querySelector("#test-run").disabled', {attempts: 260});
    const journal = await snapshot(session);
    return {busyAt300ms: busy, wallMs: Date.now() - started, status: await session.evaluate('document.querySelector("#test-status").textContent'), journal};
  });

  await caseRun('practice: rapid edit during run', async () => {
    await session.evaluate('window.__codefieldRunsReset()');
    await session.evaluate('window.__setCode("#practice-editor textarea.code-input",' + JSON.stringify(SLOW_JS) + ')');
    await sleep(300);
    await session.evaluate('document.querySelector("#test-run").click()');
    await sleep(150);
    const edited = await session.evaluate('window.__setCode("#practice-editor textarea.code-input",' + JSON.stringify(SLOW_JS + '\n// edited during the run') + ')');
    await session.waitFor('!document.querySelector("#test-run").disabled', {attempts: 260});
    await session.waitFor('window.__codefieldRuns().pending.length === 0', {attempts: 300});
    await sleep(600);
    const journal = await snapshot(session);
    return {edited, status: await session.evaluate('document.querySelector("#test-status").textContent'), results: await session.evaluate('document.querySelector("#results").textContent.slice(0,180)'), journal};
  });

  await caseRun('practice: language change during run', async () => {
    await session.evaluate('window.__codefieldRunsReset()');
    await session.evaluate('window.__setCode("#practice-editor textarea.code-input",' + JSON.stringify(SLOW_JS) + ')');
    await sleep(300);
    await session.evaluate('document.querySelector("#test-run").click()');
    await sleep(150);
    const switched = await session.evaluate('window.__select("#practice-language","python")');
    await session.waitFor('window.__codefieldRuns().pending.length === 0', {attempts: 300});
    await sleep(600);
    const journal = await snapshot(session);
    return {switched, language: await session.evaluate('document.querySelector("#practice-language").value'), journal};
  });
}

const session = await openBrowser({url: BASE + '/app/', width: 1280, height: 900, settleMs: 1500});
try {
  console.log('Playground — ' + BASE + '/app/');
  await playground(session);
  console.log('Practice — ' + BASE + '/app/problems-v2.html');
  await practice(session);
} finally {
  await session.close();
}

const violations = cases.flatMap(item => (item.journal?.violations || []).map(violation => ({case: item.name, ...violation})));
const incomplete = cases.filter(item => item.ok && item.journal && (item.journal.pending || []).length).map(item => ({case: item.name, pending: item.journal.pending}));
const guarded = cases.filter(item => item.ok && item.journal && !item.journal.violations.length && !(item.journal.pending || []).length).map(item => item.name);
const report = {
  checkedAt: new Date().toISOString(),
  base: BASE,
  browser: session.browser,
  cases,
  violations,
  incomplete,
  guarded,
  consoleErrors: session.consoleErrors()
};

await mkdir('.cache/qa', {recursive: true});
await writeFile(OUT, JSON.stringify(report, null, 2) + '\n');

console.log('\nDetected races: ' + violations.length);
for (const violation of violations) console.log('  · ' + violation.case + ': ' + violation.kind + ' ' + violation.id);
console.log('Guarded cases: ' + guarded.length + '/' + cases.filter(item => item.ok).length);
console.log('Incomplete cases: ' + incomplete.length);
for (const item of incomplete) console.log('  ! ' + item.case + ': still pending ' + item.pending.join(', '));
console.log('Console errors: ' + report.consoleErrors.length);
console.log('Evidence: ' + OUT);
if (incomplete.length) process.exitCode = 1;
