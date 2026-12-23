// Built-app browser journey gate (Q01 browser half).
//
// One fresh browser profile walks the seeded learner loop against a running
// local server:
// start choices -> Learn checkpoint -> Practice pass/next -> Playground
// run/trace/draft reload -> Files save/backup/conflict restore.
//
// The gate writes screenshots and a JSON report under .cache/qa/journey-browser.
// Run: node tools/journey-gate.mjs --browser
// Or:  node tools/journey-browser.mjs

import {mkdir, mkdtemp, readdir, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, join, relative, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {browserAvailable, openBrowser, sleep} from './lib/browser-session.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const DEFAULT_BASE = (process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
export const BROWSER_JOURNEY_STEPS = Object.freeze(['start', 'learn', 'practice', 'playground', 'files', 'legacy']);
export const BROWSER_NOT_TESTED = Object.freeze([
  'Astra layout, CSS, spacing, and responsive visual checks (owned by Astra 6.3).',
  'Live AI model send, provider fallback over the network, microphone, and speaker hardware.',
  'Optional assistant/voice UI click-through (source contract checks only).',
  'LC10 ten-problem browser signoff, RUN07 all-language trace evidence, and extension-tab draft round trip.',
  'VIS06 visual-truth comparison and app/extension trace parity browser check.',
  'Quota recovery dialog, migration UI, all R02 retry states, non-JS runtime execution, and viewports other than 1280×900.',
  'Cross-browser, OS, and assistive-technology checks.'
]);

const CONSOLE_HOOK = `(() => {
  const bucket = [];
  window.__journeyConsoleErrors = bucket;
  const text = value => typeof value === 'string' ? value : (value && (value.stack || value.message)) || String(value);
  for (const kind of ['error', 'assert']) {
    const original = console[kind];
    console[kind] = function(...args) {
      try {
        if (kind === 'assert') {
          if (!args[0]) bucket.push('assert: ' + args.slice(1).map(text).join(' '));
        } else {
          bucket.push('error: ' + args.map(text).join(' '));
        }
      } catch {}
      return original.apply(this, args);
    };
  }
  window.addEventListener('error', event => {
    bucket.push('error: ' + (event.message || event.error?.message || 'Uncaught error'));
  });
  window.addEventListener('unhandledrejection', event => {
    bucket.push('unhandledrejection: ' + text(event.reason));
  });
})();`;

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

function stamp() {
  return new Date().toISOString().replace(/[:.]/g, '-');
}

function failedRequestsFrom(events = []) {
  const urls = new Map();
  for (const event of events) {
    if (event.method === 'Network.requestWillBeSent') {
      urls.set(event.params.requestId, event.params.request.url);
    }
  }
  return events
    .filter(event => event.method === 'Network.loadingFailed')
    .map(event => ({
      url: urls.get(event.params.requestId) || event.params.url || '',
      error: event.params.errorText || '',
      cancelled: Boolean(event.params.canceled)
    }));
}

function consoleErrorsFrom(events = []) {
  const messages = [];
  for (const event of events) {
    if (event.method === 'Runtime.exceptionThrown') {
      const details = event.params.exceptionDetails || {};
      const message = details.exception?.description || details.text || '';
      if (message) messages.push(message);
      continue;
    }
    if (event.method === 'Runtime.consoleAPICalled') {
      const type = event.params.type || '';
      if (type !== 'error' && type !== 'assert') continue;
      const message = (event.params.args || [])
        .map(arg => arg.value ?? arg.description ?? arg.unserializableValue ?? '')
        .filter(Boolean).join(' ').trim();
      messages.push(message || 'console.' + type);
      continue;
    }
    if (event.method === 'Log.entryAdded') {
      const entry = event.params.entry || {};
      if (entry.level === 'error') messages.push(entry.text || 'Browser log error');
    }
  }
  return [...new Set(messages)];
}

async function pageConsoleErrors(session) {
  const value = await session.evaluate(`(()=>{
    const bucket=Array.isArray(window.__journeyConsoleErrors)?window.__journeyConsoleErrors:[];
    window.__journeyConsoleErrors=[];
    return bucket.slice();
  })()`);
  return Array.isArray(value) ? value : [];
}

async function evaluate(session, expression) {
  const value = await session.evaluate(expression);
  if (value && typeof value === 'object' && value.__error) throw new Error(value.__error);
  return value;
}

async function setTextarea(session, selector, text) {
  const result = await evaluate(session, `(()=>{
    const input=document.querySelector(${JSON.stringify(selector)});
    if(!input) return {ok:false};
    const setter=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set;
    setter.call(input,${JSON.stringify(text)});
    input.dispatchEvent(new Event('input',{bubbles:true}));
    input.dispatchEvent(new Event('change',{bubbles:true}));
    input.focus();
    return {ok:true};
  })()`);
  if (!result?.ok) throw new Error('Textarea not found: ' + selector);
  await sleep(150);
}

async function selectValue(session, selector, value) {
  const result = await evaluate(session, `(()=>{
    const select=document.querySelector(${JSON.stringify(selector)});
    if(!select) return {ok:false};
    select.value=${JSON.stringify(value)};
    select.dispatchEvent(new Event('change',{bubbles:true}));
    return {ok:true,value:select.value};
  })()`);
  if (!result?.ok) throw new Error('Select not found: ' + selector);
  if (result.value !== value) throw new Error(`Select ${selector} did not accept ${value}.`);
  await sleep(300);
}

async function poll(session, expression, {attempts = 150, interval = 150} = {}) {
  for (let i = 0; i < attempts; i += 1) {
    const result = await session.evaluate(expression);
    if (result && result.__error) {
      await sleep(interval);
      continue;
    }
    if (result === true) return true;
    await sleep(interval);
  }
  return false;
}

async function hydratePlayground(session, base, route = '/app/index.html') {
  await session.goto(base + route);
  await session.waitFor('typeof window.__cfHydrate === "function"', {attempts: 100});
  await evaluate(session, 'window.__cfHydrate(); true');
  await session.waitFor('document.documentElement.dataset.cfHydrated === "1"', {attempts: 220});
  await session.waitFor('!!document.querySelector("#save-status") && !!document.querySelector("#run") && !!document.querySelector("#editor textarea.code-input")', {attempts: 120});
  await sleep(700);
}

function stepPassed(step) {
  return step.status === 'passed';
}

function exampleScore(text) {
  const match = String(text).match(/(\d+)\s*\/\s*(\d+)\s+pass/i);
  return match ? {passed: Number(match[1]), total: Number(match[2])} : null;
}

async function waitForDownload(directory, timeoutMs = 6000) {
  const stop = Date.now() + timeoutMs;
  while (Date.now() < stop) {
    let names = [];
    try { names = await readdir(directory); } catch {}
    const completed = names.find(name => /\.json$/i.test(name) && !/\.crdownload$/i.test(name));
    if (completed) return join(directory, completed);
    await sleep(150);
  }
  return '';
}

export async function runBrowserJourneyGate({
  base = DEFAULT_BASE,
  width = 1280,
  height = 900,
  outDir = resolve(ROOT, '.cache/qa/journey-browser'),
  writeEvidence = true
} = {}) {
  const started = new Date();
  const runDirectory = join(outDir, stamp());
  const marker = 'journey-' + Date.now().toString(36);
  const report = {
    checkedAt: started.toISOString(),
    base,
    marker,
    scope: 'built-app-browser',
    browserTested: true,
    browser: '',
    viewport: {width, height},
    directory: relative(ROOT, runDirectory).replace(/\\/g, '/'),
    status: 'failed',
    steps: [],
    summary: {total: BROWSER_JOURNEY_STEPS.length, passed: 0, failed: BROWSER_JOURNEY_STEPS.length, ok: false},
    consoleErrors: [],
    failedRequests: [],
    errors: [],
    notTested: [...BROWSER_NOT_TESTED]
  };

  const finish = async () => {
    const passed = report.steps.filter(stepPassed).length;
    report.summary = {
      total: BROWSER_JOURNEY_STEPS.length,
      passed,
      failed: report.steps.filter(step => step.status === 'failed').length,
      ok: report.steps.length === BROWSER_JOURNEY_STEPS.length && passed === BROWSER_JOURNEY_STEPS.length && report.errors.length === 0
    };
    report.status = report.summary.ok ? 'passed' : 'failed';
    if (writeEvidence) {
      await mkdir(runDirectory, {recursive: true});
      await writeFile(join(runDirectory, 'report.json'), JSON.stringify(report, null, 2) + '\n');
      await mkdir(outDir, {recursive: true});
      await writeFile(join(outDir, 'latest.json'), JSON.stringify(report, null, 2) + '\n');
    }
    return report;
  };

  if (!browserAvailable()) {
    report.errors.push('No Chrome or Edge binary was found. Set LAB_BROWSER_PATH.');
    for (const id of BROWSER_JOURNEY_STEPS) {
      report.steps.push({id, label: id, status: 'not-run', checks: [], errors: ['Browser unavailable.'], consoleErrors: [], failedRequests: []});
    }
    return finish();
  }

  let session;
  const tempDownloadDir = await mkdtemp(join(tmpdir(), 'codefield-journey-download-'));
  try {
    if (writeEvidence) await mkdir(runDirectory, {recursive: true});
    session = await openBrowser({url: 'about:blank', width, height, settleMs: 700});
    report.browser = session.browser || 'Chrome/Edge';
    await session.page('Page.addScriptToEvaluateOnNewDocument', {source: CONSOLE_HOOK});
    const seenConsoleErrors = new Set();
    const seenFailedRequests = new Set();

    async function screenshot(name) {
      try {
        const shot = await session.page('Page.captureScreenshot', {format: 'png'});
        if (!shot?.data) return '';
        const file = join(runDirectory, name + '.png');
        await writeFile(file, Buffer.from(shot.data, 'base64'));
        return relative(ROOT, file).replace(/\\/g, '/');
      } catch {
        return '';
      }
    }

    async function runStep(id, label, body) {
      const record = {
        id,
        label,
        status: 'running',
        checks: [],
        errors: [],
        consoleErrors: [],
        failedRequests: [],
        startedAt: new Date().toISOString()
      };
      report.steps.push(record);
      const check = (name, ok, detail = '') => {
        const pass = Boolean(ok);
        record.checks.push({name, ok: pass, ...(detail ? {detail: String(detail).slice(0, 500)} : {})});
        if (!pass) {
          const message = `${id}: ${name}${detail ? ' — ' + String(detail).slice(0, 500) : ''}`;
          record.errors.push(message);
          report.errors.push(message);
        }
        return pass;
      };
      const startedAt = Date.now();
      try {
        await body(check, record);
      } catch (error) {
        record.errors.push(`${id}: ${error?.message || String(error)}`);
        report.errors.push(`${id}: ${error?.message || String(error)}`);
      }
      await sleep(250);
      const freshErrors = [...new Set([...await pageConsoleErrors(session), ...consoleErrorsFrom(session.events)])]
        .filter(error => !seenConsoleErrors.has(error));
      for (const error of freshErrors) seenConsoleErrors.add(error);
      record.consoleErrors = freshErrors;
      record.failedRequests = failedRequestsFrom(session.events)
        .filter(failure => {
          const key = failure.url + '|' + failure.error;
          if (failure.cancelled || seenFailedRequests.has(key)) return false;
          seenFailedRequests.add(key);
          return true;
        });
      for (const error of record.consoleErrors) {
        const message = `${id}: browser console error — ${error}`;
        record.errors.push(message);
        report.errors.push(message);
      }
      for (const failure of record.failedRequests) {
        const message = `${id}: failed request ${failure.url || '(unknown)'} (${failure.error || 'error'})`;
        record.errors.push(message);
        report.errors.push(message);
      }
      report.consoleErrors.push(...record.consoleErrors);
      report.failedRequests.push(...record.failedRequests);
      record.status = record.errors.length ? 'failed' : 'passed';
      record.ms = Date.now() - startedAt;
      record.screenshot = await screenshot(String(report.steps.length).padStart(2, '0') + '-' + id + (record.status === 'failed' ? '-FAILED' : ''));
      console.log(`  ${record.status === 'passed' ? '✓' : '✗'} ${id} (${record.ms} ms)${record.errors.length ? ': ' + record.errors[0] : ''}`);
    }

    await runStep('start', 'Start: fresh profile, visible goal and language choices', async (check, record) => {
      await hydratePlayground(session, base);
      const initial = await evaluate(session, `(()=>{
        const flow=document.querySelector('#start-flow-host');
        const host=flow;
        const legacy=document.querySelector('.learning-shortcuts');
        const rect=flow?.getBoundingClientRect();
        return {
          hydrated: document.documentElement.dataset.cfHydrated,
          editor: Boolean(document.querySelector('#editor textarea.code-input')),
          saveStatus: Boolean(document.querySelector('#save-status')),
          flow: Boolean(flow),
          hostDisplay: host ? getComputedStyle(host).display : '',
          legacyDisplay: legacy ? getComputedStyle(legacy).display : '',
          legacyHasFlow: Boolean(legacy?.querySelector('[data-start-flow]')),
          visible: Boolean(flow && flow.dataset.startFlow === '1' && rect && rect.width > 0 && rect.height > 0 && getComputedStyle(flow).display !== 'none'),
          width: rect ? Math.round(rect.width) : 0,
          height: rect ? Math.round(rect.height) : 0,
          buttons: [...(flow?.querySelectorAll('button') || [])].map(button => button.textContent.trim()),
          links: [...(flow?.querySelectorAll('a') || [])].map(link => link.textContent.trim())
        };
      })()`);
      check('built Playground hydrates the static shell', initial.hydrated === '1' && initial.editor && initial.saveStatus, `hydrated=${initial.hydrated}`);
      record.evidence = [await screenshot('01-start-choices')];
      check('first-use start choices are visible after hydration', initial.visible && initial.legacyDisplay === 'none' && !initial.legacyHasFlow, `display=${initial.hostDisplay} legacy=${initial.legacyDisplay} size=${initial.width}x${initial.height}`);
      check('first use offers three goals before a language', ['Learn from zero', 'Practice a problem', 'Build in the Playground'].every(label => initial.buttons.includes(label)), initial.buttons.join(' | '));
      check('first use does not show language links before a goal', initial.links.length === 0, initial.links.join(' | '));

      await evaluate(session, `(()=>{const b=[...document.querySelectorAll('[data-start-flow] button')].find(x=>x.textContent.trim()==='Learn from zero'); b?.click(); return Boolean(b);})()`);
      const languages = await evaluate(session, `(()=>{
        const flow=document.querySelector('[data-start-flow]');
        return [...(flow?.querySelectorAll('a') || [])].map(a=>({text:a.textContent.trim(),href:a.getAttribute('href')||''}));
      })()`);
      check('choosing Learn shows language choices', languages.length > 0 && languages.some(item => item.text === 'JavaScript' && item.href.includes('learn.html')), languages.map(item => item.text).join(' | '));
      if (!languages.some(item => item.text === 'JavaScript')) throw new Error('The JavaScript start link is missing.');
      await evaluate(session, `(()=>{const a=[...document.querySelectorAll('[data-start-flow] a')].find(x=>x.textContent.trim()==='JavaScript'); a?.click(); return Boolean(a);})()`);
      await session.waitFor('location.pathname.endsWith("learn.html") && !!document.querySelector("#lesson-main h1")', {attempts: 160});
      await sleep(700);
      const saved = await evaluate(session, `(()=>{
        const ledger=JSON.parse(localStorage.getItem('codefield.learner.v1')||'null');
        const start=Object.values(ledger?.activity||{}).find(item=>item?.kind==='start.choice');
        const stored=JSON.parse(sessionStorage.getItem('codefield.session.context.v1')||'null');
        const context=stored?.context || stored || {};
        return {
          url: location.pathname + location.search,
          goal: start?.meta?.goal || start?.targetId || '',
          language: start?.language || start?.meta?.language || '',
          contextLanguage: context?.language || ''
        };
      })()`);
      check('start choice saves goal and language in the ledger', saved.goal === 'learn' && saved.language === 'javascript', JSON.stringify(saved));
      check('start choice remembers language in tab context', saved.contextLanguage === 'javascript', `contextLanguage=${saved.contextLanguage}`);
      check('start link opens Learn with JavaScript context', saved.url.includes('learn.html') && saved.url.includes('language=javascript') && saved.url.includes('lesson='), saved.url);
    });

    await runStep('learn', 'Learn: checkpoint pass, ledger completion, next action', async check => {
      await session.waitFor('!!document.querySelector("#lesson-main h1")', {attempts: 160});
      await session.waitFor('!!document.querySelector("#checkpoint-editor textarea.code-input")', {attempts: 180});
      await sleep(1000);
      const before = await evaluate(session, `(()=>{
        const title=document.querySelector('#lesson-main h1')?.textContent || '';
        const buttons=[...document.querySelectorAll('.checkpoint-actions button')].map(button=>button.textContent.trim());
        const run=[...document.querySelectorAll('.checkpoint-actions button')].find(button=>/Run & check/i.test(button.textContent));
        return {title, buttons, runEnabled: Boolean(run && !run.disabled)};
      })()`);
      check('Learn lesson loads with an enabled checkpoint', /Welcome/i.test(before.title) && before.runEnabled, `${before.title}; ${before.buttons.join(' | ')}`);
      const prepared = await evaluate(session, `(()=>{
        const show=[...document.querySelectorAll('.checkpoint-actions button')].find(button=>/Show solution/i.test(button.textContent));
        show?.click();
        const use=[...document.querySelectorAll('button')].find(button=>/Use as my draft/i.test(button.textContent));
        use?.click();
        const input=document.querySelector('#checkpoint-editor textarea.code-input');
        return {show:Boolean(show), use:Boolean(use), code:input?.value || ''};
      })()`);
      check('solution can be used as the checkpoint draft', prepared.show && prepared.use && prepared.code.includes('Ready to learn'), prepared.code.slice(0, 120));
      await sleep(300);
      await evaluate(session, `(()=>{const run=[...document.querySelectorAll('.checkpoint-actions button')].find(button=>/Run & check/i.test(button.textContent)); run?.click(); return Boolean(run);})()`);
      const passed = await poll(session, `!!document.querySelector('.checkpoint-result.pass')`, {attempts: 200, interval: 150});
      const result = await evaluate(session, `(()=>{
        const ledger=JSON.parse(localStorage.getItem('codefield.learner.v1')||'null');
        const completed=Object.values(ledger?.activity||{}).filter(item=>item?.kind==='lesson.complete').map(item=>item.targetId);
        const next=document.querySelector('.lesson-foot .pill-button.next');
        const nextRect=next?.getBoundingClientRect();
        return {
          result: document.querySelector('.checkpoint-result')?.textContent || '',
          completed,
          nextText: next?.textContent.trim() || '',
          nextVisible: Boolean(next && nextRect && nextRect.width > 0 && nextRect.height > 0)
        };
      })()`);
      check('Run & check passes the first lesson checkpoint', passed && /expected and actual output match/i.test(result.result), result.result.slice(0, 180));
      check('lesson completion is saved once in the shared ledger', result.completed.length === 1 && result.completed[0] === 'welcome', result.completed.join(', '));
      const nextClicked = result.nextVisible && await evaluate(session, `(()=>{const b=document.querySelector('.lesson-foot .pill-button.next'); b?.click(); return Boolean(b);})()`);
      const nextOpened = nextClicked ? await poll(session, `(()=>{const title=document.querySelector('#lesson-main h1')?.textContent.trim()||''; return Boolean(title && !/Welcome to the workspace/i.test(title));})()`, {attempts: 120, interval: 150}) : false;
      const nextTitle = await evaluate(session, `document.querySelector('#lesson-main h1')?.textContent.trim() || ''`);
      check('Learn footer next action opens the next lesson', Boolean(nextOpened) && nextTitle.length > 0 && !/Loading/i.test(nextTitle), nextTitle);
    });

    await runStep('practice', 'Practice: open problem, pass examples, open next unsolved', async check => {
      await session.goto(base + '/app/problems-v2.html?language=javascript&p=two-sum&mode=problem');
      await session.waitFor('!!document.querySelector("#practice-editor textarea.code-input")', {attempts: 240});
      await sleep(900);
      const opened = await evaluate(session, `(()=>({
        title: document.querySelector('#problem-title')?.textContent || '',
        url: location.pathname + location.search,
        language: document.querySelector('#practice-language')?.value || '',
        status: document.querySelector('#test-status')?.textContent || ''
      }))()`);
      check('Practice opens the seeded problem', /Two Sum/i.test(opened.title) && opened.language === 'javascript', `${opened.title}; language=${opened.language}`);
      await evaluate(session, `(()=>{const t=document.querySelector('#trace-toggle'); if(t&&t.checked){t.checked=false;t.dispatchEvent(new Event('change',{bubbles:true}));} return true;})()`);
      await setTextarea(session, '#practice-editor textarea.code-input', GOOD_JS);
      await evaluate(session, 'document.querySelector("#test-run").click(); true');
      const finished = await poll(session, `!document.querySelector('#test-run').disabled && !/Run published examples/i.test(document.querySelector('#test-status').textContent)`, {attempts: 220, interval: 150});
      await sleep(400);
      const run = await evaluate(session, `(()=>({
        status: document.querySelector('#test-status')?.textContent || '',
        results: document.querySelector('#results')?.textContent || '',
        next: Boolean(document.querySelector('.results-next-card [data-next-problem]')),
        nextText: document.querySelector('.results-next-card [data-next-problem]')?.textContent || ''
      }))()`);
      const score = exampleScore(run.status) || exampleScore(run.results);
      check('Practice run finishes and reveals a result', finished, run.status);
      check('all published examples pass for the JavaScript solution', Boolean(score && score.total > 0 && score.passed === score.total), `${run.status} | ${run.results.slice(0, 120)}`);
      check('passing shows the next unsolved problem action', run.next && run.nextText.length > 0, run.nextText);
      if (!run.next) return;
      await evaluate(session, 'document.querySelector(".results-next-card [data-next-problem]").click(); true');
      const changed = await poll(session, `(()=>{const title=document.querySelector('#problem-title')?.textContent.trim()||''; return Boolean(title && title !== ${JSON.stringify(opened.title)} && !/Loading|Two Sum/i.test(title) && document.querySelector('#practice-editor textarea.code-input'));})()`, {attempts: 200, interval: 150});
      await sleep(400);
      const nextProblem = await evaluate(session, `(()=>({title:document.querySelector('#problem-title')?.textContent.trim()||'', url:location.pathname+location.search, loading:/Loading/i.test(document.querySelector('#problem-title')?.textContent||'')}))()`);
      check('next unsolved action opens a new problem', changed && nextProblem.title.length > 0 && nextProblem.title !== opened.title && !/Loading|Two Sum/i.test(nextProblem.title) && nextProblem.url !== opened.url, `${nextProblem.title} | ${nextProblem.url}`);
    });

    await runStep('playground', 'Playground: Continue item, run plus trace, draft save and reload', async check => {
      await hydratePlayground(session, base);
      const continueState = await evaluate(session, `(()=>{
        const link=document.querySelector('#resume-practice');
        const host=document.querySelector('#start-flow-host');
        const legacy=document.querySelector('.learning-shortcuts');
        const rect=link?.getBoundingClientRect();
        const visibleChildren=[...(host?.children||[])].filter(child=>!child.hidden && getComputedStyle(child).display!=='none' && child.getBoundingClientRect().width>0).length;
        return {
          hidden: link?.hidden ?? true,
          text: link?.textContent.trim() || '',
          href: link?.getAttribute('href') || '',
          visibleChildren,
          hostDisplay: host ? getComputedStyle(host).display : '',
          legacyDisplay: legacy ? getComputedStyle(legacy).display : '',
          insideHost: Boolean(link && host && host.contains(link) && !legacy?.contains(link)),
          visible: Boolean(link && !link.hidden && host && getComputedStyle(host).display !== 'none' && rect && rect.width > 0 && rect.height > 0)
        };
      })()`);
      check('returning profile shows one visible Continue item', continueState.visible && continueState.insideHost && continueState.hostDisplay !== 'none' && continueState.legacyDisplay === 'none' && continueState.visibleChildren === 1 && /^Continue/i.test(continueState.text) && Boolean(continueState.href), `${continueState.text} | href=${continueState.href} | visible=${continueState.visibleChildren} | host=${continueState.insideHost}`);
      await selectValue(session, '#language', 'javascript');
      await session.waitFor('!!document.querySelector("#editor textarea.code-input")', {attempts: 120});
      await sleep(500);
      const code = `const journeyMarker = ${JSON.stringify(marker)};\nconsole.log(journeyMarker);\n`;
      await setTextarea(session, '#editor textarea.code-input', code);
      const draft = await poll(session, `/Draft saved|Saved locally/.test(document.querySelector('#save-status').textContent)`, {attempts: 80, interval: 150});
      const stored = await evaluate(session, `Object.entries(localStorage).some(([key,value])=>value.includes(${JSON.stringify(marker)}))`);
      check('Playground saves the draft locally', draft && stored === true, await evaluate(session, 'document.querySelector("#save-status").textContent'));
      await evaluate(session, 'document.querySelector("#run").click(); true');
      const ran = await poll(session, `(()=>{const out=document.querySelector('#output')?.textContent||''; const status=document.querySelector('#output-status')?.textContent||''; return out.includes(${JSON.stringify(marker)}) && !/RUNNING|STARTING/i.test(status);})()`, {attempts: 240, interval: 150});
      const traced = await poll(session, `document.querySelector('#editor')?.exploreTrace?.trace?.steps?.length > 0`, {attempts: 120, interval: 150});
      const run = await evaluate(session, `(()=>{
        const trace=document.querySelector('#editor')?.exploreTrace;
        return {
          output: document.querySelector('#output')?.textContent || '',
          status: document.querySelector('#output-status')?.textContent || '',
          traceSteps: trace?.trace?.steps?.length || 0,
          traceLanguage: trace?.language || ''
        };
      })()`);
      check('Playground runs JavaScript and prints the marker', ran && run.output.includes(marker), `${run.status} | ${run.output.slice(0, 160)}`);
      check('Playground records a browser trace for the run', traced && run.traceSteps > 0 && run.traceLanguage === 'javascript', `steps=${run.traceSteps} language=${run.traceLanguage}`);
      await setTextarea(session, '#editor textarea.code-input', code + 'const journeyStale = 1;\n');
      const staleNote = await poll(session, `!!document.querySelector('#execution-note .status-message[data-state="stale"]')`, {attempts: 80, interval: 150});
      const note = await evaluate(session, `(()=>{
        const box=document.querySelector('#execution-note .status-message');
        return {
          state: box?.dataset.state || '',
          action: box?.querySelector('.status-message-action')?.textContent || '',
          escape: box?.querySelector('.status-message-escape')?.getAttribute('href') || '',
          text: box?.textContent || ''
        };
      })()`);
      check('Playground note uses the shared status message', staleNote && note.state === 'stale' && note.action === 'Run again' && Boolean(note.escape), `${note.state} | ${note.action} | ${note.escape}`);

      await hydratePlayground(session, base);
      const restored = await evaluate(session, `(()=>({
        value: document.querySelector('#editor textarea.code-input')?.value || '',
        language: document.querySelector('#language')?.value || '',
        saveStatus: document.querySelector('#save-status')?.textContent || '',
        continueVisible: (()=>{const link=document.querySelector('#resume-practice'); const host=document.querySelector('#start-flow-host'); const legacy=document.querySelector('.learning-shortcuts'); const r=link?.getBoundingClientRect(); const visibleChildren=[...(host?.children||[])].filter(child=>!child.hidden && getComputedStyle(child).display!=='none' && child.getBoundingClientRect().width>0).length; return Boolean(link && !link.hidden && host && host.contains(link) && !legacy?.contains(link) && getComputedStyle(host).display !== 'none' && legacy && getComputedStyle(legacy).display === 'none' && visibleChildren === 1 && r && r.width>0 && r.height>0);})()
      }))()`);
      check('Playground reload restores the saved draft and language', restored.value.includes(marker) && restored.language === 'javascript', `language=${restored.language} save=${restored.saveStatus}`);
      check('Continue stays visible after reload', restored.continueVisible);
    });

    await runStep('files', 'Files: save file, export backup, restore with conflict choice', async check => {
      await session.goto(base + '/app/projects.html');
      await session.waitFor('!!document.querySelector("#file-tree") && !!document.querySelector("#file-editor textarea.code-input")', {attempts: 200});
      await sleep(900);
      const opened = await evaluate(session, `(()=>({
        tree: document.querySelector('#file-tree')?.textContent || '',
        editor: Boolean(document.querySelector('#file-editor textarea.code-input')),
        status: document.querySelector('#file-status')?.textContent || ''
      }))()`);
      check('Files opens the seeded library', opened.editor && opened.tree.trim().length > 0, `${opened.status} | ${opened.tree.slice(0, 80)}`);
      const backupMarker = 'Backup copy ' + marker;
      const backupText = '# Journey note\n\n' + backupMarker + '\n';
      await setTextarea(session, '#file-editor textarea.code-input', backupText);
      const saved = await poll(session, `/Saved locally/.test(document.querySelector('#save-state').textContent) && /Saved locally/.test(document.querySelector('#file-status').textContent)`, {attempts: 80, interval: 150});
      const stored = await evaluate(session, `localStorage.getItem('codefield.workspace.library.v2')?.includes(${JSON.stringify(backupMarker)}) === true`);
      check('Files saves the edited file to the shared library', saved && stored === true, await evaluate(session, 'document.querySelector("#file-status").textContent'));

      try {
        await session.send('Browser.setDownloadBehavior', {behavior: 'allow', downloadPath: tempDownloadDir, eventsEnabled: true});
      } catch {
        await session.page('Page.setDownloadBehavior', {behavior: 'allow', downloadPath: tempDownloadDir});
      }
      await evaluate(session, 'document.querySelector("#backup-export").click(); true');
      const exported = await poll(session, `/Backed up \\d+ entries/.test(document.querySelector('#file-status').textContent)`, {attempts: 50, interval: 150});
      const download = await waitForDownload(tempDownloadDir);
      let backupFile = '';
      let backupJson = null;
      if (download) {
        backupFile = download;
        try { backupJson = JSON.parse(await readFile(download, 'utf8')); } catch {}
      }
      check('Backup button reports a backup and downloads JSON', exported && Boolean(backupFile) && backupJson?.format === 'codefield-backup', download ? download.split(String.fromCharCode(92)).pop().split('/').pop() : 'no download file');
      check('backup contains the saved file library', Boolean(backupJson?.entries?.['codefield.workspace.library.v2']?.includes(backupMarker)));
      if (!backupFile) throw new Error('No backup file was downloaded; restore cannot be tested.');

      const localMarker = 'Local edit after backup ' + marker;
      const localText = '# Journey note\n\n' + localMarker + '\n';
      await setTextarea(session, '#file-editor textarea.code-input', localText);
      const localSaved = await poll(session, `/Saved locally/.test(document.querySelector('#file-status').textContent) && document.querySelector('#file-editor textarea.code-input').value.includes(${JSON.stringify(localMarker)})`, {attempts: 80, interval: 150});
      check('a local edit is saved after the backup', localSaved === true);

      await session.page('DOM.enable');
      const doc = await session.page('DOM.getDocument', {depth: 1});
      const input = await session.page('DOM.querySelector', {nodeId: doc.root.nodeId, selector: '#backup-input'});
      await session.page('DOM.setFileInputFiles', {files: [backupFile], nodeId: input.nodeId});
      const dialogOpen = await poll(session, `!!document.querySelector('#file-dialog[open]') && /Preview restore/.test(document.querySelector('#file-dialog')?.textContent || '')`, {attempts: 100, interval: 150});
      const dialog = await evaluate(session, `(()=>{
        const d=document.querySelector('#file-dialog');
        const conflicts=[...d.querySelectorAll('select[name^="conflict-"]')];
        return {
          open: Boolean(d?.open),
          title: d?.querySelector('h2')?.textContent || '',
          summary: d?.querySelector('.files-dialog-description')?.textContent || '',
          conflicts: conflicts.length,
          conflictKeys: [...d.querySelectorAll('.files-dialog-fields label')].map(label=>label.textContent).filter(text=>/Conflict:/.test(text)),
          submit: d?.querySelector('button[type="submit"]')?.textContent || ''
        };
      })()`);
      check('Restore opens a preview dialog before writing', dialogOpen && dialog.open && dialog.title === 'Preview restore', `${dialog.title} | ${dialog.summary}`);
      check('Restore preview shows the conflicting library entry', dialog.conflicts >= 1 && dialog.conflictKeys.some(text => /codefield\.workspace\.library\.v2/.test(text)), dialog.conflictKeys.join(' | '));
      await evaluate(session, `(()=>{for(const s of document.querySelectorAll('#file-dialog select[name^="conflict-"]')){s.value='both'; s.dispatchEvent(new Event('change',{bubbles:true}));} return true;})()`);
      await evaluate(session, `(()=>{const b=[...document.querySelectorAll('#file-dialog button')].find(x=>x.textContent.trim()==='Restore backup'); b?.click(); return Boolean(b);})()`);
      const reloaded = await poll(session, `location.pathname.endsWith('projects.html') && !!document.querySelector('#file-editor textarea.code-input') && /Restored/.test(document.querySelector('#file-status')?.textContent || '')`, {attempts: 200, interval: 150});
      const after = await evaluate(session, `(()=>{
        const copies=JSON.parse(localStorage.getItem('codefield.recovery.conflicts.v1')||'[]');
        return {
          value: document.querySelector('#file-editor textarea.code-input')?.value || '',
          status: document.querySelector('#file-status')?.textContent || '',
          dialogOpen: Boolean(document.querySelector('#file-dialog[open]')),
          conflictCopies: Array.isArray(copies) ? copies.length : 0,
          conflictHasLocalEdit: JSON.stringify(copies).includes(${JSON.stringify(localMarker)})
        };
      })()`);
      check('restore reloads the saved backup value', reloaded && after.value.includes(backupMarker) && !after.value.includes(localMarker), after.status);
      check('conflict choice keeps the local edit in conflict copies', after.conflictHasLocalEdit && after.conflictCopies >= 1, `copies=${after.conflictCopies}`);
      check('restore dialog closes after success', after.dialogOpen === false);
    });

    await runStep('legacy', 'Legacy: old practice key shows Resume in the dedicated host', async check => {
      await evaluate(session, `(()=>{try{localStorage.clear();sessionStorage.clear();}catch{} localStorage.setItem('codefield.practice.last.v1', JSON.stringify({slug:'two-sum',title:'Two Sum',stage:'code'})); return true;})()`);
      await hydratePlayground(session, base);
      const legacyState = await evaluate(session, `(()=>{
        const link=document.querySelector('#resume-practice');
        const host=document.querySelector('#start-flow-host');
        const bar=document.querySelector('.learning-shortcuts');
        const rect=link?.getBoundingClientRect();
        const visibleChildren=[...(host?.children||[])].filter(child=>!child.hidden && getComputedStyle(child).display!=='none' && child.getBoundingClientRect().width>0).length;
        return {
          text: link?.textContent.trim() || '',
          href: link?.getAttribute('href') || '',
          hostDisplay: host ? getComputedStyle(host).display : '',
          barDisplay: bar ? getComputedStyle(bar).display : '',
          insideHost: Boolean(link && host && host.contains(link) && !bar?.contains(link)),
          visibleChildren,
          visible: Boolean(link && !link.hidden && rect && rect.width > 0 && rect.height > 0)
        };
      })()`);
      check('legacy practice fallback shows one Resume link in the dedicated host', legacyState.text.startsWith('Resume ') && legacyState.href.includes('p=two-sum') && legacyState.insideHost && legacyState.hostDisplay !== 'none' && legacyState.barDisplay === 'none' && legacyState.visibleChildren === 1 && legacyState.visible, `${legacyState.text} | href=${legacyState.href} | children=${legacyState.visibleChildren} | inside=${legacyState.insideHost}`);
    });
  } catch (error) {
    report.errors.push('browser gate: ' + (error?.message || String(error)));
    console.error('Browser gate error:', error?.message || error);
  } finally {
    if (session) await session.close();
    try { await rm(tempDownloadDir, {recursive: true, force: true}); } catch {}
  }

  return finish();
}

async function main() {
  const output = await runBrowserJourneyGate();
  console.log(`Browser journey gate: ${output.status} | steps ${output.summary.passed}/${output.summary.total} | console errors ${output.consoleErrors.length} | failed requests ${output.failedRequests.length}`);
  if (output.errors.length) {
    for (const error of output.errors) console.error('FAIL ' + error);
  }
  console.log('Evidence: ' + output.directory + '/report.json');
  if (output.status !== 'passed') process.exitCode = 1;
}

const direct = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (direct) await main();
