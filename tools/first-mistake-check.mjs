// FLOW02 · First-mistake help in a fresh browser.
//
// Two paths are checked in a fresh profile at 390x844 and 1440x900:
//   Inline: Learn checkpoint syntax error -> Ask about code -> Ask with code
//           while public provider completion endpoints are blocked -> offline
//           fallback must name line 1, the missing ")" and a runnable line.
//   Brain:  Learn checkpoint syntax error -> Help dock / Brain -> Explain this
//           failure with Share code with provider OFF -> an offline answer with
//           the same specific diagnosis and ZERO provider network requests.
//
// Run: node tools/first-mistake-check.mjs [http://127.0.0.1:8766]
// The page at the URL must be freshly built (app/learn.html newer than the
// source modules) or the browser check refuses to verify stale code.

import {statSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {openBrowser, sleep, findBrowser} from './lib/browser-session.mjs';
import {
  providerHosts,
  providerCompletionPatterns,
  isProviderCompletionUrl,
  failedRequests
} from './first-session-audit.mjs';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
export const DEFAULT_BASE = process.env.CODEFIELD_URL || 'http://127.0.0.1:8766';
export const VIEWPORTS = Object.freeze([
  Object.freeze({name: 'phone', width: 390, height: 844}),
  Object.freeze({name: 'desktop', width: 1440, height: 900})
]);
export const BROKEN_CODE = "console.log('Ready to learn'";
export const CORRECTED_LINE = "console.log('Ready to learn')";
const SOURCE_FILES = [
  'app/editor-help.js',
  'app/offline-coach.js',
  'app/offline-knowledge.js',
  'app/ai.js',
  'app/brain.js'
];

/** True when the offline answer names the syntax error, line and runnable fix. */
export function answerAddressesFirstError(answer) {
  const text = String(answer || '');
  return /offline coach|free local analysis/i.test(text)
    && /syntaxerror|missing \) after argument list/i.test(text)
    && /\bline 1\b/i.test(text)
    && /Add the missing `?\)`? at the end of line 1/i.test(text)
    && /console\.log\(['"]Ready to learn['"]\)/.test(text)
    && !/No local concept note for that yet|Edge cases to try|Open Connection|Choose a model|Paste your key/i.test(text);
}

/** Provider-host requests observed after a marker in the DevTools event log. */
export function providerRequestsSince(events, mark, hosts = providerHosts()) {
  const hostSet = new Set(hosts);
  const rows = [];
  for (const event of events.slice(Math.max(0, mark))) {
    if (event?.method !== 'Network.requestWillBeSent') continue;
    const url = event.params?.request?.url || '';
    let host = '';
    try { host = new URL(url).hostname; } catch {}
    if (hostSet.has(host) || isProviderCompletionUrl(url)) {
      rows.push({url, host, method: event.params?.request?.method || 'GET'});
    }
  }
  return rows;
}

export function assertFreshLocalBuild(directory = ROOT) {
  let html;
  try { html = statSync(path.join(directory, 'app', 'learn.html')); }
  catch { return {checked: false, reason: 'app/learn.html is missing'}; }
  const newest = SOURCE_FILES
    .map(file => {
      try { return {file, mtime: statSync(path.join(directory, file)).mtimeMs}; }
      catch { return null; }
    })
    .filter(Boolean)
    .sort((a, b) => b.mtime - a.mtime)[0];
  if (newest && newest.mtime > html.mtimeMs + 1000) {
    throw new Error(
      `The browser build is stale: app/learn.html is older than ${newest.file}. ` +
      'Run the integrator build (node tools/build-routes.js) before this check.'
    );
  }
  return {checked: true, newestSource: newest?.file || 'none'};
}

function cleanText(value, limit = 260) {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, limit);
}

async function waitUntil(session, expression, {timeout = 25000, label = 'condition', interval = 120} = {}) {
  const started = performance.now();
  while (performance.now() - started < timeout) {
    let ready = false;
    try { ready = await session.evaluate(expression) === true; } catch {}
    if (ready) return;
    await sleep(interval);
  }
  throw new Error(`Timed out after ${timeout} ms waiting for ${label}`);
}

async function click(session, selector, label) {
  const result = await session.evaluate(`(() => {
    const element = ${selector};
    if (!element) return {ok: false, reason: 'not found'};
    const rect = element.getBoundingClientRect();
    if (!(rect.width > 0 && rect.height > 0)) return {ok: false, reason: 'not visible', rect: [rect.width, rect.height]};
    if (element.disabled) return {ok: false, reason: 'disabled'};
    element.scrollIntoView({block: 'center', inline: 'nearest'});
    element.click();
    return {ok: true, text: String(element.innerText || element.getAttribute('aria-label') || '').trim().slice(0, 80)};
  })()`);
  if (!result?.ok) throw new Error(`Could not click ${label}: ${JSON.stringify(result)}`);
  return result;
}

function visibleEditor(selector) {
  return `(() => {
    const input = document.querySelector(${JSON.stringify(selector)});
    if (!input) return false;
    const rect = input.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  })()`;
}

async function typeCode(session, selector, text) {
  const quoted = JSON.stringify(selector);
  for (let attempt = 0; attempt < 3; attempt++) {
    const focused = await session.evaluate(`(() => {
      const input = document.querySelector(${quoted});
      if (!input) return false;
      input.focus();
      input.select();
      return true;
    })()`);
    if (!focused) throw new Error('Editor not found for ' + selector);
    await sleep(70);
    await session.page('Input.insertText', {text});
    for (let poll = 0; poll < 14; poll++) {
      const value = String(await session.evaluate(`document.querySelector(${quoted})?.value ?? ''`) ?? '');
      if (value.trimEnd() === text.trimEnd()) {
        await sleep(150);
        return value;
      }
      await sleep(50);
    }
  }
  throw new Error(`Editor did not accept typed code (${selector}).`);
}

async function openFailedCheckpoint({base, viewport}) {
  const session = await openBrowser({
    url: base + '/app/learn.html',
    width: viewport.width,
    height: viewport.height
  });
  try {
    await waitUntil(session, `Boolean(document.querySelector('.lesson-main h1, [data-learn-tab="code"]'))`, {timeout: 20000, label: 'the Learn lesson'});
    if (viewport.width <= 480) {
      await waitUntil(session, `Boolean(document.querySelector('[data-learn-tab="code"]'))`, {timeout: 15000, label: 'the Code tab'});
      await click(session, `document.querySelector('[data-learn-tab="code"]')`, 'Code tab');
      await waitUntil(session, `document.body.dataset.learnTab === 'code'`, {label: 'the Code tab'});
    }
    await waitUntil(session, visibleEditor('.checkpoint-editor textarea'), {timeout: 25000, label: 'the checkpoint editor'});
    await typeCode(session, '.checkpoint-editor textarea', BROKEN_CODE);
    await click(session, `document.querySelector('.checkpoint-actions .run')`, 'Run & check');
    await waitUntil(
      session,
      `(() => {
        const result = document.querySelector('.checkpoint-result.fail');
        return Boolean(result && (result.innerText || '').trim());
      })()`,
      {timeout: 25000, label: 'the failed checkpoint result'}
    );
    const draft = await session.evaluate(`document.querySelector('.checkpoint-editor textarea')?.value || ''`);
    if (draft.trim() !== BROKEN_CODE) throw new Error('The checkpoint draft changed before help: ' + JSON.stringify(draft));
    return session;
  } catch (error) {
    await session.close();
    throw error;
  }
}

async function checkInline({base, viewport}) {
  const session = await openFailedCheckpoint({base, viewport});
  const result = {path: 'inline', viewport: viewport.name, width: viewport.width, height: viewport.height, browser: findBrowser(), ok: false};
  try {
    const hosts = providerHosts();
    const blocks = providerCompletionPatterns();
    await click(
      session,
      `[...document.querySelectorAll('button.inline-help-launch')].find(button => button.getBoundingClientRect().width > 0)`,
      'Ask about code'
    );
    await waitUntil(session, `document.querySelector('.inline-help')?.matches(':popover-open') === true`, {timeout: 10000, label: 'the inline help popover'});
    await waitUntil(
      session,
      `(() => {
        const panel = document.querySelector('.inline-help');
        const send = panel?.querySelector('.inline-send');
        return Boolean(panel && panel.matches(':popover-open') && send && !send.hidden);
      })()`,
      {timeout: 10000, label: 'the Ask with code button'}
    );
    await session.page('Network.setBlockedURLs', {urls: blocks});
    await session.evaluate(`(() => {
      const input = document.querySelector('.inline-help input');
      input.value = 'What is wrong with this line?';
      input.dispatchEvent(new Event('input', {bubbles: true}));
      return true;
    })()`);
    const mark = session.events.length;
    await click(session, `document.querySelector('.inline-help .inline-send')`, 'Ask with code');
    await waitUntil(
      session,
      `(() => {
        const panel = document.querySelector('.inline-help');
        if (!panel) return false;
        const status = panel.querySelector('[role=status]')?.innerText || '';
        const answer = panel.querySelector('article');
        return status.includes('Offline coach') && Boolean(answer && !answer.hidden && (answer.innerText || '').trim());
      })()`,
      {timeout: 25000, label: 'the offline fallback answer'}
    );
    const observed = await session.evaluate(`({
      status: document.querySelector('.inline-help [role=status]')?.innerText || '',
      answer: document.querySelector('.inline-help article')?.innerText || '',
      answerHidden: document.querySelector('.inline-help article')?.hidden === true,
      draft: document.querySelector('.checkpoint-editor textarea')?.value || ''
    })`);
    const failures = failedRequests(session.events, hosts)
      .filter(row => row.expected && isProviderCompletionUrl(row.url) && row.eventIndex >= mark);
    if (!failures.length) throw new Error('No failed provider completion request was observed after Ask with code.');
    if (observed.answerHidden || !observed.answer.trim()) throw new Error('The offline answer was hidden or empty.');
    if (!/offline coach/i.test(observed.status)) throw new Error('The fallback was not labelled offline: ' + observed.status);
    if (!answerAddressesFirstError(observed.answer)) {
      throw new Error('The offline fallback did not give the specific first-mistake answer: ' + cleanText(observed.answer, 400));
    }
    if (observed.draft.trim() !== BROKEN_CODE) throw new Error('Inline help changed the failing draft.');
    result.ok = true;
    result.status = cleanText(observed.status, 80);
    result.failedProviderCompletions = failures.length;
    result.answer = cleanText(observed.answer, 300);
    console.log(`  ✓ inline ${viewport.name}: blocked ${failures.length} completion request(s); answer="${result.answer}"`);
    return result;
  } finally {
    await session.close();
  }
}

async function checkBrainSharingOff({base, viewport}) {
  const session = await openFailedCheckpoint({base, viewport});
  const result = {path: 'brain-sharing-off', viewport: viewport.name, width: viewport.width, height: viewport.height, browser: findBrowser(), ok: false};
  try {
    // Confirm the fresh coach starts with sharing off, then close it before the
    // Brain dialog opens the same coach with the saved setting.
    await click(session, `document.querySelector('#coach-toggle')`, 'AI coach');
    await waitUntil(session, `document.querySelector('#coach')?.classList.contains('open')`, {timeout: 10000, label: 'the coach panel'});
    const shareBefore = await session.evaluate(`(() => {
      const share = document.querySelector('#coach-include');
      if (share?.checked) share.click();
      return {checked: Boolean(share?.checked), provider: document.querySelector('#coach-provider')?.value || ''};
    })()`);
    if (shareBefore.checked) throw new Error('Could not turn Share code with provider off.');
    await click(session, `document.querySelector('#coach-close')`, 'Close coach');
    await waitUntil(session, `!document.querySelector('#coach')?.classList.contains('open')`, {timeout: 5000, label: 'the closed coach'});

    const mark = session.events.length;
    const help = await session.evaluate(`(() => {
      const button = document.querySelector('[data-ws-dock-action="help"], .ws-dock-help');
      if (!button) return {ok: false, reason: 'Help dock button not found'};
      const rect = button.getBoundingClientRect();
      if (!(rect.width > 0 && rect.height > 0)) return {ok: false, reason: 'Help dock button hidden'};
      button.scrollIntoView({block: 'center'});
      button.click();
      return {ok: true, text: String(button.innerText || '').trim()};
    })()`);
    if (!help.ok) throw new Error('Could not open Brain help: ' + JSON.stringify(help));
    await waitUntil(session, `Boolean(document.querySelector('#brain-menu')?.open)`, {timeout: 15000, label: 'the Brain dialog'});
    const action = await session.evaluate(`(() => {
      const primary = document.querySelector('#brain-menu .brain-primary');
      return {text: String(primary?.innerText || '').trim(), count: document.querySelectorAll('#brain-menu .brain-action-grid button').length};
    })()`);
    if (!/explain this failure|failure|error/i.test(action.text)) {
      throw new Error('Brain did not offer failure help after the syntax error: ' + JSON.stringify(action));
    }
    await click(session, `document.querySelector('#brain-menu .brain-primary')`, 'Explain this failure');
    await waitUntil(
      session,
      `(() => {
        const log = document.querySelector('#coach-log');
        const text = log?.innerText || '';
        return document.querySelector('#coach')?.classList.contains('open')
          && /Offline coach/i.test(text)
          && Boolean(document.querySelector('.coach-message-actions'))
          && !document.querySelector('#coach-send')?.disabled;
      })()`,
      {timeout: 25000, label: 'the offline Brain answer'}
    );
    const observed = await session.evaluate(`({
      log: document.querySelector('#coach-log')?.innerText || '',
      share: document.querySelector('#coach-include')?.checked,
      provider: document.querySelector('#coach-provider')?.value || '',
      setupHidden: document.querySelector('#coach-connection')?.hidden === true,
      chatHidden: document.querySelector('#coach-conversation')?.hidden === true,
      draft: document.querySelector('.checkpoint-editor textarea')?.value || ''
    })`);
    const providerReqs = providerRequestsSince(session.events, mark);
    if (providerReqs.length) {
      throw new Error('Sharing is off, but provider request(s) left the browser: ' + providerReqs.map(row => row.url).join(', '));
    }
    if (observed.share !== false) throw new Error('Share code with provider was not off when Brain asked.');
    if (observed.provider !== shareBefore.provider) throw new Error('The selected provider changed after the offline Brain answer.');
    if (observed.chatHidden || !observed.setupHidden) throw new Error('Brain fell back to the connection setup form instead of chat.');
    if (!/sharing is off/i.test(observed.log)) throw new Error('The Brain answer did not explain the local-only sharing state.');
    if (!answerAddressesFirstError(observed.log)) {
      throw new Error('The Brain offline answer was not specific: ' + cleanText(observed.log, 400));
    }
    if (observed.draft.trim() !== BROKEN_CODE) throw new Error('Brain help changed the failing draft.');
    result.ok = true;
    result.action = action.text;
    result.providerRequests = providerReqs.length;
    result.answer = cleanText(observed.log, 300);
    console.log(`  ✓ brain sharing-off ${viewport.name}: action="${action.text}"; providerRequests=0; answer="${result.answer}"`);
    return result;
  } finally {
    await session.close();
  }
}

async function main() {
  const baseArg = process.argv.find(arg => /^https?:\/\//.test(arg));
  const base = (baseArg || DEFAULT_BASE).replace(/\/$/, '');
  const local = /^https?:\/\/(?:127\.0\.0\.1|localhost)(?::|\/|$)/.test(base);
  if (local) assertFreshLocalBuild(ROOT);
  console.log(`FLOW02 first-mistake check · ${base} · fresh profiles`);
  const runs = [];
  for (const viewport of VIEWPORTS) {
    console.log(`\n${viewport.name} ${viewport.width}x${viewport.height}`);
    runs.push(await checkInline({base, viewport}));
    runs.push(await checkBrainSharingOff({base, viewport}));
  }
  console.log(`\nPassed ${runs.filter(run => run.ok).length}/${runs.length} fresh-profile checks.`);
  console.log(JSON.stringify({checkedAt: new Date().toISOString(), base, browser: findBrowser(), runs}, null, 2));
}

const isMain = Boolean(process.argv[1]) && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main().catch(error => {
    console.error('\nFLOW02 first-mistake check failed: ' + (error?.message || error));
    process.exitCode = 1;
  });
}
