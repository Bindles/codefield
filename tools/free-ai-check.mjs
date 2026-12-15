// AI02: a fresh browser opens the coach on the free keyless model.
//
// Scenario 1 clears saved AI settings, opens the coach, and reads the selected
// provider, model, status and Include code state. It then blocks the public
// endpoint and proves the offline coach answers in place.
//
// Scenario 2 seeds a saved server-AI choice, blocks the server status endpoint
// and proves the free public model is selected instead of a local setup form.
// Scenario 3 blocks the provider list too, to cover the fallback path, and
// stubs a ready status to prove a live server still keeps its choice.
// The fallback policy is also covered by tests/ai-fallback.test.js.
//
// Run: node tools/free-ai-check.mjs [http://127.0.0.1:8765]
// Evidence: .cache/qa/free-ai.json

import {mkdir, writeFile} from 'node:fs/promises';
import {openBrowser} from './lib/browser-session.mjs';
import {FREE_ONLINE_MODEL, FREE_ONLINE_ROUTES} from '../app/free-ai.js';

const BASE = (process.argv[2] || process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const results = [];
const FREE_BLOCKS = FREE_ONLINE_ROUTES.map(route => `*${new URL(route.baseUrl).hostname}*`);

function check(ok, label, detail = '') {
  results.push({ok, label, detail});
  console.log((ok ? '  ✓ ' : '  ✗ ') + label + (detail ? ' · ' + detail : ''));
  if (!ok) throw new Error(label);
}

const session = await openBrowser({url: BASE + '/app/', width: 1280, height: 900});
const savedServerSettings = {provider: 'ambient', model: 'server-model', baseUrl: '', level: 'guided', includeCode: false, think: false, offlinePinned: false};
const readyStatus = {ok: true, ready: true, provider: 'ollama', label: 'Llama 3.2', model: 'llama3.2', tasks: [], cache: {entries: 0, ttlSeconds: 0}, hint: 'Server AI is ready.'};
let statusPump = null;

async function openCoach() {
  await session.waitFor(`Boolean(document.querySelector('#coach-toggle'))`);
  await session.evaluate(`document.querySelector('#coach-toggle').click(); true`);
  await session.waitFor(`document.querySelector('#coach')?.classList.contains('open')`, {attempts: 150});
}

async function seedSettings(settings) {
  await session.evaluate(`localStorage.setItem('codefield.ai.settings.v1', ${JSON.stringify(JSON.stringify(settings))}); true`);
}

try {
  await session.evaluate(`localStorage.removeItem('codefield.ai.settings.v1'); sessionStorage.clear(); true`);
  await session.goto(BASE + '/app/');
  await openCoach();
  await session.waitFor(`document.querySelector('#coach-provider')?.value === 'free'`, {attempts: 150});
  await session.waitFor(`document.querySelector('#coach-status')?.textContent.includes('Free public AI')`, {attempts: 150});

  const state = await session.evaluate(`({
    provider: document.querySelector('#coach-provider')?.value || '',
    model: document.querySelector('#coach-model')?.value || '',
    status: document.querySelector('#coach-status')?.textContent || '',
    includeCode: document.querySelector('#coach-include')?.checked,
    chatVisible: document.querySelector('#coach-conversation')?.hidden === false
  })`);

  check(state.provider === 'free', 'a fresh coach selects the free provider', state.provider);
  check(state.model === FREE_ONLINE_MODEL, `the free model is ${FREE_ONLINE_MODEL}`, state.model);
  check(/Free public AI/.test(state.status), 'the status names the free public model', state.status);
  check(/rate-limited/.test(state.status), 'the status names the public rate limit', state.status);
  check(state.includeCode === false, 'source code sharing starts off');
  check(state.chatVisible, 'the coach opens on the conversation, not a setup form');

  // Block the public endpoint, then ask. The answer must come from the offline
  // coach and the selected provider must stay free for the next question.
  await session.page('Network.setBlockedURLs', {urls: FREE_BLOCKS});
  await session.evaluate(`(() => {
    const input = document.querySelector('#coach-input');
    input.value = 'What is a variable?';
    document.querySelector('#coach-form').requestSubmit();
    return true;
  })()`);
  await session.waitFor(`document.querySelector('#coach-log')?.textContent.includes('free offline coach')`, {attempts: 300});
  const fallback = await session.evaluate(`({
    provider: document.querySelector('#coach-provider')?.value || '',
    status: document.querySelector('#coach-status')?.textContent || '',
    text: document.querySelector('#coach-log')?.textContent || ''
  })`);
  check(fallback.provider === 'free', 'the provider stays free after a fallback', fallback.provider);
  check(/offline/i.test(fallback.status), 'the status names the offline answer', fallback.status);
  check(/free offline coach/.test(fallback.text), 'the answer is labeled as the offline coach');

  // A learner who saved the server model keeps that choice only while the
  // server answers. When it is gone, the free public model must take over;
  // no local server setup form may appear in its place.
  await session.page('Network.setBlockedURLs', {urls: [...FREE_BLOCKS, '*/api/ai/status*']});
  await seedSettings(savedServerSettings);
  await session.goto(BASE + '/app/');
  const statusBlocked = await session.evaluate(`fetch('/api/ai/status').then(() => false).catch(() => true)`);
  check(statusBlocked === true, 'the server status endpoint is blocked');
  await openCoach();
  await session.waitFor(`document.querySelector('#coach-provider')?.value === 'free'`, {attempts: 150});
  const saved = await session.evaluate(`({
    provider: document.querySelector('#coach-provider')?.value || '',
    model: document.querySelector('#coach-model')?.value || '',
    status: document.querySelector('#coach-status')?.textContent || '',
    setupHidden: document.querySelector('#coach-connection')?.hidden === true,
    chatVisible: document.querySelector('#coach-conversation')?.hidden === false
  })`);
  check(saved.provider === 'free', 'a saved server choice falls to the free provider', saved.provider);
  check(saved.model === FREE_ONLINE_MODEL, 'the fallback uses the free model', saved.model);
  check(/Free public AI/.test(saved.status), 'the status names the free public model', saved.status);
  check(saved.setupHidden && saved.chatVisible, 'the local setup form is not shown');

  // The provider list can fail as well as the status endpoint. That path must
  // also land on free, not on the first local provider.
  await session.page('Network.setBlockedURLs', {urls: [...FREE_BLOCKS, '*/api/ai/status*', '*/api/ai/providers*']});
  await seedSettings(savedServerSettings);
  await session.goto(BASE + '/app/');
  const providersBlocked = await session.evaluate(`fetch('/api/ai/providers').then(() => false).catch(() => true)`);
  check(providersBlocked === true, 'the provider list endpoint is blocked');
  await openCoach();
  await session.waitFor(`document.querySelector('#coach-provider')?.value === 'free'`, {attempts: 150});
  const noList = await session.evaluate(`({
    provider: document.querySelector('#coach-provider')?.value || '',
    model: document.querySelector('#coach-model')?.value || '',
    setupHidden: document.querySelector('#coach-connection')?.hidden === true,
    chatVisible: document.querySelector('#coach-conversation')?.hidden === false
  })`);
  check(noList.provider === 'free', 'free is still selected when the provider list fails', noList.provider);
  check(noList.model === FREE_ONLINE_MODEL, `the free model is still ${FREE_ONLINE_MODEL}`, noList.model);
  check(noList.setupHidden && noList.chatVisible, 'the setup form stays hidden without a provider list');

  // A live server still wins. Stub a ready status so the free fallback cannot
  // hijack a saved server choice.
  await session.page('Network.setBlockedURLs', {urls: FREE_BLOCKS});
  await session.page('Fetch.enable', {patterns: [{urlPattern: '*/api/ai/status*', requestStage: 'Request'}]});
  const handled = new Set();
  statusPump = setInterval(() => {
    for (const event of session.events) {
      if (event.method !== 'Fetch.requestPaused') continue;
      const {requestId, request} = event.params;
      if (handled.has(requestId)) continue;
      handled.add(requestId);
      if (!request.url.includes('/api/ai/status')) { session.page('Fetch.continueRequest', {requestId}).catch(() => {}); continue; }
      session.page('Fetch.fulfillRequest', {
        requestId,
        responseCode: 200,
        responseHeaders: [{name: 'Content-Type', value: 'application/json'}, {name: 'Cache-Control', value: 'no-store'}],
        body: Buffer.from(JSON.stringify(readyStatus)).toString('base64')
      }).catch(() => {});
    }
  }, 25);
  await seedSettings(savedServerSettings);
  await session.goto(BASE + '/app/');
  await openCoach();
  await session.waitFor(`document.querySelector('#coach-provider')?.value === 'ambient'`, {attempts: 200});
  const live = await session.evaluate(`({
    provider: document.querySelector('#coach-provider')?.value || '',
    model: document.querySelector('#coach-model')?.value || '',
    status: document.querySelector('#coach-status')?.textContent || '',
    heading: document.querySelector('#coach-connection h2')?.textContent || '',
    detectHidden: document.querySelector('#coach-detect')?.hidden === true,
    connectHidden: document.querySelector('#gemini-connect')?.hidden === true
  })`);
  check(live.provider === 'ambient', 'a ready server keeps the saved server choice', live.provider);
  check(live.model === 'llama3.2', 'the server model is shown', live.model);
  check(/Server AI/.test(live.status), 'the status names the server AI', live.status);
  check(/Server AI is ready/.test(live.heading) && live.detectHidden && live.connectHidden, 'the server view shows no local setup controls');
  clearInterval(statusPump);
  statusPump = null;
  await session.page('Fetch.disable');

  const errors = session.consoleErrors();
  check(errors.length === 0, 'no console error', errors.join(' | '));
} finally {
  if (statusPump) clearInterval(statusPump);
  await session.close();
}

await mkdir('.cache/qa', {recursive: true});
await writeFile('.cache/qa/free-ai.json', JSON.stringify({checkedAt: new Date().toISOString(), results}, null, 2) + '\n');
console.log(`Checks: ${results.filter(row => row.ok).length}/${results.length} passed`);
console.log('Evidence: .cache/qa/free-ai.json');
