// Book Studio AI guide: free by default, cost shown, local fallback.
//
// The check opens Book Studio on a fresh profile and stubs only the public
// free endpoint and the local server status endpoint. It starts with no server
// model, so free public AI is the default. It imports a small Markdown book in
// guided mode, saves it, asks the reader free questions, forces a rate limit,
// then checks a failed rebuild, the explicit providers, a ready server model
// and a standard import whose server goes away before Build.
//
// It proves the free guide is built, adds practice, leaves the book text
// unchanged, that every excerpt request is preceded by a cost line for the
// same builder, that free requests carry no key or cookie header, and that a
// failed rebuild keeps a saved agent guide.
//
// Run: node tools/book-ai-check.mjs [http://127.0.0.1:8765]
// Evidence: .cache/qa/book-ai.json

import {mkdir, writeFile} from 'node:fs/promises';
import {openBrowser} from './lib/browser-session.mjs';
import {FREE_ONLINE_MODEL, FREE_ONLINE_ROUTES} from '../app/free-ai.js';

const BASE = (process.argv[2] || process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const results = [];
let pump = null;
const FREE_HOSTS = FREE_ONLINE_ROUTES.map(route => new URL(route.baseUrl).hostname);
const FREE_ATTEMPTS = FREE_ONLINE_ROUTES.length;
const isFreeUrl = url => { try { return FREE_HOSTS.includes(new URL(url).hostname); } catch { return false; } };

function check(ok, label, detail = '') {
  results.push({ok, label, detail});
  console.log((ok ? '  ✓ ' : '  ✗ ') + label + (detail ? ' · ' + detail : ''));
  if (!ok) throw new Error(label);
}

const bookText = [
  '# A Small Ruby Book',
  '',
  '# Chapter 1: First Steps',
  '',
  'A program is a list of instructions. Ruby runs them from top to bottom.',
  '',
  '```ruby',
  'puts 2 + 2',
  '```',
  '',
  '# Chapter 2: Names and Values',
  '',
  'A variable is a name for a value.',
  '',
  '```ruby',
  'name = "Ada"',
  'puts name',
  '```'
].join('\n');

const guideOverview = 'A short guided path through two Ruby chapters.';

const session = await openBrowser({url: BASE + '/app/book-studio.html', width: 1280, height: 900});
try {
  await session.evaluate(`localStorage.clear(); sessionStorage.clear(); true`);
  await session.goto(BASE + '/app/book-studio.html');

  // Stub only the free public routes and the local server status endpoint.
  await session.page('Fetch.enable', {patterns: [
    ...FREE_HOSTS.map(host => ({urlPattern: `https://${host}/*`, requestStage: 'Request'})),
    {urlPattern: '*/api/ai/status*', requestStage: 'Request'}
  ]});
  let freeMode = 'ok';
  let statusMode = 'down';
  const freeRequests = [];
  const statusRequests = [];
  const handled = new Set();
  pump = setInterval(() => {
    for (const event of session.events) {
      if (event.method !== 'Fetch.requestPaused') continue;
      const {requestId, request} = event.params;
      if (handled.has(requestId)) continue;
      handled.add(requestId);
      if (request.url.includes('/api/ai/status')) {
        statusRequests.push(request.url);
        const ready = statusMode === 'ready';
        const status = ready
          ? {ok: true, ready: true, provider: 'server', model: 'probe-server-model', label: 'Server model', hint: ''}
          : {ok: true, ready: false, provider: '', model: '', label: '', hint: 'No model is ready.'};
        session.page('Fetch.fulfillRequest', {
          requestId, responseCode: 200,
          responseHeaders: [{name: 'Content-Type', value: 'application/json'}],
          body: Buffer.from(JSON.stringify(status)).toString('base64')
        }).catch(() => {});
        continue;
      }
      if (!isFreeUrl(request.url)) {
        session.page('Fetch.continueRequest', {requestId}).catch(() => {});
        continue;
      }
      const cors = {name: 'Access-Control-Allow-Origin', value: '*'};
      if (request.method === 'OPTIONS') {
        session.page('Fetch.fulfillRequest', {
          requestId, responseCode: 204,
          responseHeaders: [cors, {name: 'Access-Control-Allow-Methods', value: 'POST, OPTIONS'}, {name: 'Access-Control-Allow-Headers', value: 'content-type'}]
        }).catch(() => {});
        continue;
      }
      let body = null;
      try { body = JSON.parse(request.postData || '{}'); } catch {}
      freeRequests.push({url: request.url, body, headers: request.headers || {}, ok: freeMode !== 'error'});
      if (freeMode === 'error') {
        session.page('Fetch.fulfillRequest', {
          requestId, responseCode: 429,
          responseHeaders: [cors, {name: 'Content-Type', value: 'application/json'}],
          body: Buffer.from(JSON.stringify({error: {message: 'Rate limit reached'}})).toString('base64')
        }).catch(() => {});
        continue;
      }
      const system = body?.messages?.find(message => message.role === 'system')?.content || '';
      const user = body?.messages?.find(message => message.role === 'user')?.content || '';
      let content;
      if (/Respond only with JSON/i.test(system)) {
        const ids = [...user.matchAll(/^- ([^\s|]+) \|/gm)].map(match => match[1]);
        const chapters = (ids.length ? ids : ['chapter-1', 'chapter-2']).map((id, index) => ({
          chapterId: id,
          focus: `Focus for unit ${index + 1}.`,
          objectives: [`Objective ${index + 1}a.`, `Objective ${index + 1}b.`],
          question: `Practice question for unit ${index + 1}?`,
          answer: `Answer for unit ${index + 1}.`
        }));
        content = JSON.stringify({
          overview: guideOverview,
          promise: 'You can explain the book.',
          level: 'guided',
          goals: ['Goal one.', 'Goal two.'],
          chapters,
          nextSteps: ['Next step one.']
        });
      } else {
        content = 'A variable is a name for a value. Change 2 + 2 to 2 + 3 and predict 5.';
      }
      session.page('Fetch.fulfillRequest', {
        requestId, responseCode: 200,
        responseHeaders: [cors, {name: 'Content-Type', value: 'application/json'}],
        body: Buffer.from(JSON.stringify({choices: [{message: {content}}]})).toString('base64')
      }).catch(() => {});
    }
  }, 25);

  await session.waitFor(`Boolean(document.querySelector('#book-import-open'))`, {attempts: 200});
  await session.evaluate(`document.querySelector('#book-import-open').click(); true`);
  await session.waitFor(`document.querySelector('#book-import-view')?.hidden === false`, {attempts: 100});
  await session.waitFor(`document.querySelector('#book-ai-nudge')?.hidden === false`, {attempts: 250});

  const nudge = await session.evaluate(`({
    title: document.querySelector('#book-ai-nudge-title')?.textContent || '',
    text: document.querySelector('#book-ai-nudge-text')?.textContent || '',
    provider: document.querySelector('#book-provider')?.value || '',
    note: document.querySelector('#book-provider-note')?.textContent || '',
    standard: document.querySelector('[data-import-mode="standard"]')?.getAttribute('aria-pressed') === 'true'
  })`);
  check(/Free AI is ready/.test(nudge.title), 'the book import shows the free AI nudge', nudge.title);
  check(/public, rate-limited/i.test(nudge.text), 'the nudge names the public rate limit', nudge.text);
  check(nudge.provider === 'free', 'the guide builder defaults to free public AI', nudge.provider);
  check(/free public AI/i.test(nudge.note) && /No key/.test(nudge.note), 'the provider note names the free default', nudge.note);
  check(nudge.standard, 'standard import stays the starting mode');

  await session.evaluate(`document.querySelector('#book-ai-nudge-use').click(); true`);
  await session.waitFor(`document.querySelector('[data-import-mode="guided"]')?.getAttribute('aria-pressed') === 'true'`, {attempts: 50});
  await session.waitFor(`/free public AI/.test(document.querySelector('#book-import-mode-note')?.textContent || '')`, {attempts: 150});
  const guided = await session.evaluate(`({
    nudgeHidden: document.querySelector('#book-ai-nudge')?.hidden === true,
    note: document.querySelector('#book-import-mode-note')?.textContent || ''
  })`);
  check(guided.nudgeHidden, 'the nudge leaves after it enables the AI guide');
  check(/free public AI \(public and rate-limited\)/.test(guided.note), 'the guided mode names the public cost', guided.note);

  const dropped = await session.evaluate(`(() => {
    const transfer = new DataTransfer();
    transfer.items.add(new File([${JSON.stringify(bookText)}], 'a-small-ruby-book.md', {type: 'text/markdown'}));
    const input = document.querySelector('#book-file');
    input.files = transfer.files;
    input.dispatchEvent(new Event('change', {bubbles: true}));
    return Boolean(input.files?.length);
  })()`);
  check(dropped === true, 'the sample Markdown book is handed to the importer');
  await session.waitFor(`document.querySelector('#book-review')?.hidden === false`, {attempts: 200});
  await session.waitFor(`document.querySelector('#book-agent-badge')?.textContent === 'Agent guide'`, {attempts: 300});
  await session.waitFor(`document.querySelector('#book-agent-cost')?.hidden === false`, {attempts: 150});

  const review = await session.evaluate(`({
    cost: document.querySelector('#book-agent-cost')?.textContent || '',
    badge: document.querySelector('#book-agent-badge')?.textContent || '',
    status: document.querySelector('#book-agent-status')?.textContent || '',
    plan: document.querySelector('#book-agent-plan')?.hidden === false ? document.querySelector('#book-agent-plan')?.textContent || '' : '',
    planChapters: document.querySelectorAll('#book-agent-plan details').length,
    prose: document.querySelector('#book-review-list')?.textContent || '',
    stats: [...document.querySelectorAll('.book-review-stat')].map(node => ({label: node.querySelector('span')?.textContent || '', value: node.querySelector('strong')?.textContent || ''}))
  })`);
  check(/Free public AI/.test(review.cost) && /rate-limited/.test(review.cost), 'the guided review shows the free public cost', review.cost);
  check(review.badge === 'Agent guide', 'the free model builds an agent guide', review.badge);
  check(new RegExp(`Free public guide ready from ${FREE_ONLINE_MODEL}`).test(review.status), 'the status names the free model', review.status);
  check(review.plan.includes(guideOverview), 'the plan shows the free guide overview');
  check(review.planChapters === 2, 'the plan has one entry per chapter', String(review.planChapters));
  check(/A program is a list of instructions/.test(review.prose), 'the extracted book text stays unchanged');
  const exercises = review.stats.find(row => row.label === 'exercises');
  check(exercises?.value === '2', 'the guide adds practice to chapters without an exercise', exercises?.value || '');

  const guideItem = freeRequests.find(item => /Respond only with JSON/i.test(item.body?.messages?.[0]?.content || ''));
  const guideRequest = guideItem?.body;
  const evidence = guideRequest?.messages?.find(message => message.role === 'user')?.content || '';
  check(Boolean(guideRequest), 'the guide request goes to the free public model');
  check(/chapter-1/.test(evidence) && /chapter-2/.test(evidence) && /Listing|puts 2 \+ 2/.test(evidence), 'the free request carries the bounded chapter evidence');
  check(freeRequests.every(item => !Object.keys(item.headers || {}).some(name => /^(authorization|cookie)$/i.test(name))), 'free requests carry no key or cookie header', Object.keys(guideItem?.headers || {}).join(', '));
  check(freeRequests.every(item => Object.keys(item.body || {}).sort().join(',') === 'messages,model,stream'), 'free requests carry only the model, messages and stream fields');
  check(statusRequests.length === 0, 'the free default needs no server status request', String(statusRequests.length));

  // Save and open the guide in the reader.
  await session.evaluate(`(() => {
    const ack = document.querySelector('#book-review-ack');
    ack.checked = true;
    ack.dispatchEvent(new Event('change', {bubbles: true}));
    document.querySelector('#book-save-import').click();
    return true;
  })()`);
  await session.waitFor(`document.querySelector('#book-reader-view')?.hidden === false`, {attempts: 300});
  await session.waitFor(`document.querySelector('#book-guide-open')?.hidden === false`, {attempts: 200});
  const reader = await session.evaluate(`({ text: document.querySelector('#book-chapter')?.textContent || '' })`);
  check(/A program is a list of instructions/.test(reader.text), 'the saved book keeps its original text');

  await session.evaluate(`document.querySelector('#book-guide-open').click(); true`);
  await session.waitFor(`document.querySelector('#book-guide-dialog')?.open === true`, {attempts: 100});
  await session.waitFor(`/Free public AI ready/.test(document.querySelector('#book-guide-ai-status')?.textContent || '')`, {attempts: 200});
  const dialog = await session.evaluate(`({
    source: document.querySelector('#book-guide-source')?.textContent || '',
    overview: document.querySelector('#book-guide-overview')?.textContent || '',
    status: document.querySelector('#book-guide-ai-status')?.textContent || ''
  })`);
  check(dialog.source.includes(FREE_ONLINE_MODEL), 'the saved guide names the free model', dialog.source);
  check(dialog.overview.includes(guideOverview), 'the saved guide opens beside the book');
  check(/public services rotate automatically/.test(dialog.status), 'the reader names the free public rotation', dialog.status);

  await session.evaluate(`document.querySelector('[data-guide-action="explain"]').click(); true`);
  await session.waitFor(`/Answer from .*free public AI|did not answer/.test(document.querySelector('#book-guide-ai-status')?.textContent || '')`, {attempts: 200});
  const explained = await session.evaluate(`({
    text: document.querySelector('#book-guide-response')?.textContent || '',
    status: document.querySelector('#book-guide-ai-status')?.textContent || ''
  })`);
  check(new RegExp(`Answer from ${FREE_ONLINE_MODEL} \\(free public AI\\)`).test(explained.status), 'the guide answers with free public AI', explained.status);
  check(/A variable is a name for a value/.test(explained.text), 'the guide shows the free answer', explained.text.slice(0, 80));

  freeMode = 'error';
  await session.evaluate(`document.querySelector('[data-guide-action="quiz"]').click(); true`);
  await session.waitFor(`/Free public AI did not answer/.test(document.querySelector('#book-guide-ai-status')?.textContent || '')`, {attempts: 200});
  const fallback = await session.evaluate(`({
    text: document.querySelector('#book-guide-response')?.textContent || '',
    status: document.querySelector('#book-guide-ai-status')?.textContent || ''
  })`);
  check(/Check yourself/.test(fallback.text), 'a failed free request falls back to the saved plan');
  check(/Rate limit reached|429/i.test(fallback.status), 'the fallback status names the failure', fallback.status);
  check(freeRequests.filter(item => item.ok).length === 2 && freeRequests.filter(item => !item.ok).length === FREE_ATTEMPTS, 'the free model answered the guide and Explain, then a rate limit tried every free route', String(freeRequests.length));

  // A failed rebuild must not replace a saved agent guide with the local one.
  const beforeRebuild = await session.evaluate(`({
    source: document.querySelector('#book-guide-source')?.textContent || '',
    overview: document.querySelector('#book-guide-overview')?.textContent || ''
  })`);
  await session.evaluate(`document.querySelector('#book-guide-rebuild').click(); true`);
  await session.waitFor(`/saved agent guide was kept/.test(document.querySelector('#book-guide-ai-status')?.textContent || '') && document.querySelector('#book-guide-rebuild')?.disabled !== true`, {attempts: 200});
  const kept = await session.evaluate(`({
    source: document.querySelector('#book-guide-source')?.textContent || '',
    overview: document.querySelector('#book-guide-overview')?.textContent || '',
    status: document.querySelector('#book-guide-ai-status')?.textContent || ''
  })`);
  check(/Free public AI could not finish/.test(kept.status) && /429|Rate limit/i.test(kept.status), 'a failed free rebuild reports the failure and keeps the saved guide', kept.status);
  check(kept.source === beforeRebuild.source && kept.overview === beforeRebuild.overview, 'the saved agent guide text is unchanged after a failed rebuild');
  check(freeRequests.filter(item => !item.ok).length === 2 * FREE_ATTEMPTS, 'the failed rebuild rotated through every free route once', String(freeRequests.length));

  // Close the guide, return to the library, and check the provider notes.
  await session.evaluate(`(() => {
    document.querySelector('#book-guide-dialog [data-book-dialog-close]')?.click();
    document.querySelector('#book-reader-back')?.click();
    return true;
  })()`);
  await session.waitFor(`document.querySelector('#book-library-view')?.hidden === false`, {attempts: 100});
  await session.evaluate(`document.querySelector('#book-import-open').click(); true`);
  await session.waitFor(`document.querySelector('#book-import-view')?.hidden === false`, {attempts: 100});
  await session.evaluate(`(() => {
    const select = document.querySelector('#book-provider');
    select.value = 'local';
    select.dispatchEvent(new Event('change', {bubbles: true}));
    return true;
  })()`);
  await session.waitFor(`document.querySelector('#book-ai-nudge')?.hidden === true`, {attempts: 100});
  const local = await session.evaluate(`({ note: document.querySelector('#book-provider-note')?.textContent || '' })`);
  check(/No excerpts are sent/.test(local.note), 'the local guide names its privacy', local.note);

  await session.evaluate(`(() => {
    const select = document.querySelector('#book-provider');
    select.value = 'gemini';
    select.dispatchEvent(new Event('change', {bubbles: true}));
    return true;
  })()`);
  const gemini = await session.evaluate(`({
    keyVisible: document.querySelector('#book-key-label')?.hidden === false,
    note: document.querySelector('#book-provider-note')?.textContent || ''
  })`);
  check(gemini.keyVisible && /Google/.test(gemini.note), 'Gemini shows its key field and recipient', gemini.note);

  // A ready server is named; when it goes away, Auto must show the free cost
  // before a standard-import Build sends excerpts to free public AI.
  statusMode = 'ready';
  await session.evaluate(`(() => {
    const select = document.querySelector('#book-provider');
    select.value = 'auto';
    select.dispatchEvent(new Event('change', {bubbles: true}));
    return true;
  })()`);
  await session.waitFor(`document.querySelector('#book-ai-nudge')?.hidden === false && /Server AI is ready/.test(document.querySelector('#book-ai-nudge-title')?.textContent || '')`, {attempts: 200});
  check(statusRequests.length > 0, 'Auto checks the server status fresh', String(statusRequests.length));
  const readyTitle = await session.evaluate(`document.querySelector('#book-ai-nudge-title')?.textContent || ''`);
  check(/Server AI is ready · probe-server-model/.test(readyTitle), 'a ready server model is named in the nudge', readyTitle);

  statusMode = 'down';
  freeMode = 'ok';
  const standardBook = [
    '# Chapter 1: One More Step',
    '',
    'A loop repeats work until a condition is met.',
    '',
    '```ruby',
    '3.times { puts "hi" }',
    '```'
  ].join('\n');
  await session.evaluate(`(() => {
    const transfer = new DataTransfer();
    transfer.items.add(new File([${JSON.stringify(standardBook)}], 'standard-sample.md', {type: 'text/markdown'}));
    const input = document.querySelector('#book-file');
    input.files = transfer.files;
    input.dispatchEvent(new Event('change', {bubbles: true}));
    return true;
  })()`);
  await session.waitFor(`document.querySelector('#book-agent-badge')?.textContent === 'Not built' && document.querySelector('#book-review')?.hidden === false`, {attempts: 200});
  await session.waitFor(`document.querySelector('#book-agent-cost')?.hidden === false && /Free public AI/.test(document.querySelector('#book-agent-cost')?.textContent || '')`, {attempts: 250});
  const standardReview = await session.evaluate(`({
    cost: document.querySelector('#book-agent-cost')?.textContent || '',
    nudgeHidden: document.querySelector('#book-ai-nudge')?.hidden === true,
    prose: document.querySelector('#book-review-list')?.textContent || ''
  })`);
  check(/Free public AI/.test(standardReview.cost) && /rate-limited/.test(standardReview.cost), 'after the server goes away the review names free AI and its cost', standardReview.cost);
  check(standardReview.nudgeHidden, 'the nudge leaves once a review is open');
  check(/A loop repeats work/.test(standardReview.prose), 'the standard import keeps the book text');
  check(freeRequests.length === 2 + 2 * FREE_ATTEMPTS, 'no excerpt request is sent before Build is clicked', String(freeRequests.length));

  await session.evaluate(`document.querySelector('#book-agent-build').click(); true`);
  await session.waitFor(`document.querySelector('#book-agent-badge')?.textContent === 'Agent guide'`, {attempts: 300});
  const standardBuilt = await session.evaluate(`({
    status: document.querySelector('#book-agent-status')?.textContent || '',
    cost: document.querySelector('#book-agent-cost')?.textContent || '',
    costVisible: document.querySelector('#book-agent-cost')?.hidden === false,
    plan: document.querySelector('#book-agent-plan')?.textContent || ''
  })`);
  check(new RegExp(`Free public guide ready from ${FREE_ONLINE_MODEL}`).test(standardBuilt.status), 'Build study guide uses free public AI without a key', standardBuilt.status);
  check(standardBuilt.costVisible && /Free public AI/.test(standardBuilt.cost), 'the rebuild cost stays visible beside the guide');
  check(standardBuilt.plan.includes(guideOverview), 'the standard review gets the free guide plan');
  check(freeRequests.filter(item => item.ok).length === 3, 'the free model handled the guide, Explain and the standard build', String(freeRequests.length));

  const errors = session.consoleErrors();
  check(errors.length === 0, 'no console error', errors.join(' | '));
} finally {
  if (pump) clearInterval(pump);
  await session.close();
}

await mkdir('.cache/qa', {recursive: true});
await writeFile('.cache/qa/book-ai.json', JSON.stringify({checkedAt: new Date().toISOString(), results}, null, 2) + '\n');
console.log(`Checks: ${results.filter(row => row.ok).length}/${results.length} passed`);
console.log('Evidence: .cache/qa/book-ai.json');
