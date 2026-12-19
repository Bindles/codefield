// QA02 · Automate the critical journey.
//
// One real browser run covers the repeating learner loop on both surfaces:
// edit, run, save, reload and restore on Playground; run, break and retry on
// Practice. Every step writes a screenshot, its console errors, its failed
// requests and a Chrome trace of the page phase.
//
// Usage:
//   node tools/critical-journey.mjs
//
// Evidence:
//   .cache/qa/journey/<timestamp>/NN-step.png
//   .cache/qa/journey/<timestamp>/<phase>-trace.json
//   .cache/qa/journey/latest.json
//
// The tool exits non-zero when a critical step fails.

import {mkdir, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {openBrowser, sleep, browserAvailable} from './lib/browser-session.mjs';

export const BASE = (process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
export const JOURNEY_STEPS = [
  'playground.open',
  'playground.edit',
  'playground.run',
  'playground.save',
  'playground.reload',
  'playground.restore',
  'playground.break',
  'playground.retry',
  'practice.open',
  'practice.run',
  'practice.break',
  'practice.retry'
];

const MARKER = 'journey-' + Date.now().toString(36);
const GOOD_RUBY = 'puts "' + MARKER + '"';
const BROKEN_RUBY = 'def broken(';
const GOOD_JS = [
  'var twoSum = function(nums, target) {',
  '  const seen = new Map();',
  '  for (let i = 0; i < nums.length; i++) {',
  '    const need = target - nums[i];',
  '    if (seen.has(need)) return [seen.get(need), i];',
  '    seen.set(nums[i], i);',
  '  }',
  '  return [];',
  '};'
].join('\n');
const BROKEN_JS = 'var twoSum = function(nums, target) { return [0,; };';

export function stepPassed(step) {
  return Boolean(step && step.ok === true);
}

export function summarize(steps = []) {
  const passed = steps.filter(stepPassed).length;
  const failed = steps.length - passed;
  return {
    total: steps.length,
    passed,
    failed,
    complete: steps.length === JOURNEY_STEPS.length,
    ok: steps.length === JOURNEY_STEPS.length && failed === 0
  };
}

export function failedRequestsFrom(events = []) {
  const urls = new Map();
  for (const event of events) {
    if (event.method === 'Network.requestWillBeSent') {
      urls.set(event.params.requestId, event.params.request.url);
    }
  }
  return events
    .filter(event => event.method === 'Network.loadingFailed')
    .map(event => ({
      url: urls.get(event.params.requestId) || '',
      error: event.params.errorText || '',
      cancelled: Boolean(event.params.canceled)
    }));
}

function stamp() {
  return new Date().toISOString().replace(/[:.]/g, '-');
}

async function evaluate(session, expression) {
  const value = await session.evaluate(expression);
  if (value && typeof value === 'object' && value.__error) throw new Error(value.__error);
  return value;
}

async function openPlayground(session) {
  await session.goto(BASE + '/app/');
  await session.waitFor('typeof window.__cfHydrate === "function"', {attempts: 100});
  await evaluate(session, 'window.__cfHydrate?.(); true');
  await session.waitFor('document.documentElement.dataset.cfHydrated === "1"', {attempts: 220});
  await session.waitFor('!!document.querySelector("#editor textarea.code-input") && !!document.querySelector("#save-status") && !!document.querySelector("#run")', {attempts: 150});
  await sleep(500);
}

async function setCode(session, selector, text) {
  const expression = `(()=>{
    const input=document.querySelector(${JSON.stringify(selector)});
    if(!input)return false;
    const setter=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set;
    setter.call(input,${JSON.stringify(text)});
    input.dispatchEvent(new Event('input',{bubbles:true}));
    input.dispatchEvent(new Event('change',{bubbles:true}));
    input.focus();
    return true;
  })()`;
  if (await evaluate(session, expression) !== true) throw new Error('Editor not found: ' + selector);
  await sleep(120);
}

async function screenshot(session, directory, name) {
  const shot = await session.page('Page.captureScreenshot', {format: 'png'});
  if (!shot || !shot.data) return '';
  const file = directory + '/' + name + '.png';
  await writeFile(file, Buffer.from(shot.data, 'base64'));
  return file;
}

export async function runJourney({url = BASE + '/app/', width = 1280, height = 900} = {}) {
  if (!browserAvailable()) throw new Error('No Chrome or Edge binary was found. Set LAB_BROWSER_PATH.');
  const directory = '.cache/qa/journey/' + stamp();
  await mkdir(directory, {recursive: true});
  const session = await openBrowser({url: 'about:blank', width, height, settleMs: 900});
  const steps = [];
  const traces = [];
  let traceNote = '';

  async function tracePhase(name, body) {
    let started = false;
    try {
      await session.page('Tracing.start', {
        categories: 'devtools.timeline,blink.user_timing',
        transferMode: 'ReportEvents'
      });
      started = true;
    } catch (error) {
      traceNote = traceNote || 'Trace did not start: ' + error.message;
    }
    const result = await body();
    if (started) {
      try {
        await session.page('Tracing.end');
        await sleep(500);
        const collected = session.events
          .filter(event => event.method === 'Tracing.dataCollected')
          .flatMap(event => Array.isArray(event.params.value) ? event.params.value : []);
        if (collected.length) {
          const file = directory + '/' + name + '-trace.json';
          await writeFile(file, JSON.stringify(collected));
          traces.push(file);
        } else {
          traceNote = traceNote || 'Trace produced no events for ' + name + '.';
        }
      } catch (error) {
        traceNote = traceNote || 'Trace did not stop: ' + error.message;
      }
    }
    return result;
  }

  async function step(name, body) {
    const startedAt = Date.now();
    const errorsBefore = session.consoleErrors().length;
    const failedBefore = failedRequestsFrom(session.events).length;
    const detail = (await body()) || {};
    const index = String(steps.length + 1).padStart(2, '0');
    const shot = await screenshot(session, directory, index + '-' + name.replace(/\./g, '-'));
    const record = {
      name,
      ok: true,
      ms: Date.now() - startedAt,
      ...detail,
      consoleErrors: session.consoleErrors().slice(errorsBefore),
      failedRequests: failedRequestsFrom(session.events).slice(failedBefore),
      screenshot: shot
    };
    steps.push(record);
    console.log('  ✓ ' + name + ' (' + record.ms + ' ms)');
    return record;
  }

  async function fail(name, error) {
    const index = String(steps.length + 1).padStart(2, '0');
    let shot = '';
    try { shot = await screenshot(session, directory, index + '-' + name.replace(/\./g, '-') + '-FAILED'); } catch {}
    const record = {
      name,
      ok: false,
      ms: 0,
      error: error.message,
      consoleErrors: session.consoleErrors(),
      failedRequests: failedRequestsFrom(session.events),
      screenshot: shot
    };
    steps.push(record);
    console.log('  ✗ ' + name + ': ' + error.message);
    return record;
  }

  const report = {
    checkedAt: new Date().toISOString(),
    base: BASE,
    marker: MARKER,
    browser: session.browser,
    viewport: {width, height},
    directory,
    steps,
    traces,
    traceNote,
    summary: summarize(steps)
  };

  try {
    await tracePhase('playground-load', async () => {
      await openPlayground(session);
      await step('playground.open', async () => {
        const status = await evaluate(session, 'document.querySelector("#save-status").textContent');
        const value = await evaluate(session, 'document.querySelector("#editor textarea.code-input").value');
        return {status, chars: value.length};
      });
      await evaluate(session, `(()=>{const t=document.querySelector('#live-preview-toggle');if(t&&t.checked){t.checked=false;t.dispatchEvent(new Event('change',{bubbles:true}))}return true})()`);
      await step('playground.edit', async () => {
        await setCode(session, '#editor textarea.code-input', GOOD_RUBY);
        await session.waitFor('document.querySelector("#editor textarea.code-input").value.includes(' + JSON.stringify(MARKER) + ')', {attempts: 60});
        await session.waitFor('document.querySelector("#save-status").textContent === "Draft saved"', {attempts: 80});
        return {status: await evaluate(session, 'document.querySelector("#save-status").textContent')};
      });
      await step('playground.run', async () => {
        await evaluate(session, 'document.querySelector("#run").click();true');
        await session.waitFor('!/RUNNING|STARTING/.test(document.querySelector("#output-status").textContent)', {attempts: 250});
        await sleep(200);
        const output = await evaluate(session, 'document.querySelector("#output").textContent');
        if (!output.includes(MARKER)) throw new Error('The output did not show the new marker.');
        return {output: output.slice(0, 160), status: await evaluate(session, 'document.querySelector("#output-status").textContent')};
      });
      await step('playground.save', async () => {
        await session.waitFor('document.querySelector("#save-status").textContent === "Draft saved" || document.querySelector("#save-status").textContent === "Saved locally"', {attempts: 80});
        const stored = await evaluate(session, `Object.entries(localStorage).some(([key,value])=>value.includes(${JSON.stringify(MARKER)}))`);
        if (stored !== true) throw new Error('No stored value holds the marker.');
        const keys = await evaluate(session, 'Object.keys(localStorage).filter(key=>key.startsWith("codefield.playground")).sort()');
        return {status: await evaluate(session, 'document.querySelector("#save-status").textContent'), keys};
      });
    });

    await tracePhase('playground-reload', async () => {
      await openPlayground(session);
      await step('playground.reload', async () => ({
        status: await evaluate(session, 'document.querySelector("#save-status").textContent'),
        language: await evaluate(session, 'document.querySelector("#language").value')
      }));
      await step('playground.restore', async () => {
        const value = await evaluate(session, 'document.querySelector("#editor textarea.code-input").value');
        if (!value.includes(MARKER)) throw new Error('The reloaded editor lost the saved marker.');
        return {chars: value.length, restored: true};
      });
      await step('playground.break', async () => {
        await setCode(session, '#editor textarea.code-input', BROKEN_RUBY);
        await evaluate(session, 'document.querySelector("#output").textContent="";true');
        await evaluate(session, 'document.querySelector("#run").click();true');
        await session.waitFor('!/RUNNING|STARTING/.test(document.querySelector("#output-status").textContent)', {attempts: 250});
        await sleep(200);
        const text = await evaluate(session, 'document.querySelector("#output").textContent');
        if (!/error|syntax|unexpected|unfinished/i.test(text)) throw new Error('No diagnostic appeared for broken Ruby.');
        return {diagnostic: text.slice(0, 160)};
      });
      await step('playground.retry', async () => {
        await setCode(session, '#editor textarea.code-input', GOOD_RUBY);
        await evaluate(session, 'document.querySelector("#run").click();true');
        await session.waitFor('!/RUNNING|STARTING/.test(document.querySelector("#output-status").textContent)', {attempts: 250});
        await sleep(200);
        const text = await evaluate(session, 'document.querySelector("#output").textContent');
        if (!text.includes(MARKER)) throw new Error('The retry did not print the marker again.');
        return {output: text.slice(0, 160)};
      });
    });

    await tracePhase('practice-load', async () => {
      await session.goto(BASE + '/app/problems-v2.html?p=two-sum&mode=problem');
      await session.waitFor('!!document.querySelector("#practice-editor textarea.code-input")', {attempts: 250});
      await evaluate(session, `(()=>{const select=document.querySelector('#practice-language');if(!select)return false;select.value='javascript';select.dispatchEvent(new Event('change',{bubbles:true}));return true})()`);
      await evaluate(session, `(()=>{const t=document.querySelector('#trace-toggle');if(t&&t.checked){t.checked=false;t.dispatchEvent(new Event('change',{bubbles:true}))}return true})()`);
      await sleep(300);
      await step('practice.open', async () => ({
        status: await evaluate(session, 'document.querySelector("#test-status").textContent'),
        language: await evaluate(session, 'document.querySelector("#practice-language").value')
      }));
      await step('practice.run', async () => {
        await setCode(session, '#practice-editor textarea.code-input', GOOD_JS);
        await evaluate(session, 'document.querySelector("#test-run").click();true');
        await session.waitFor('!document.querySelector("#test-run").disabled', {attempts: 300});
        await sleep(400);
        const status = await evaluate(session, 'document.querySelector("#test-status").textContent');
        requireAllExamples(status, 'practice.run');
        return {status};
      });
      await step('practice.break', async () => {
        await setCode(session, '#practice-editor textarea.code-input', BROKEN_JS);
        await evaluate(session, 'document.querySelector("#test-run").click();true');
        await session.waitFor('!document.querySelector("#test-run").disabled', {attempts: 300});
        await sleep(400);
        const status = await evaluate(session, 'document.querySelector("#test-status").textContent');
        if (!isFailureStatus(status)) throw new Error('Broken code did not report a failure: ' + status);
        const text = await evaluate(session, 'document.querySelector("#results").textContent');
        return {status, results: text.slice(0, 160)};
      });
      await step('practice.retry', async () => {
        await setCode(session, '#practice-editor textarea.code-input', GOOD_JS);
        await evaluate(session, 'document.querySelector("#test-run").click();true');
        await session.waitFor('!document.querySelector("#test-run").disabled', {attempts: 300});
        await sleep(400);
        const status = await evaluate(session, 'document.querySelector("#test-status").textContent');
        requireAllExamples(status, 'practice.retry');
        return {status};
      });
    });
  } catch (error) {
    const current = JOURNEY_STEPS[steps.length] || 'unknown';
    await fail(current, error);
  } finally {
    report.summary = summarize(steps);
    report.traceNote = traceNote;
    report.consoleErrors = session.consoleErrors();
    report.failedRequests = failedRequestsFrom(session.events);
    await mkdir('.cache/qa/journey', {recursive: true});
    await writeFile('.cache/qa/journey/latest.json', JSON.stringify(report, null, 2) + '\n');
    await session.close();
  }

  return report;
}

function exampleScore(text) {
  const match = String(text).match(/(\d+)\s*\/\s*(\d+)\s+pass/i);
  return match ? {passed: Number(match[1]), total: Number(match[2])} : null;
}

function requireAllExamples(text, label) {
  const score = exampleScore(text);
  if (!score || score.total === 0 || score.passed !== score.total) {
    throw new Error(label + ': expected every example to pass, got "' + String(text).trim() + '"');
  }
}

function isFailureStatus(text) {
  const score = exampleScore(text);
  return /could not run|needs work|execution failed/i.test(text) || (score !== null && score.passed < score.total);
}

async function main() {
  console.log('Critical journey — ' + BASE);
  const report = await runJourney();
  const summary = report.summary;
  console.log('\nSteps passed: ' + summary.passed + '/' + summary.total);
  console.log('Complete journey: ' + (summary.complete ? 'yes' : 'no'));
  console.log('Screenshots: ' + report.directory);
  console.log('Traces: ' + (report.traces.length || 'none') + (report.traceNote ? ' · ' + report.traceNote : ''));
  console.log('Console errors: ' + report.consoleErrors.length);
  console.log('Failed requests: ' + report.failedRequests.length);
  console.log('Evidence: .cache/qa/journey/latest.json');
  if (!summary.ok) process.exitCode = 1;
}

const direct = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (direct) await main();
