// The first visit shows a small "Free AI ready" hint in the header.
//
// The check clears saved state and blocks the server status endpoint, so the
// free public model is the default. It proves the hint is visible in the header
// and does not overlap the editor. It then opens the coach from the hint and
// reloads to prove the dismissal survives. A second pass hides the hint with
// the close button, and a saved choice keeps the hint away.
//
// Run: node tools/free-ai-nudge-check.mjs [http://127.0.0.1:8765]
// Evidence: .cache/qa/free-ai-nudge.json

import {mkdir, writeFile} from 'node:fs/promises';
import {openBrowser, sleep} from './lib/browser-session.mjs';

const BASE = (process.argv[2] || process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const results = [];
let statusPump = null;

function check(ok, label, detail = '') {
  results.push({ok, label, detail});
  console.log((ok ? '  ✓ ' : '  ✗ ') + label + (detail ? ' · ' + detail : ''));
  if (!ok) throw new Error(label);
}

const session = await openBrowser({url: BASE + '/app/', width: 1280, height: 900});
try {
  await session.page('Network.setBlockedURLs', {urls: ['*text.pollinations.ai*', '*/api/ai/status*']});
  await session.evaluate(`(() => {
    localStorage.removeItem('codefield.ai.settings.v1');
    localStorage.removeItem('codefield.ai.connection');
    localStorage.removeItem('codefield.ai.nudge.free.v1');
    sessionStorage.clear();
    return true;
  })()`);
  await session.goto(BASE + '/app/');
  await session.waitFor(`Boolean(document.querySelector('.free-ai-nudge'))`, {attempts: 250});

  const first = await session.evaluate(`(() => {
    const nudge = document.querySelector('.free-ai-nudge');
    const header = document.querySelector('body > header');
    const editor = document.querySelector('.editor-panel, .practice-display, .learn-workbench, #editor');
    const box = node => node ? node.getBoundingClientRect() : null;
    const n = box(nudge), e = box(editor);
    return {
      text: nudge?.textContent || '',
      inHeader: Boolean(nudge && header && header.contains(nudge)),
      visible: Boolean(n?.width && n?.height) && n.top >= 0 && n.right <= innerWidth,
      editor: Boolean(e),
      overlaps: Boolean(n && e && n.left < e.right && n.right > e.left && n.top < e.bottom && n.bottom > e.top),
      coachClosed: document.querySelector('#coach')?.classList.contains('open') !== true
    };
  })()`);
  check(/Free AI ready/.test(first.text), 'a first visit shows the free AI nudge', first.text.trim());
  check(first.inHeader, 'the nudge sits in the header');
  check(first.visible, 'the nudge is visible inside the viewport');
  check(first.editor && !first.overlaps, 'the nudge does not cover the editor');
  check(first.coachClosed, 'the coach starts closed');

  await session.evaluate(`document.querySelector('.free-ai-nudge-open').click(); true`);
  await session.waitFor(`document.querySelector('#coach')?.classList.contains('open') === true`, {attempts: 400});
  await session.waitFor(`!document.querySelector('.free-ai-nudge')`, {attempts: 50});
  const opened = await session.evaluate(`({
    provider: document.querySelector('#coach-provider')?.value || '',
    status: document.querySelector('#coach-status')?.textContent || '',
    dismissed: localStorage.getItem('codefield.ai.nudge.free.v1')
  })`);
  check(opened.provider === 'free', 'the nudge opens the free coach', opened.provider);
  check(/Free public AI/.test(opened.status), 'the opened coach names the free model', opened.status);
  check(opened.dismissed === '1', 'opening the nudge remembers the dismissal');
  check(await session.evaluate(`!document.querySelector('.free-ai-nudge')`), 'the nudge leaves after it opens the coach');

  // A saved setting must not be the reason the nudge stays away on reload.
  await session.evaluate(`localStorage.removeItem('codefield.ai.settings.v1'); true`);
  await session.goto(BASE + '/app/');
  await sleep(900);
  check(await session.evaluate(`!document.querySelector('.free-ai-nudge')`), 'the dismissal survives a reload');

  // Clear only the dismissal, then hide the nudge with its close button.
  await session.evaluate(`localStorage.removeItem('codefield.ai.nudge.free.v1'); true`);
  await session.goto(BASE + '/app/');
  await session.waitFor(`Boolean(document.querySelector('.free-ai-nudge'))`, {attempts: 250});
  await session.evaluate(`document.querySelector('.free-ai-nudge-dismiss').click(); true`);
  const closed = await session.evaluate(`({
    gone: !document.querySelector('.free-ai-nudge'),
    dismissed: localStorage.getItem('codefield.ai.nudge.free.v1'),
    coachClosed: document.querySelector('#coach')?.classList.contains('open') !== true
  })`);
  check(closed.gone, 'the close button hides the nudge');
  check(closed.dismissed === '1', 'the close button remembers the dismissal');
  check(closed.coachClosed, 'the close button does not open the coach');

  await session.evaluate(`localStorage.removeItem('codefield.ai.settings.v1'); true`);
  await session.goto(BASE + '/app/');
  await sleep(900);
  check(await session.evaluate(`!document.querySelector('.free-ai-nudge')`), 'the close dismissal survives a reload');

  // A learner who already saved a choice does not need the first-visit hint.
  await session.evaluate(`(() => {
    localStorage.removeItem('codefield.ai.nudge.free.v1');
    localStorage.setItem('codefield.ai.settings.v1', JSON.stringify({
      provider: 'gemini', model: 'gemini-2.0-flash', baseUrl: '', level: 'guided',
      includeCode: false, think: false, offlinePinned: false
    }));
    return true;
  })()`);
  await session.goto(BASE + '/app/');
  await sleep(900);
  check(await session.evaluate(`!document.querySelector('.free-ai-nudge')`), 'a saved choice keeps the nudge away');

  // Phone layout: the header wraps, but the chip must stay inside it and keep
  // clear of the editor.
  await session.evaluate(`localStorage.removeItem('codefield.ai.settings.v1'); localStorage.removeItem('codefield.ai.nudge.free.v1'); true`);
  await session.page('Emulation.setDeviceMetricsOverride', {width: 390, height: 844, deviceScaleFactor: 1, mobile: false});
  await session.goto(BASE + '/app/');
  await session.waitFor(`Boolean(document.querySelector('.free-ai-nudge'))`, {attempts: 250});
  const phone = await session.evaluate(`(() => {
    const nudge = document.querySelector('.free-ai-nudge');
    const editor = document.querySelector('.editor-panel, .practice-display, .learn-workbench, #editor');
    const box = node => node ? node.getBoundingClientRect() : null;
    const n = box(nudge), e = box(editor);
    return {
      inside: Boolean(n) && n.left >= 0 && n.right <= innerWidth && n.bottom <= innerHeight,
      inHeader: Boolean(nudge && document.querySelector('body > header')?.contains(nudge)),
      editor: Boolean(e),
      overlaps: Boolean(n && e && n.left < e.right && n.right > e.left && n.top < e.bottom && n.bottom > e.top),
      targets: [box(nudge?.querySelector('.free-ai-nudge-open')), box(nudge?.querySelector('.free-ai-nudge-dismiss'))]
        .every(b => b && b.width >= 24 && b.height >= 24)
    };
  })()`);
  check(phone.inside && phone.inHeader, 'the nudge fits the header at 390 px');
  check(phone.editor && !phone.overlaps, 'the nudge keeps clear of the editor at 390 px');
  check(phone.targets, 'both nudge buttons are at least 24 px');

  // A ready server hides the chip, and the coach still opens on that server.
  await session.page('Emulation.setDeviceMetricsOverride', {width: 1280, height: 900, deviceScaleFactor: 1, mobile: false});
  await session.page('Network.setBlockedURLs', {urls: ['*text.pollinations.ai*']});
  await session.page('Fetch.enable', {patterns: [{urlPattern: '*/api/ai/status*', requestStage: 'Request'}]});
  const readyStatus = {ok: true, ready: true, provider: 'ollama', label: 'Llama 3.2', model: 'llama3.2', tasks: [], cache: {entries: 0, ttlSeconds: 0}, hint: 'Server AI is ready.'};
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
  await session.evaluate(`localStorage.removeItem('codefield.ai.settings.v1'); localStorage.removeItem('codefield.ai.connection'); localStorage.removeItem('codefield.ai.nudge.free.v1'); true`);
  await session.goto(BASE + '/app/');
  await session.waitFor(`Boolean(window.codefieldCoach)`, {attempts: 200});
  await sleep(800);
  check(await session.evaluate(`!document.querySelector('.free-ai-nudge')`), 'a ready server hides the nudge');
  await session.evaluate(`document.querySelector('#coach-toggle').click(); true`);
  await session.waitFor(`document.querySelector('#coach-provider')?.value === 'ambient'`, {attempts: 400});
  const server = await session.evaluate(`({
    provider: document.querySelector('#coach-provider')?.value || '',
    model: document.querySelector('#coach-model')?.value || ''
  })`);
  check(server.provider === 'ambient' && server.model === 'llama3.2', 'the coach opens on the ready server', server.provider + ' · ' + server.model);
  clearInterval(statusPump);
  statusPump = null;
  await session.page('Fetch.disable');

  // Offline: no chip and no promise of free online AI.
  const offline = await session.page('Page.addScriptToEvaluateOnNewDocument', {
    source: "Object.defineProperty(Navigator.prototype, 'onLine', {get: () => false, configurable: true});"
  });
  try {
    await session.evaluate(`localStorage.removeItem('codefield.ai.settings.v1'); localStorage.removeItem('codefield.ai.nudge.free.v1'); true`);
    await session.goto(BASE + '/app/');
    await session.waitFor(`Boolean(window.codefieldCoach)`, {attempts: 200});
    await sleep(800);
    check(await session.evaluate(`!document.querySelector('.free-ai-nudge')`), 'an offline visit hides the nudge');
  } finally {
    await session.page('Page.removeScriptToEvaluateOnNewDocument', {identifier: offline.identifier});
  }

  // The coach toggle also removes the chip and remembers the dismissal.
  await session.page('Network.setBlockedURLs', {urls: ['*text.pollinations.ai*', '*/api/ai/status*']});
  await session.evaluate(`localStorage.removeItem('codefield.ai.settings.v1'); localStorage.removeItem('codefield.ai.nudge.free.v1'); true`);
  await session.goto(BASE + '/app/');
  await session.waitFor(`Boolean(document.querySelector('.free-ai-nudge'))`, {attempts: 250});
  await session.evaluate(`document.querySelector('#coach-toggle').click(); true`);
  await session.waitFor(`!document.querySelector('.free-ai-nudge')`, {attempts: 50});
  const viaToggle = await session.evaluate(`({
    gone: !document.querySelector('.free-ai-nudge'),
    dismissed: localStorage.getItem('codefield.ai.nudge.free.v1')
  })`);
  check(viaToggle.gone && viaToggle.dismissed === '1', 'the coach toggle removes the chip and remembers it');
  await session.waitFor(`document.querySelector('#coach')?.classList.contains('open') === true`, {attempts: 400});

  const errors = session.consoleErrors();
  check(errors.length === 0, 'no console error', errors.join(' | '));
} finally {
  if (statusPump) clearInterval(statusPump);
  await session.close();
}

await mkdir('.cache/qa', {recursive: true});
await writeFile('.cache/qa/free-ai-nudge.json', JSON.stringify({checkedAt: new Date().toISOString(), results}, null, 2) + '\n');
console.log(`Checks: ${results.filter(row => row.ok).length}/${results.length} passed`);
console.log('Evidence: .cache/qa/free-ai-nudge.json');
