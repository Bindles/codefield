// FLOW01 · Reproduce the first session from a clean browser.
//
// Each viewport gets its own fresh browser profile. The script records every
// click-equivalent action and the blockers found on this path:
//   Learn -> failing checkpoint run -> help with a failed provider request ->
//   retry and pass -> Practice -> reload restore -> Playground Continue.
//
// The public provider endpoints are blocked for one help question so the
// automatic offline fallback can be observed. This is an automated proxy, not
// a human usability study (UX01 owns the five-user study).
//
// Run: node tools/first-session-audit.mjs [http://127.0.0.1:8766] [--json]
// Evidence: .cache/qa/first-session.json

import {mkdir, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {openBrowser, sleep, findBrowser} from './lib/browser-session.mjs';
import {FREE_ONLINE_ROUTES} from '../app/free-ai.js';

export const DEFAULT_BASE = process.env.CODEFIELD_URL || 'http://127.0.0.1:8765';

export const VIEWPORTS = Object.freeze([
  Object.freeze({name: 'phone', width: 390, height: 844}),
  Object.freeze({name: 'desktop', width: 1440, height: 900})
]);

export const LESSON_CODE = Object.freeze({
  broken: "console.log('Ready to learn'",
  fixed: ['console.log(\'Ready to learn\');', 'console.log(\'Lesson 1\');'].join('\n')
});

export const PRACTICE_SOLUTION = [
  'var twoSum = function(nums, target) {',
  '  const seen = new Map();',
  '  for (let i = 0; i < nums.length; i++) {',
  '    const need = target - nums[i];',
  '    if (seen.has(need)) return [seen.get(need), i];',
  '    seen.set(nums[i], i);',
  '  }',
  '};'
].join('\n');

export const FLOW_STEPS = Object.freeze([
  'open-learn',
  'show-code',
  'fail-run',
  'ask-help',
  'retry-pass',
  'open-practice',
  'practice-run',
  'resume-reload',
  'resume-continue'
]);

/** Unique hostnames of the public free-AI routes. */
export function providerHosts(routes = FREE_ONLINE_ROUTES) {
  const hosts = new Set();
  for (const route of Array.isArray(routes) ? routes : []) {
    try {
      const host = new URL(route.baseUrl).hostname;
      if (host) hosts.add(host);
    } catch {}
  }
  return [...hosts];
}

/** Blocked URL patterns for provider completion endpoints, not /models. */
export function providerCompletionPatterns(routes = FREE_ONLINE_ROUTES) {
  const patterns = new Set();
  for (const route of Array.isArray(routes) ? routes : []) {
    try {
      const url = new URL(route.baseUrl);
      const basePath = url.pathname.replace(/\/+$/, '');
      if (url.hostname === 'aihorde.net') patterns.add(`*${url.hostname}${basePath}/generate/text/*`);
      else patterns.add(`*${url.hostname}${basePath}/chat/completions*`);
    } catch {}
  }
  return [...patterns];
}

/** True for a chat-completion or text-generation request, not a model list. */
export function isProviderCompletionUrl(url) {
  return /\/(?:chat\/completions|generate\/text\/)/.test(String(url || ''));
}

/**
 * Pair Network.loadingFailed events with their request URLs. `expected` is true
 * when the failed request belongs to a public provider host. `eventIndex` is
 * the loadingFailed position in the event log.
 */
export function failedRequests(events = [], hosts = []) {
  const hostSet = new Set(Array.isArray(hosts) ? hosts : []);
  const requestUrls = new Map();
  const rows = [];
  const list = Array.isArray(events) ? events : [];
  for (let index = 0; index < list.length; index++) {
    const event = list[index];
    if (event?.method === 'Network.requestWillBeSent') {
      const id = event.params?.requestId;
      if (id) requestUrls.set(id, event.params?.request?.url || '');
      continue;
    }
    if (event?.method !== 'Network.loadingFailed') continue;
    const id = event.params?.requestId || '';
    const url = requestUrls.get(id) || event.params?.url || '';
    let host = '';
    try { host = new URL(url).hostname; } catch {}
    rows.push({
      requestId: id,
      eventIndex: index,
      url,
      host,
      error: event.params?.errorText || '',
      blocked: event.params?.blockedReason || '',
      type: event.params?.type || '',
      expected: hostSet.has(host)
    });
  }
  return rows;
}

/** True when an offline help answer names the syntax problem or its fix. */
export function helpAnswerAddressesError(answer) {
  const text = String(answer || '');
  if (!text.trim()) return false;
  return /syntax\s*error|parenthes|missing.{0,12}\)|add.{0,20}\)|close.{0,80}\)|unclosed.{0,20}\(|unexpected end/i.test(text);
}

function cleanText(value, limit = 220) {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, limit);
}

async function auditViewport({viewport, base}) {
  const hosts = providerHosts();
  const blocks = providerCompletionPatterns();
  const session = await openBrowser({
    url: base + '/app/learn.html',
    width: viewport.width,
    height: viewport.height
  });

  const run = {
    viewport: viewport.name,
    width: viewport.width,
    height: viewport.height,
    browser: findBrowser(),
    ok: false,
    startedAt: new Date().toISOString(),
    steps: [],
    clicks: {total: 0, byStep: {}},
    clickPath: [],
    findings: [],
    observations: [],
    progress: {},
    resume: {},
    consoleErrors: [],
    failedRequests: [],
    providerFailures: []
  };
  let currentStep = null;

  const ev = async expression => {
    const result = await session.evaluate(expression);
    if (result && typeof result === 'object' && result.__error) {
      throw new Error(result.__error);
    }
    return result;
  };

  async function waitUntil(expression, {timeout = 15000, label = 'condition', interval = 100} = {}) {
    const started = performance.now();
    while (performance.now() - started < timeout) {
      let ready = false;
      try { ready = await session.evaluate(expression) === true; } catch {}
      if (ready) return Math.round(performance.now() - started);
      await sleep(interval);
    }
    throw new Error(`Timed out after ${timeout} ms waiting for ${label}`);
  }

  async function click(expression, label) {
    const result = await ev(`(() => {
      const element = ${expression};
      if (!element) return {ok: false, reason: 'not found'};
      const rect = element.getBoundingClientRect();
      if (!(rect.width > 0 && rect.height > 0)) {
        return {ok: false, reason: 'not visible', rect: [rect.width, rect.height]};
      }
      if (element.disabled) return {ok: false, reason: 'disabled'};
      const labelText = String(element.innerText || element.getAttribute('aria-label') || '').trim().slice(0, 80);
      const href = element.getAttribute('href') || '';
      element.scrollIntoView({block: 'center', inline: 'nearest'});
      element.click();
      return {ok: true, text: labelText, href};
    })()`);
    if (!result?.ok) {
      throw new Error(`Could not click ${label}: ${JSON.stringify(result)}`);
    }
    run.clicks.total += 1;
    run.clickPath.push({step: currentStep?.id || '', label, text: result.text});
    return result;
  }

  async function runStep(id, label, action) {
    if (!FLOW_STEPS.includes(id)) throw new Error('Unknown audit step ' + id);
    const started = performance.now();
    const clicksBefore = run.clicks.total;
    const record = {id, label, ok: false, ms: 0, clicks: 0, detail: ''};
    currentStep = record;
    try {
      const detail = await action();
      record.ok = true;
      record.detail = typeof detail === 'string' ? detail : JSON.stringify(detail || '');
      record.ms = Math.round(performance.now() - started);
      record.clicks = run.clicks.total - clicksBefore;
      run.steps.push(record);
      console.log(`  ✓ ${label} · ${record.clicks} clicks · ${record.ms} ms${record.detail ? ' · ' + record.detail : ''}`);
      return record;
    } catch (error) {
      record.ms = Math.round(performance.now() - started);
      record.clicks = run.clicks.total - clicksBefore;
      record.error = error?.message || String(error);
      run.steps.push(record);
      console.log(`  ✗ ${label} · ${record.error}`);
      throw error;
    } finally {
      currentStep = null;
    }
  }

  async function typeCode(selector, text) {
    const quoted = JSON.stringify(selector);
    const values = [];
    for (let attempt = 0; attempt < 3; attempt++) {
      const focused = await ev(`(() => {
        const input = document.querySelector(${quoted});
        if (!input) return false;
        input.focus();
        input.select();
        return true;
      })()`);
      if (!focused) throw new Error('Editor not found for ' + selector);
      await sleep(60);
      await session.page('Input.insertText', {text});
      for (let poll = 0; poll < 12; poll++) {
        const value = String(await ev(`document.querySelector(${quoted})?.value ?? ''`) ?? '');
        if (value.trimEnd() === text.trimEnd()) {
          await sleep(150);
          return value;
        }
        values.push(value.length);
        await sleep(50);
      }
    }
    throw new Error(`Editor did not accept typed code (${selector}): wanted ${text.length} chars, got ${values.at(-1) ?? 0}`);
  }

  function addFinding({id, severity, step, title, detail}) {
    run.findings.push({id, severity, step, title, detail});
  }

  try {
    await waitUntil(`Boolean(document.querySelector('.lesson-main h1')) && Boolean(document.querySelector('.checkpoint-actions .run'))`, {
      timeout: 25000,
      label: 'the Learn lesson and checkpoint'
    });

    await runStep('open-learn', 'Open Learn in a fresh profile', async () => {
      const info = await ev(`({
        url: location.href,
        lesson: (document.querySelector('.lesson-main h1')?.innerText || '').trim(),
        title: (document.querySelector('.checkpoint h2')?.innerText || '').trim(),
        storage: Object.keys(localStorage),
        editorVisible: (() => {
          const input = document.querySelector('.checkpoint-editor textarea');
          if (!input) return false;
          const rect = input.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0;
        })()
      })`);
      if (!info.url.includes('lesson=welcome')) {
        throw new Error('Fresh Learn did not open the welcome lesson: ' + info.url);
      }
      run.progress.freshProfileKeys = info.storage;
      return `lesson=${info.lesson || 'welcome'}; editorVisible=${info.editorVisible}`;
    });

    await runStep('show-code', 'Show the checkpoint editor', async () => {
      if (viewport.width <= 480) {
        await click(`document.querySelector('[data-learn-tab="code"]')`, 'Code tab');
        await waitUntil(`document.body.dataset.learnTab === 'code'`, {label: 'the Code tab view'});
      }
      await waitUntil(`(() => {
        const input = document.querySelector('.checkpoint-editor textarea');
        if (!input) return false;
        const rect = input.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
      })()`, {timeout: 20000, label: 'the visible checkpoint editor'});
      const tab = await ev(`document.body.dataset.learnTab || ''`);
      return `tab=${tab || 'lesson'}; editorMounted=true`;
    });

    await runStep('fail-run', 'Type a syntax error and run & check', async () => {
      await typeCode('.checkpoint-editor textarea', LESSON_CODE.broken);
      await click(`document.querySelector('.checkpoint-actions .run')`, 'Run & check');
      await waitUntil(`(() => {
        const result = document.querySelector('.checkpoint-result.fail');
        return Boolean(result && (result.innerText || '').trim());
      })()`, {timeout: 25000, label: 'the failed checkpoint result'});
      const result = await ev(`({
        class: document.querySelector('.checkpoint-result')?.className || '',
        text: document.querySelector('.checkpoint-result')?.innerText || '',
        code: document.querySelector('.checkpoint-editor textarea')?.value || ''
      })`);
      if (!/syntaxerror|error/i.test(result.text)) {
        throw new Error('The failed run did not show a syntax diagnostic: ' + cleanText(result.text));
      }
      if (result.code.trim() !== LESSON_CODE.broken) {
        throw new Error('The checkpoint editor lost the failing draft.');
      }
      return cleanText(result.text, 120);
    });

    await runStep('ask-help', 'Ask for help while the provider completion fails', async () => {
      await session.page('Network.setBlockedURLs', {urls: blocks});

      await click(`[...document.querySelectorAll('button.inline-help-launch')].find(button => button.getBoundingClientRect().width > 0)`, 'Ask about code');
      await waitUntil(`document.querySelector('.inline-help')?.matches(':popover-open') === true`, {
        timeout: 10000,
        label: 'the inline help popover'
      });
      await waitUntil(`(() => {
        const panel = document.querySelector('.inline-help');
        const send = panel?.querySelector('.inline-send');
        return Boolean(panel && panel.matches(':popover-open') && send && !send.hidden);
      })()`, {timeout: 10000, label: 'the Ask with code button'});
      await ev(`(() => {
        const input = document.querySelector('.inline-help input');
        input.value = 'What is wrong with this line?';
        return true;
      })()`);
      const sendMark = session.events.length;
      await click(`document.querySelector('.inline-help .inline-send')`, 'Ask with code');

      await waitUntil(`(() => {
        const panel = document.querySelector('.inline-help');
        if (!panel) return false;
        const status = panel.querySelector('[role=status]')?.innerText || '';
        const answer = panel.querySelector('article');
        return status.includes('Offline coach') && Boolean(answer && !answer.hidden && (answer.innerText || '').trim());
      })()`, {timeout: 25000, label: 'the offline help answer'});

      const help = await ev(`({
        status: document.querySelector('.inline-help [role=status]')?.innerText || '',
        answer: document.querySelector('.inline-help article')?.innerText || '',
        answerHidden: document.querySelector('.inline-help article')?.hidden === true
      })`);
      const failures = failedRequests(session.events, hosts).filter(row => row.expected && isProviderCompletionUrl(row.url) && row.eventIndex >= sendMark);
      if (!failures.length) {
        throw new Error('No failed provider completion request was observed after Ask with code.');
      }
      if (help.answerHidden || !help.answer.trim()) {
        throw new Error('The offline help answer was hidden or empty.');
      }
      if (!/offline coach/i.test(help.status)) {
        throw new Error('The help fallback did not name the offline coach: ' + help.status);
      }
      const address = helpAnswerAddressesError(help.answer);
      if (!address) {
        addFinding({
          id: 'help-answer-off-topic',
          severity: 'blocker',
          step: 'ask-help',
          title: 'Offline help does not explain the first error',
          detail: `Blocked provider completion request(s) (${failures.length}x ${cleanText(failures[0].url, 80)}); the answer was labelled "${cleanText(help.status, 70)}" but did not name the SyntaxError, line 1, or the missing ")" and answered with unrelated text: "${cleanText(help.answer, 180)}".`
        });
      }
      run.progress.helpAnswer = cleanText(help.answer, 320);
      return `status="${cleanText(help.status, 60)}"; failedCompletionRequests=${failures.length} (${cleanText(failures[0].url, 70)}); addressesError=${address}`;
    });

    await runStep('retry-pass', 'Close help, fix the code and pass', async () => {
      await click(`document.querySelector('.inline-help header button')`, 'Close code help');
      await waitUntil(`document.querySelector('.inline-help')?.matches(':popover-open') !== true`, {
        timeout: 5000,
        label: 'the closed help popover'
      });
      await session.page('Network.setBlockedURLs', {urls: []});

      await typeCode('.checkpoint-editor textarea', LESSON_CODE.fixed);
      await click(`document.querySelector('.checkpoint-actions .run')`, 'Run & check');
      await waitUntil(`Boolean(document.querySelector('.checkpoint-result.pass')) && String(document.querySelector('.run-hint')?.innerText || '').includes('marked complete')`, {
        timeout: 25000,
        label: 'the passing checkpoint result'
      });
      const passed = await ev(`({
        result: document.querySelector('.checkpoint-result')?.innerText || '',
        status: document.querySelector('.run-hint')?.innerText || '',
        completed: (() => {
          try {
            const ledger = JSON.parse(localStorage.getItem('codefield.learner.v1') || '{}');
            const lesson = ledger.progress?.lessons?.welcome;
            return Boolean(lesson && lesson.completedAt);
          } catch { return false; }
        })()
      })`);
      if (!passed.completed) throw new Error('The shared learner ledger did not record the welcome lesson as complete.');
      run.progress.learnCompleted = passed.completed;
      return `result="${cleanText(passed.result, 80)}"; status="${cleanText(passed.status, 60)}"`;
    });

    await runStep('open-practice', 'Open Practice from Learn', async () => {
      let menu = null;
      const primaryPractice = await ev(`(() => {
        const link = [...document.querySelectorAll('.unified-links a[data-nav-primary]')]
          .find(anchor => (anchor.getAttribute('href') || '').includes('problems-v2.html') && anchor.getBoundingClientRect().width > 0);
        if (!link) return {found: false};
        const rect = link.getBoundingClientRect();
        return {found: true, text: link.innerText.trim(), href: link.getAttribute('href') || '', top: Math.round(rect.top), belowFold: rect.top >= innerHeight || rect.bottom > innerHeight};
      })()`);
      if (!primaryPractice.found && viewport.width <= 480) {
        await click(`document.querySelector('details.unified-more summary')`, 'More');
        await waitUntil(`document.querySelector('details.unified-more')?.open === true`, {label: 'the More menu'});
        menu = await ev(`(() => {
          const details = document.querySelector('details.unified-more');
          const anchors = [...details.querySelectorAll('a')];
          const target = anchors.find(anchor => (anchor.getAttribute('href') || '').includes('problems-v2.html') && anchor.getBoundingClientRect().width > 0);
          if (!target) return {found: false};
          const rect = target.getBoundingClientRect();
          const visible = anchors.filter(anchor => anchor.getBoundingClientRect().width > 0);
          return {
            found: true,
            index: anchors.indexOf(target) + 1,
            count: visible.length,
            text: target.innerText.trim(),
            href: target.getAttribute('href') || '',
            top: Math.round(rect.top),
            bottom: Math.round(rect.bottom),
            viewportHeight: innerHeight,
            belowFold: rect.top >= innerHeight || rect.bottom > innerHeight
          };
        })()`);
        if (!menu.found) throw new Error('The More menu has no visible Practice link.');
        if (menu.index > 10 || menu.belowFold) {
          addFinding({
            id: 'practice-buried-in-more',
            severity: 'friction',
            step: 'open-practice',
            title: 'Phone navigation buries Practice in the More menu',
            detail: `At ${viewport.width}px Practice is link ${menu.index} of ${menu.count} in More; its top is ${menu.top}px in a ${menu.viewportHeight}px viewport (${menu.belowFold ? 'below the fold' : 'on screen'}). It takes two taps from Learn instead of one.`
          });
        }
      }
      const target = primaryPractice.found
        ? `[...document.querySelectorAll('.unified-links a[data-nav-primary]')].find(anchor => (anchor.getAttribute('href') || '').includes('problems-v2.html') && anchor.getBoundingClientRect().width > 0)`
        : viewport.width <= 480
          ? `[...document.querySelectorAll('details.unified-more a')].find(anchor => (anchor.getAttribute('href') || '').includes('problems-v2.html') && anchor.getBoundingClientRect().width > 0)`
          : `[...document.querySelectorAll('a')].find(anchor => (anchor.getAttribute('href') || '').includes('problems-v2.html?mode=problem') && anchor.getBoundingClientRect().width > 0)`;
      const nav = await click(target, 'Practice');
      await waitUntil(`location.pathname.includes('problems-v2.html')`, {timeout: 15000, label: 'the Practice page'});
      await waitUntil(`Boolean(document.querySelector('#practice-editor textarea')) && Boolean(document.querySelector('#test-run'))`, {
        timeout: 25000,
        label: 'the Practice editor'
      });
      const info = await ev(`({
        url: location.pathname + location.search,
        title: (document.querySelector('#problem-title, .problem-title')?.innerText || '').trim()
      })`);
      if (!info.url.includes('p=two-sum')) throw new Error('Practice did not open Two Sum: ' + info.url);
      return `href=${nav.href}; title="${cleanText(info.title, 40)}"${menu ? `; moreIndex=${menu.index}/${menu.count}; belowFold=${menu.belowFold}` : primaryPractice.found ? '; primaryPractice=true' : ''}`;
    });

    await runStep('practice-run', 'Solve Two Sum and run examples', async () => {
      await typeCode('#practice-editor textarea', PRACTICE_SOLUTION);
      await click(`document.querySelector('#test-run')`, 'Run examples');
      await waitUntil(`(() => {
        const status = document.querySelector('#test-status')?.innerText || '';
        return status.includes('5/5') || status.includes('All examples passed');
      })()`, {timeout: 25000, label: 'the passing Practice result'});
      const result = await ev(`({
        status: document.querySelector('#test-status')?.innerText || '',
        code: document.querySelector('#practice-editor textarea')?.value || ''
      })`);
      if (result.code.trimEnd() !== PRACTICE_SOLUTION.trimEnd()) {
        throw new Error('The Practice editor did not keep the submitted solution.');
      }
      run.progress.practicePassed = true;
      return `status="${cleanText(result.status, 90)}"`;
    });

    await runStep('resume-reload', 'Reload Practice and restore the draft', async () => {
      await session.page('Page.reload', {ignoreCache: false});
      await sleep(250);
      await waitUntil(`document.readyState === 'complete'`, {timeout: 15000, label: 'the reloaded Practice page'});
      await waitUntil(`Boolean(document.querySelector('#practice-editor textarea'))`, {
        timeout: 25000,
        label: 'the reloaded Practice editor'
      });
      const restored = await ev(`({
        url: location.pathname + location.search,
        code: document.querySelector('#practice-editor textarea')?.value || '',
        status: document.querySelector('#test-status')?.innerText || ''
      })`);
      const draftRestored = restored.code.trimEnd() === PRACTICE_SOLUTION.trimEnd();
      const lastRunRestored = /last run/i.test(restored.status) && /passed/i.test(restored.status);
      if (!restored.url.includes('p=two-sum')) throw new Error('Reload lost the Practice problem: ' + restored.url);
      if (!draftRestored) throw new Error('Reload lost the Practice draft.');
      if (!lastRunRestored) throw new Error('Reload lost the Practice last-run result: ' + cleanText(restored.status));
      run.progress.practiceDraftRestored = draftRestored;
      run.progress.practiceLastRunRestored = lastRunRestored;
      return `draftRestored=${draftRestored}; lastRunRestored=${lastRunRestored}; status="${cleanText(restored.status, 70)}"`;
    });

    await runStep('resume-continue', 'Return to Playground and use Continue', async () => {
      const continueWaitStart = performance.now();
      await click(`document.querySelector('body > header a.brand')`, 'Codefield (Playground)');
      await waitUntil(`location.pathname.endsWith('/app/') || location.pathname.endsWith('/app/index.html')`, {
        timeout: 15000,
        label: 'the Playground page'
      });
      await waitUntil(`(() => {
        const host = document.querySelector('#start-flow-host');
        const link = host?.querySelector('a');
        return Boolean(host && !host.hidden && link && link.getBoundingClientRect().width > 0 && (link.innerText || '').trim());
      })()`, {timeout: 15000, label: 'the Playground Continue link'});
      const waitedMs = Math.round(performance.now() - continueWaitStart);
      const resume = await ev(`(() => {
        const host = document.querySelector('#start-flow-host');
        const link = host?.querySelector('a');
        return {
          text: (link?.innerText || '').trim(),
          href: link?.getAttribute('href') || ''
        };
      })()`);
      await click(`document.querySelector('#start-flow-host a')`, 'Continue');
      await waitUntil(`location.pathname.includes('problems-v2.html')`, {timeout: 15000, label: 'the resumed Practice page'});
      await waitUntil(`Boolean(document.querySelector('#practice-editor textarea'))`, {
        timeout: 25000,
        label: 'the resumed editor'
      });
      const resumed = await ev(`({
        url: location.pathname + location.search,
        code: document.querySelector('#practice-editor textarea')?.value || '',
        status: document.querySelector('#test-status')?.innerText || ''
      })`);
      const draftRestored = resumed.code.trimEnd() === PRACTICE_SOLUTION.trimEnd();
      if (!resumed.url.includes('p=two-sum')) {
        throw new Error('Continue did not resume the last problem: ' + resumed.url);
      }
      if (!draftRestored) throw new Error('Continue did not restore the Practice draft.');
      run.resume = {waitMs: waitedMs, text: resume.text, href: resume.href, url: resumed.url, draftRestored};
      run.progress.resumeRestored = draftRestored;
      run.observations.push({
        id: 'playground-continue-timing',
        step: 'resume-continue',
        title: 'Playground Continue timing',
        waitMs: waitedMs,
        detail: `After returning to Playground at ${viewport.width}px, the "${cleanText(resume.text, 40)}" link appeared after ${waitedMs} ms (single sample, includes Playground startup).`
      });
      return `"${cleanText(resume.text, 50)}" in ${waitedMs} ms -> ${resumed.url.split('?')[1] || resumed.url}; draftRestored=${draftRestored}`;
    });

    run.ok = true;
  } catch (error) {
    run.ok = false;
    run.error = error?.message || String(error);
    console.log('  ! Audit stopped: ' + run.error);
  } finally {
    run.consoleErrors = session.consoleErrors();
    const failures = failedRequests(session.events, hosts);
    run.failedRequests = failures;
    run.providerFailures = failures.filter(row => row.expected && isProviderCompletionUrl(row.url));
    run.unexpectedFailedRequests = failures.filter(row => !row.expected || !isProviderCompletionUrl(row.url));
    run.clicks.byStep = Object.fromEntries(run.steps.map(step => [step.id, step.clicks]));
    run.finishedAt = new Date().toISOString();
    if (run.ok && (run.consoleErrors.length || run.unexpectedFailedRequests.length)) {
      run.ok = false;
      run.error = [
        run.consoleErrors.length ? `${run.consoleErrors.length} console error(s)` : '',
        run.unexpectedFailedRequests.length ? `${run.unexpectedFailedRequests.length} unexpected failed request(s)` : ''
      ].filter(Boolean).join('; ');
      console.log('  ! Runtime check failed: ' + run.error);
    }
    await session.close();
  }
  return run;
}

function dedupeFindings(runs, severity) {
  const map = new Map();
  for (const run of runs) {
    for (const finding of run.findings.filter(item => item.severity === severity)) {
      const occurrence = {width: run.width, step: finding.step, detail: finding.detail};
      if (!map.has(finding.id)) {
        map.set(finding.id, {...finding, viewports: [], occurrences: []});
      }
      const entry = map.get(finding.id);
      entry.viewports.push(run.width);
      entry.occurrences.push(occurrence);
    }
  }
  return [...map.values()];
}

function dedupeObservations(runs) {
  const map = new Map();
  for (const run of runs) {
    for (const observation of run.observations || []) {
      if (!map.has(observation.id)) {
        map.set(observation.id, {...observation, viewports: [], occurrences: []});
      }
      const entry = map.get(observation.id);
      entry.viewports.push(run.width);
      entry.occurrences.push({width: run.width, waitMs: observation.waitMs, detail: observation.detail});
    }
  }
  return [...map.values()];
}

export function summariseRuns(runs) {
  const blockers = dedupeFindings(runs, 'blocker');
  const friction = dedupeFindings(runs, 'friction');
  const observations = dedupeObservations(runs);
  return {
    ok: runs.every(run => run.ok),
    clicksByWidth: Object.fromEntries(runs.map(run => [String(run.width), run.clicks.total])),
    stepsByWidth: Object.fromEntries(runs.map(run => [String(run.width), `${run.steps.filter(step => step.ok).length}/${FLOW_STEPS.length}`])),
    blockerCount: blockers.length,
    frictionCount: friction.length,
    observationCount: observations.length,
    blockers,
    friction,
    observations,
    consoleErrors: runs.reduce((sum, run) => sum + run.consoleErrors.length, 0),
    unexpectedFailedRequests: runs.reduce((sum, run) => sum + (run.unexpectedFailedRequests?.length || 0), 0),
    expectedProviderFailures: runs.reduce((sum, run) => sum + run.providerFailures.length, 0)
  };
}

async function main() {
  const args = process.argv.slice(2);
  const baseArg = args.find(arg => !arg.startsWith('--'));
  const base = (baseArg || DEFAULT_BASE).replace(/\/$/, '');
  const printJson = args.includes('--json');

  console.log('FLOW01 · First-session audit from clean profiles');
  console.log('Base: ' + base);
  const runs = [];
  for (const viewport of VIEWPORTS) {
    console.log(`\n[${viewport.width}×${viewport.height}] ${viewport.name} · fresh profile`);
    const run = await auditViewport({viewport, base});
    runs.push(run);
    for (const finding of run.findings) {
      console.log(`  ${finding.severity === 'blocker' ? 'BLOCKER' : 'FRICTION'} · ${finding.title}`);
    }
    console.log(`  Clicks: ${run.clicks.total} · Steps: ${run.steps.filter(step => step.ok).length}/${FLOW_STEPS.length} · Console errors: ${run.consoleErrors.length} · Expected provider failures: ${run.providerFailures.length}`);
  }

  const summary = summariseRuns(runs);
  const evidence = {
    card: 'FLOW01',
    checkedAt: new Date().toISOString(),
    base,
    environment: {
      node: process.version,
      platform: process.platform,
      browser: findBrowser() || '',
      headless: true
    },
    steps: FLOW_STEPS,
    runs,
    summary
  };
  await mkdir('.cache/qa', {recursive: true});
  await writeFile('.cache/qa/first-session.json', JSON.stringify(evidence, null, 2) + '\n');

  console.log('\nSummary');
  console.log(`  Completed: ${summary.ok ? 'yes' : 'no'} at ${runs.map(run => run.width).join(' and ')} px`);
  console.log(`  Clicks: ${Object.entries(summary.clicksByWidth).map(([width, clicks]) => `${width}px=${clicks}`).join(', ')}`);
  console.log(`  Steps: ${Object.entries(summary.stepsByWidth).map(([width, steps]) => `${width}px=${steps}`).join(', ')}`);
  console.log(`  Expected failed provider requests: ${summary.expectedProviderFailures}`);
  console.log(`  Console errors: ${summary.consoleErrors}; unexpected failed requests: ${summary.unexpectedFailedRequests}`);
  for (const finding of summary.blockers) {
    const detail = finding.occurrences.map(item => `${item.width}px: ${item.detail}`).join(' | ');
    console.log(`  BLOCKER (${finding.viewports.join(', ')}px): ${finding.title} — ${detail}`);
  }
  for (const finding of summary.friction) {
    const detail = finding.occurrences.map(item => `${item.width}px: ${item.detail}`).join(' | ');
    console.log(`  FRICTION (${finding.viewports.join(', ')}px): ${finding.title} — ${detail}`);
  }
  for (const observation of summary.observations) {
    const detail = observation.occurrences.map(item => `${item.width}px: ${item.detail}`).join(' | ');
    console.log(`  OBSERVATION (${observation.viewports.join(', ')}px): ${observation.title} — ${detail}`);
  }
  console.log('Evidence: .cache/qa/first-session.json');
  if (printJson) console.log(JSON.stringify(evidence, null, 2));
  if (!summary.ok) process.exitCode = 1;
}

const invokedDirectly = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invokedDirectly) {
  main().catch(error => {
    console.error(error?.stack || error);
    process.exitCode = 1;
  });
}
