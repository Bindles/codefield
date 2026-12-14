// AI02: a fresh browser opens the coach on the free keyless model.
//
// The check clears saved AI settings, opens the coach, and reads the selected
// provider, model, status and Include code state. It does not send a model
// request; the fallback policy is covered by tests/ai-fallback.test.js.
//
// Run: node tools/free-ai-check.mjs [http://127.0.0.1:8765]
// Evidence: .cache/qa/free-ai.json

import {mkdir, writeFile} from 'node:fs/promises';
import {openBrowser} from './lib/browser-session.mjs';

const BASE = (process.argv[2] || process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const results = [];

function check(ok, label, detail = '') {
  results.push({ok, label, detail});
  console.log((ok ? '  ✓ ' : '  ✗ ') + label + (detail ? ' · ' + detail : ''));
  if (!ok) throw new Error(label);
}

const session = await openBrowser({url: BASE + '/app/', width: 1280, height: 900});
try {
  await session.evaluate(`localStorage.removeItem('codefield.ai.settings.v1'); sessionStorage.clear(); true`);
  await session.goto(BASE + '/app/');
  await session.waitFor(`Boolean(document.querySelector('#coach-toggle'))`);
  await session.evaluate(`document.querySelector('#coach-toggle').click(); true`);
  await session.waitFor(`document.querySelector('#coach')?.classList.contains('open')`, {attempts: 150});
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
  check(state.model === 'openai-fast', 'the free model is openai-fast', state.model);
  check(/Free public AI/.test(state.status), 'the status names the free public model', state.status);
  check(/rate-limited/.test(state.status), 'the status names the public rate limit', state.status);
  check(state.includeCode === false, 'source code sharing starts off');
  check(state.chatVisible, 'the coach opens on the conversation, not a setup form');

  // Block the public endpoint, then ask. The answer must come from the offline
  // coach and the selected provider must stay free for the next question.
  await session.page('Network.setBlockedURLs', {urls: ['*text.pollinations.ai*']});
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

  const errors = session.consoleErrors();
  check(errors.length === 0, 'no console error', errors.join(' | '));
} finally {
  await session.close();
}

await mkdir('.cache/qa', {recursive: true});
await writeFile('.cache/qa/free-ai.json', JSON.stringify({checkedAt: new Date().toISOString(), results}, null, 2) + '\n');
console.log(`Checks: ${results.filter(row => row.ok).length}/${results.length} passed`);
console.log('Evidence: .cache/qa/free-ai.json');
