// FLOW03 · Help survives model stalls, rate limits and offline mode.
//
// Run: node tools/flow03-stall-check.mjs [http://127.0.0.1:8766]
//
// For each fresh profile (390x844 and 1440x900) this check exercises three
// failure modes through both Help surfaces:
//   - Inline Ask about code -> Ask with code
//   - Help dock / Brain -> Explain this failure
//
// The provider is a non-default hosted endpoint on the same local origin,
// intercepted by DevTools Fetch at `/__flow03_provider/*`. Page assets are
// never intercepted. The check asserts that built-in guidance appears
// automatically, its source is labelled, the draft and selected provider/model
// stay intact, no setup picker replaces chat, and no uncaught page error occurs.
//
// Point the tool at a freshly built preview (not the shared dev server while
// source edits are unbuilt). It does not run a build itself.

import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {openBrowser, sleep, findBrowser} from './lib/browser-session.mjs';

export const DEFAULT_BASE = process.env.CODEFIELD_URL || 'http://127.0.0.1:8766';
export const VIEWPORTS = Object.freeze([
  Object.freeze({name: 'phone', width: 390, height: 844}),
  Object.freeze({name: 'desktop', width: 1440, height: 900})
]);
export const MODES = Object.freeze(['timeout', 'rate-limit', 'offline']);
export const DRAFT = "console.log('Stall buffer 42'";
export const FIXED_LINE = "console.log('Stall buffer 42')";
export const PROVIDER_PATH = '/__flow03_provider/v1';
export const PROVIDER_MODEL = 'flow03-model';

export const SETTINGS = Object.freeze({
  provider: 'hosted',
  model: PROVIDER_MODEL,
  baseUrl: '',
  level: 'guided',
  includeCode: true,
  think: false,
  offlinePinned: false
});

export function answerAddressesStall(answer) {
  const text = String(answer || '');
  return /offline coach/i.test(text)
    && /built-in offline coach|free local analysis/i.test(text)
    && /\bline 1\b/i.test(text)
    && /missing `?\)`?|missing \)/i.test(text)
    && text.includes(FIXED_LINE)
    && !/Paste your key|Choose a model|Open Connection|finish setting up/i.test(text);
}

export function sourceLabelled(status, answer, mode) {
  const label = String(status || '');
  const body = String(answer || '');
  if (!/Offline coach/i.test(label) && !/Offline coach/i.test(body)) return false;
  if (!/built-in|in this browser/i.test(label + ' ' + body)) return false;
  if (mode === 'offline') return /offline/i.test(body) || /in this browser|built-in/i.test(label);
  return /built-in/i.test(label) || /built-in offline coach/i.test(body);
}

function cleanText(value, limit = 300) {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, limit);
}

async function waitUntil(session, expression, {timeout = 25000, label = 'condition', interval = 100} = {}) {
  const started = performance.now();
  while (performance.now() - started < timeout) {
    let ready = false;
    try { ready = await session.evaluate(expression) === true; } catch {}
    if (ready) return;
    await sleep(interval);
  }
  throw new Error(`Timed out after ${timeout} ms waiting for ${label}`);
}

async function click(session, expression, label) {
  const result = await session.evaluate(`(() => {
    const element = ${expression};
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

function decodeBody(raw) {
  const text = String(raw || '');
  if (!text) return '';
  // DevTools sends request.postData as plain text on this Chromium build.
  // Accept base64 too so older builds behave the same way.
  if (text.trimStart().startsWith('{')) return text;
  try {
    const decoded = Buffer.from(text, 'base64').toString('utf8');
    if (decoded.trimStart().startsWith('{')) return decoded;
  } catch {}
  return text;
}

/** Start the in-page mock provider for one stall mode. */
async function enableProviderMock(session, mode, base) {
  const stats = {models: 0, verify: 0, chat: 0, rateLimited: 0, paused: 0};
  const handled = new Set();
  let stopped = false;
  const reply = (requestId, responseCode, payload) => session.page('Fetch.fulfillRequest', {
    requestId,
    responseCode,
    responseHeaders: [{name: 'Content-Type', value: 'application/json; charset=utf-8'}],
    body: Buffer.from(JSON.stringify(payload), 'utf8').toString('base64')
  });
  // Bypass the page service worker so the mock provider request is visible to
  // DevTools Fetch and page assets always come from the fresh preview server.
  await session.page('Network.setBypassServiceWorker', {bypass: true});
  await session.page('Fetch.enable', {
    patterns: [{urlPattern: '*/__flow03_provider/*', requestStage: 'Request'}]
  });
  const loop = (async () => {
    while (!stopped) {
      const events = session.events.slice();
      for (const event of events) {
        if (event?.method !== 'Fetch.requestPaused') continue;
        const requestId = event.params?.requestId;
        if (!requestId || handled.has(requestId)) continue;
        handled.add(requestId);
        const request = event.params?.request || {};
        const url = String(request.url || '');
        const method = String(request.method || 'GET');
        if (!url.includes(PROVIDER_PATH)) {
          await session.page('Fetch.continueRequest', {requestId}).catch(() => {});
          continue;
        }
        if (url.endsWith('/models') && method === 'GET') {
          stats.models += 1;
          await reply(requestId, 200, {data: [{id: PROVIDER_MODEL}]});
          continue;
        }
        if (url.endsWith('/chat/completions') && method === 'POST') {
          const body = decodeBody(event.params?.request?.postData);
          if (/Reply with the single word ready/i.test(body)) {
            stats.verify += 1;
            await reply(requestId, 200, {model: PROVIDER_MODEL, choices: [{message: {content: 'ready'}}]});
            continue;
          }
          stats.chat += 1;
          if (mode === 'rate-limit') {
            stats.rateLimited += 1;
            await reply(requestId, 429, {error: {message: 'Rate limit reached for this flow03 check.'}});
          } else if (mode === 'timeout') {
            // Leave this provider request paused until the client timeout fires.
            stats.paused += 1;
          } else {
            // Offline mode should never reach the provider; fail loudly if it does.
            await reply(requestId, 503, {error: {message: 'Unexpected provider request in offline mode.'}});
          }
          continue;
        }
        await reply(requestId, 404, {error: {message: 'Unexpected mock provider request: ' + method + ' ' + url}});
      }
      await sleep(50);
    }
  })();
  return {
    stats,
    async stop() {
      stopped = true;
      await loop;
      await session.page('Fetch.disable').catch(() => {});
    }
  };
}

async function setOffline(session, offline) {
  await session.page('Network.emulateNetworkConditions', {
    offline,
    latency: 0,
    downloadThroughput: offline ? 0 : -1,
    uploadThroughput: offline ? 0 : -1,
    connectionType: offline ? 'none' : 'wifi'
  });
}

export async function openSeededLearn({base, viewport, mode}) {
  const session = await openBrowser({
    url: base + '/app/learn.html',
    width: viewport.width,
    height: viewport.height
  });
  try {
    const providerBase = base + PROVIDER_PATH;
    const seeded = {...SETTINGS, baseUrl: providerBase};
    const settingsJson = JSON.stringify(seeded);
    const keySlot = 'codefield.tabKey.hosted.' + providerBase;
    await session.evaluate(`(() => {
      localStorage.setItem('codefield.ai.settings.v1', ${JSON.stringify(settingsJson)});
      sessionStorage.setItem(${JSON.stringify(keySlot)}, 'flow03-test-key');
      return true;
    })()`);
    const mock = await enableProviderMock(session, mode, base);
    try {
      await session.goto(base + '/app/learn.html');
      await waitUntil(session, `Boolean(document.querySelector('.lesson-main h1, [data-learn-tab="code"]'))`, {timeout: 20000, label: 'the Learn lesson'});
      if (viewport.width <= 480) {
        await waitUntil(session, `Boolean(document.querySelector('[data-learn-tab="code"]'))`, {timeout: 15000, label: 'the Code tab'});
        await click(session, `document.querySelector('[data-learn-tab="code"]')`, 'Code tab');
        await waitUntil(session, `document.body.dataset.learnTab === 'code'`, {label: 'the Code tab'});
      }
      await waitUntil(session, `Boolean(window.codefieldCoach?.open)`, {timeout: 15000, label: 'the coach facade'});
      // Open and verify once so Brain's later open does not race a verification
      // request against the intentional stall. The model reply is "ready".
      await session.evaluate(`window.codefieldCoach.open().then(() => true)`);
      await waitUntil(session, `document.querySelector('#coach')?.classList.contains('open')`, {timeout: 15000, label: 'the coach panel'});
      await waitUntil(session, `(() => {
        const status = document.querySelector('#coach-status')?.innerText || '';
        return /Verified|Ready to check/i.test(status);
      })()`, {timeout: 10000, label: 'the seeded provider'});
      await sleep(300);
      await click(session, `document.querySelector('#coach-close')`, 'Close coach');
      await waitUntil(session, `!document.querySelector('#coach')?.classList.contains('open')`, {timeout: 5000, label: 'the closed coach'});
      await waitUntil(session, `(() => {
        const input = document.querySelector('.checkpoint-editor textarea');
        if (!input) return false;
        const rect = input.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
      })()`, {timeout: 25000, label: 'the checkpoint editor'});
      await typeCode(session, '.checkpoint-editor textarea', DRAFT);
      await click(session, `document.querySelector('.checkpoint-actions .run')`, 'Run & check');
      await waitUntil(session, `(() => {
        const result = document.querySelector('.checkpoint-result.fail');
        return Boolean(result && (result.innerText || '').trim());
      })()`, {timeout: 25000, label: 'the failed checkpoint result'});
      const before = await session.evaluate(`({
        draft: document.querySelector('.checkpoint-editor textarea')?.value || '',
        provider: document.querySelector('#coach-provider')?.value || '',
        model: document.querySelector('#coach-model')?.value || '',
        includeCode: Boolean(document.querySelector('#coach-include')?.checked),
        saved: JSON.parse(localStorage.getItem('codefield.ai.settings.v1') || '{}')
      })`);
      if (before.draft.trim() !== DRAFT) throw new Error('Seeded draft did not stick: ' + JSON.stringify(before.draft));
      if (before.provider !== 'hosted' || before.model !== PROVIDER_MODEL) {
        throw new Error('Seeded provider/model did not stick: ' + JSON.stringify(before));
      }
      if (before.includeCode !== true) throw new Error('Seeded sharing flag did not stick.');
      return {session, mock, before};
    } catch (error) {
      await mock.stop();
      await session.close();
      throw error;
    }
  } catch (error) {
    await session.close().catch(() => {});
    throw error;
  }
}

async function assertStateAfter(session, before, {mode, answer, status, source, viewport, pathName, mock, marker}) {
  const after = await session.evaluate(`({
    draft: document.querySelector('.checkpoint-editor textarea')?.value || '',
    provider: document.querySelector('#coach-provider')?.value || '',
    model: document.querySelector('#coach-model')?.value || '',
    includeCode: Boolean(document.querySelector('#coach-include')?.checked),
    saved: JSON.parse(localStorage.getItem('codefield.ai.settings.v1') || '{}'),
    coachConnectionHidden: document.querySelector('#coach-connection')?.hidden === true,
    coachConversationHidden: document.querySelector('#coach-conversation')?.hidden === true
  })`);
  if (after.draft !== before.draft) throw new Error(`${pathName}/${mode}: help changed the draft.`);
  if (after.provider !== before.provider || after.model !== before.model) {
    throw new Error(`${pathName}/${mode}: selected provider/model changed: ${JSON.stringify({before, after})}`);
  }
  if (after.saved.provider !== before.saved.provider || after.saved.model !== before.saved.model) {
    throw new Error(`${pathName}/${mode}: saved provider/model changed.`);
  }
  if (after.includeCode !== true) throw new Error(`${pathName}/${mode}: sharing flag changed.`);
  if (pathName === 'brain' && (!after.coachConnectionHidden || after.coachConversationHidden)) {
    throw new Error(`${pathName}/${mode}: chat was replaced by the setup picker.`);
  }
  if (!sourceLabelled(status, answer, mode)) {
    throw new Error(`${pathName}/${mode}: missing built-in source label: ${cleanText(status + ' ' + answer, 300)}`);
  }
  if (!answerAddressesStall(answer)) {
    throw new Error(`${pathName}/${mode}: answer did not address the failure: ${cleanText(answer, 400)}`);
  }
  if (/Paste your key|Key needed|Choose a model|Open Connection|finish setting up/i.test(status + ' ' + answer)) {
    throw new Error(`${pathName}/${mode}: answer mentioned setup/credentials.`);
  }
  const errors = session.consoleErrors();
  if (errors.length) throw new Error(`${pathName}/${mode}: uncaught page error: ${errors[0]}`);
  const delta = {
    chat: mock.stats.chat - marker.chat,
    rateLimited: mock.stats.rateLimited - marker.rateLimited,
    paused: mock.stats.paused - marker.paused
  };
  if (mode === 'offline' && delta.chat !== 0) {
    throw new Error(`${pathName}/${mode}: provider request left the browser while offline (${delta.chat}).`);
  }
  if (mode === 'rate-limit' && (delta.chat < 1 || delta.rateLimited < 1)) {
    throw new Error(`${pathName}/${mode}: expected a 429 provider attempt, saw ${JSON.stringify(delta)}.`);
  }
  if (mode === 'timeout' && (delta.chat < 1 || delta.paused < 1)) {
    throw new Error(`${pathName}/${mode}: expected a stalled provider attempt, saw ${JSON.stringify(delta)}.`);
  }
  return {after, delta};
}

async function runInline({base, viewport, mode}) {
  const startedAt = performance.now();
  const {session, mock, before} = await openSeededLearn({base, viewport, mode});
  const result = {path: 'inline', mode, viewport: viewport.name, width: viewport.width, height: viewport.height, browser: findBrowser(), ok: false};
  try {
    await click(
      session,
      `[...document.querySelectorAll('button.inline-help-launch')].find(button => button.getBoundingClientRect().width > 0)`,
      'Ask about code'
    );
    await waitUntil(session, `document.querySelector('.inline-help')?.matches(':popover-open') === true`, {timeout: 10000, label: 'the inline help popover'});
    await waitUntil(session, `Boolean(document.querySelector('.inline-help')?.querySelector('.inline-send'))`, {label: 'inline help buttons'});
    if (mode === 'offline') {
      // Keep the panel open and switch the network off: the panel must move
      // itself to the built-in offline action without a reload or setup step.
      await setOffline(session, true);
      await waitUntil(session, `navigator.onLine === false`, {timeout: 5000, label: 'browser offline state'});
      await waitUntil(session, `(() => {
        const panel = document.querySelector('.inline-help');
        return Boolean(panel && panel.querySelector('.inline-send')?.hidden && /Ask offline/i.test(panel.querySelector('.inline-local')?.innerText || ''));
      })()`, {timeout: 8000, label: 'the offline inline control'});
    } else {
      await waitUntil(session, `(() => {
        const panel = document.querySelector('.inline-help');
        const send = panel?.querySelector('.inline-send');
        return Boolean(panel && panel.matches(':popover-open') && send && !send.hidden);
      })()`, {timeout: 10000, label: 'the Ask with code button'});
    }
    await session.evaluate(`(() => {
      const input = document.querySelector('.inline-help input');
      input.value = 'What is wrong with this line?';
      input.dispatchEvent(new Event('input', {bubbles: true}));
      return true;
    })()`);
    const marker = {...mock.stats};
    if (mode === 'offline') {
      await click(session, `document.querySelector('.inline-help .inline-local')`, 'Ask offline');
    } else {
      await click(session, `document.querySelector('.inline-help .inline-send')`, 'Ask with code');
    }
    await waitUntil(session, `(() => {
      const panel = document.querySelector('.inline-help');
      if (!panel) return false;
      const status = panel.querySelector('[role=status]')?.innerText || '';
      const answer = panel.querySelector('article');
      return /Offline coach/i.test(status) && Boolean(answer && !answer.hidden && (answer.innerText || '').trim());
    })()`, {timeout: mode === 'timeout' ? 32000 : 12000, label: `${mode} inline fallback answer`});
    await sleep(150);
    const observed = await session.evaluate(`({
      status: document.querySelector('.inline-help [role=status]')?.innerText || '',
      source: document.querySelector('.inline-help [role=status]')?.dataset.source || '',
      answer: document.querySelector('.inline-help article')?.innerText || '',
      sendHidden: document.querySelector('.inline-help .inline-send')?.hidden === true,
      localLabel: document.querySelector('.inline-help .inline-local')?.innerText || ''
    })`);
    const {after, delta} = await assertStateAfter(session, before, {
      mode, answer: observed.answer, status: observed.status, source: observed.source,
      viewport, pathName: 'inline', mock, marker
    });
    if (observed.source !== 'built-in') throw new Error(`inline/${mode}: source marker missing (${observed.source}).`);
    if (mode === 'offline' && (!observed.sendHidden || !/Ask offline/i.test(observed.localLabel))) {
      throw new Error('inline/offline: online send was not replaced by the offline action.');
    }
    result.ok = true;
    result.durationMs = Math.round(performance.now() - startedAt);
    result.status = cleanText(observed.status, 100);
    result.source = observed.source;
    result.answer = cleanText(observed.answer, 300);
    result.provider = after.provider;
    result.model = after.model;
    result.requests = delta;
    console.log(`  ✓ inline ${viewport.name} ${mode} (${result.durationMs} ms): ${result.status}${mode === 'offline' ? ' · sendHidden' : ''}`);
    return result;
  } finally {
    await mock.stop();
    await session.close();
  }
}

async function runBrain({base, viewport, mode}) {
  const startedAt = performance.now();
  const {session, mock, before} = await openSeededLearn({base, viewport, mode});
  const result = {path: 'brain', mode, viewport: viewport.name, width: viewport.width, height: viewport.height, browser: findBrowser(), ok: false};
  try {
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
    if (mode === 'offline') {
      // The Brain dialog is already open. Now switch the network off before
      // asking, so the built-in answer must appear without any network call.
      await setOffline(session, true);
      await waitUntil(session, `navigator.onLine === false`, {timeout: 5000, label: 'browser offline state'});
    }
    const action = await session.evaluate(`(() => {
      const primary = document.querySelector('#brain-menu .brain-primary');
      return {text: String(primary?.innerText || '').trim()};
    })()`);
    if (!/explain this failure|failure|error/i.test(action.text)) {
      throw new Error('Brain did not offer failure help after the syntax error: ' + JSON.stringify(action));
    }
    const marker = {...mock.stats};
    await click(session, `document.querySelector('#brain-menu .brain-primary')`, action.text || 'Brain action');
    await waitUntil(session, `(() => {
      const log = document.querySelector('#coach-log');
      const status = document.querySelector('#coach-status')?.innerText || '';
      return Boolean(log && /Offline coach/i.test(log.innerText || '') && /Offline coach/i.test(status)
        && document.querySelector('.coach-message-actions')
        && !document.querySelector('#coach-send')?.disabled);
    })()`, {timeout: mode === 'timeout' ? 32000 : 12000, label: `${mode} Brain fallback answer`});
    await sleep(200);
    const observed = await session.evaluate(`({
      status: document.querySelector('#coach-status')?.innerText || '',
      log: document.querySelector('#coach-log')?.innerText || '',
      provider: document.querySelector('#coach-provider')?.value || '',
      model: document.querySelector('#coach-model')?.value || '',
      includeCode: Boolean(document.querySelector('#coach-include')?.checked),
      setupHidden: document.querySelector('#coach-connection')?.hidden === true,
      chatHidden: document.querySelector('#coach-conversation')?.hidden === true,
      draft: document.querySelector('.checkpoint-editor textarea')?.value || ''
    })`);
    // The log includes the user prompt. Assert the answer body separately from
    // the status label and from the source marker on the rendered reply.
    const answer = observed.log;
    const {after, delta} = await assertStateAfter(session, before, {
      mode, answer, status: observed.status, source: 'built-in',
      viewport, pathName: 'brain', mock, marker
    });
    if (observed.provider !== before.provider || observed.model !== before.model) {
      throw new Error(`brain/${mode}: selected provider/model changed in the panel.`);
    }
    if (observed.draft.trim() !== before.draft.trim()) throw new Error(`brain/${mode}: draft changed in the panel.`);
    if (!observed.setupHidden || observed.chatHidden) throw new Error(`brain/${mode}: setup picker replaced chat.`);
    result.ok = true;
    result.durationMs = Math.round(performance.now() - startedAt);
    result.action = action.text;
    result.status = cleanText(observed.status, 100);
    result.answer = cleanText(answer, 300);
    result.provider = after.provider;
    result.model = after.model;
    result.requests = delta;
    console.log(`  ✓ brain ${viewport.name} ${mode} (${result.durationMs} ms): ${result.status}`);
    return result;
  } finally {
    await mock.stop();
    await session.close();
  }
}

export async function main(argv = process.argv.slice(2)) {
  const baseArg = argv.find(arg => /^https?:\/\//.test(arg));
  const base = (baseArg || DEFAULT_BASE).replace(/\/$/, '');
  const option = name => argv.find(arg => arg.startsWith(`--${name}=`))?.slice(name.length + 3);
  const chosenModes = option('mode') && option('mode') !== 'all' ? MODES.filter(mode => mode === option('mode')) : [...MODES];
  const chosenPaths = option('path') && option('path') !== 'all' ? ['inline', 'brain'].filter(item => item === option('path')) : ['inline', 'brain'];
  const chosenViewports = option('viewport') && option('viewport') !== 'all' ? VIEWPORTS.filter(item => item.name === option('viewport')) : [...VIEWPORTS];
  if (!chosenModes.length || !chosenPaths.length || !chosenViewports.length) {
    throw new Error('Use --mode=timeout|rate-limit|offline, --path=inline|brain and --viewport=phone|desktop (or all).');
  }
  console.log(`FLOW03 stall check · ${base} · fresh profiles`);
  const runs = [];
  for (const viewport of chosenViewports) {
    console.log(`\n${viewport.name} ${viewport.width}x${viewport.height}`);
    for (const mode of chosenModes) {
      if (chosenPaths.includes('inline')) runs.push(await runInline({base, viewport, mode}));
      if (chosenPaths.includes('brain')) runs.push(await runBrain({base, viewport, mode}));
    }
  }
  console.log(`\nPassed ${runs.filter(run => run.ok).length}/${runs.length} fresh-profile checks.`);
  console.log(JSON.stringify({checkedAt: new Date().toISOString(), base, browser: findBrowser(), runs}, null, 2));
  return runs;
}

const isMain = Boolean(process.argv[1]) && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main().catch(error => {
    console.error('\nFLOW03 stall check failed: ' + (error?.message || error));
    process.exitCode = 1;
  });
}
