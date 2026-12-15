// Usage: node tools/ai-run-chat-check.mjs http://127.0.0.1:8765
// Focused browser check for AW08 chat work card:
// - flag off: AI Chat answer is unchanged, no card DOM, no card stylesheet or
//   card module request, and no external/failed/console errors;
// - flag on (?aiwork=1): a real offline answer in app/ shows a compact card
//   before the answer with Request, Route, Answer and Finish, then collapses;
//   Show work mounts the run view; the answer text is identical to flag off;
// - streaming stage probe: Request -> Route -> First delta -> Finish, with no
//   fake steps on failure or stop; fallback shows Request, Fallback, Answer,
//   Finish;
// - 320 px card layout has no horizontal overflow and a 44 px toggle.
import {openBrowser} from './lib/browser-session.mjs';

const base = (process.argv[2] || 'http://127.0.0.1:8765').replace(/\/+$/, '');
const baseOrigin = new URL(base).origin;
const session = await openBrowser({url: base + '/app/', settleMs: 200});
const problems = [];
const offlineSettings = {provider: 'offline', model: 'offline', baseUrl: '', level: 'guided', includeCode: false, think: false, offlinePinned: true};
const question = 'What is a variable?';

async function openCoach() {
  await session.waitFor(`Boolean(document.querySelector('#coach-toggle'))`, {attempts: 200, interval: 100});
  await session.evaluate(`document.querySelector('#coach-toggle').click(); true`);
  await session.waitFor(`document.querySelector('#coach')?.classList.contains('open')`, {attempts: 150, interval: 100});
  await session.waitFor(`document.querySelector('#coach-provider')?.value === 'offline'`, {attempts: 200, interval: 100});
}

async function askCurrent(text) {
  await session.evaluate(`(() => {
    const input = document.querySelector('#coach-input');
    input.value = ${JSON.stringify(text)};
    document.querySelector('#coach-form').requestSubmit();
    return true;
  })()`);
}

async function waitForFinal(count) {
  await session.waitFor(`document.querySelectorAll('.coach-message--assistant[data-final="1"]').length >= ${count} && document.querySelector('#coach-send') && !document.querySelector('#coach-send').disabled`, {attempts: 400, interval: 100});
}

async function lastAnswer() {
  return session.evaluate(`(() => {
    const answers = [...document.querySelectorAll('.coach-message--assistant[data-final="1"]')];
    const last = answers[answers.length - 1];
    const body = last?.querySelector('.coach-message-body');
    return {
      count: answers.length,
      raw: body?.dataset.raw || '',
      text: body?.textContent?.trim() || '',
      hasCard: Boolean(document.querySelector('.ai-run-card')),
      cardCount: document.querySelectorAll('.ai-run-card').length,
      styleLinks: document.querySelectorAll('link[data-ai-run-card-style]').length,
      resourceNames: performance.getEntriesByType('resource').map(entry => entry.name)
    };
  })()`);
}

let offPhaseRequests = [];
try {
  // Flag off baseline: offline provider, no query/saved flag.
  await session.evaluate(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem('codefield.ai.settings.v1', ${JSON.stringify(JSON.stringify(offlineSettings))}); true`);
  await session.goto(base + '/app/');
  await openCoach();
  const offStartResources = await session.evaluate(`performance.getEntriesByType('resource').map(entry => entry.name)`);
  await askCurrent(question);
  await waitForFinal(1);
  const off = await lastAnswer();
  if (off.count !== 1) problems.push(`flag off answer count ${off.count}`);
  if (off.hasCard || off.cardCount !== 0) problems.push('flag off rendered a work card');
  if (off.styleLinks !== 0) problems.push('flag off loaded the card stylesheet');
  if (!off.raw.trim()) problems.push('flag off answer is empty');
  const offAiRunResources = off.resourceNames.filter(name => /ai-run|aiwork/i.test(name));
  const offRequestsAfterAsk = session.events
    .filter(event => event.method === 'Network.requestWillBeSent')
    .map(event => event.params.request.url)
    .filter(url => /ai-run-(card|view|adapter|model)|ai-run\.css/i.test(url));
  if (offAiRunResources.length) problems.push('flag off loaded ai-run resources: ' + offAiRunResources.join(', '));
  if (offRequestsAfterAsk.length) problems.push('flag off requested ai-run assets: ' + offRequestsAfterAsk.join(', '));
  offPhaseRequests = session.events
    .filter(event => event.method === 'Network.requestWillBeSent')
    .map(event => event.params.request.url);

  // Flag on: same question, same offline provider.
  await session.goto(base + '/app/?aiwork=1');
  await openCoach();
  await askCurrent(question);
  await session.waitFor(`Boolean(document.querySelector('.ai-run-card[data-state="done"]')) && document.querySelector('#coach-send') && !document.querySelector('#coach-send').disabled`, {attempts: 400, interval: 100});
  const on = await session.evaluate(`(async () => {
    const cards = [...document.querySelectorAll('.ai-run-card')];
    const card = cards[cards.length - 1];
    const answers = [...document.querySelectorAll('.coach-message--assistant[data-final="1"]')];
    const last = answers[answers.length - 1];
    const body = last?.querySelector('.coach-message-body');
    const line = card?.querySelector('[data-card-line]');
    const toggle = card?.querySelector('.ai-run-card-toggle');
    const bodyEl = card?.querySelector('.ai-run-card-body');
    const follows = Boolean(card && last && (card.compareDocumentPosition(last) & Node.DOCUMENT_POSITION_FOLLOWING));
    const style = document.querySelector('link[data-ai-run-card-style]');
    const collapsed = {hidden: bodyEl?.hidden === true, expanded: toggle?.getAttribute('aria-expanded'), text: toggle?.textContent || ''};
    toggle?.click();
    await new Promise(resolve => requestAnimationFrame(() => resolve()));
    const opened = {
      hidden: bodyEl?.hidden,
      expanded: toggle?.getAttribute('aria-expanded'),
      text: toggle?.textContent || '',
      steps: [...(card?.querySelectorAll('.ai-run-step') || [])].map(row => row.textContent.replace(/\\s+/g, ' ').trim()),
      mapDisplay: card?.querySelector('.ai-run-map') ? getComputedStyle(card.querySelector('.ai-run-map')).display : 'missing',
      liveRegions: card?.querySelectorAll('[aria-live]').length || 0,
      cardStyle: card ? {borderTopStyle: getComputedStyle(card).borderTopStyle, borderTopWidth: getComputedStyle(card).borderTopWidth, backgroundColor: getComputedStyle(card).backgroundColor, color: getComputedStyle(card).color} : null,
      toggleStyle: toggle ? {borderTopStyle: getComputedStyle(toggle).borderTopStyle, backgroundColor: getComputedStyle(toggle).backgroundColor, color: getComputedStyle(toggle).color, height: Math.round(toggle.getBoundingClientRect().height * 100) / 100} : null,
      visibleResultButtons: [...(card?.querySelectorAll('.ai-run-btn-result') || [])].filter(button => button.getClientRects().length > 0).length
    };
    toggle?.click();
    await new Promise(resolve => requestAnimationFrame(() => resolve()));
    return {
      cardCount: cards.length,
      state: card?.dataset.state || '',
      line: line?.textContent || '',
      beforeAnswer: follows,
      answerCount: answers.length,
      raw: body?.dataset.raw || '',
      text: body?.textContent?.trim() || '',
      collapsed,
      opened,
      reCollapsed: {hidden: bodyEl?.hidden, expanded: toggle?.getAttribute('aria-expanded'), text: toggle?.textContent || ''},
      style: {href: style?.href || '', count: document.querySelectorAll('link[data-ai-run-card-style]').length},
      pendingCount: document.querySelectorAll('.coach-thinking').length,
      cardsInAnswer: document.querySelectorAll('.coach-message .ai-run-card').length,
      resources: performance.getEntriesByType('resource').map(entry => entry.name)
    };
  })()`);
  if (on.__error) throw new Error(on.__error);
  if (on.cardCount !== 1) problems.push(`flag on card count ${on.cardCount}`);
  if (on.state !== 'done') problems.push(`flag on card state ${on.state}`);
  if (!on.line.startsWith('Done · 4 steps · answer ready')) problems.push('flag on done line: ' + on.line);
  if (!on.beforeAnswer) problems.push('card is not before the assistant answer');
  if (on.cardsInAnswer !== 0) problems.push('card is inside an assistant message');
  if (on.pendingCount !== 0) problems.push('pending thinking block still visible');
  if (on.raw !== off.raw || on.text !== off.text) problems.push('flag on changed the assistant answer');
  if (!on.raw.trim()) problems.push('flag on answer is empty');
  if (!on.collapsed.hidden || on.collapsed.expanded !== 'false' || on.collapsed.text !== 'Show work') problems.push('card did not collapse after finish: ' + JSON.stringify(on.collapsed));
  if (on.opened.hidden !== false || on.opened.expanded !== 'true' || on.opened.text !== 'Hide work') problems.push('Show work did not open the card: ' + JSON.stringify(on.opened));
  if (on.opened.steps.length !== 4) problems.push('opened step count ' + on.opened.steps.length);
  if (!on.opened.steps.some(text => /Request/.test(text)) || !on.opened.steps.some(text => /Route/.test(text)) || !on.opened.steps.some(text => /Answer/.test(text)) || !on.opened.steps.some(text => /Finish/.test(text))) {
    problems.push('missing card steps: ' + JSON.stringify(on.opened.steps));
  }
  if (on.opened.steps.some(text => /First delta/.test(text))) problems.push('offline non-stream answer claimed a first delta');
  if (on.opened.mapDisplay !== 'none') problems.push('chat card showed the work map: ' + on.opened.mapDisplay);
  if (on.opened.liveRegions !== 1) problems.push('card view live regions: ' + on.opened.liveRegions);
  if (on.opened.cardStyle?.borderTopStyle !== 'solid' || on.opened.cardStyle?.borderTopWidth === '0px') problems.push('card border tokens/styles missing: ' + JSON.stringify(on.opened.cardStyle));
  if (on.opened.toggleStyle?.borderTopStyle !== 'solid' || on.opened.toggleStyle?.backgroundColor === 'rgba(0, 0, 0, 0)' || on.opened.toggleStyle?.height < 44) problems.push('card toggle styles missing: ' + JSON.stringify(on.opened.toggleStyle));
  if (on.opened.visibleResultButtons !== 0) problems.push('expanded card shows dead result buttons: ' + on.opened.visibleResultButtons);
  if (!on.reCollapsed.hidden || on.reCollapsed.expanded !== 'false') problems.push('Hide work did not collapse the card');
  if (on.style.count !== 1 || !on.style.href.startsWith(baseOrigin) || !on.style.href.endsWith('/ai-run.css')) problems.push('card style link: ' + JSON.stringify(on.style));
  const flagOnCss = on.resources.filter(name => /ai-run\.css/.test(name));
  const newJsResources = on.resources.filter(name => !off.resourceNames.includes(name) && /\.js(\?|$)/.test(name));
  if (!flagOnCss.length) problems.push('flag on did not load ai-run.css');
  if (!newJsResources.length) problems.push('flag on did not load a new lazy chunk for the card module');
  if (newJsResources.some(name => offPhaseRequests.includes(name))) problems.push('a card chunk was requested during the flag-off phase');

  // Streaming and terminal probes on the card controller.
  const probes = await session.evaluate(`(async () => {
    const {createChatWorkCard} = await import('/app/ai-run-card.js');
    const frame = () => new Promise(resolve => requestAnimationFrame(() => resolve()));
    const problems = [];
    const check = (ok, message) => { if (!ok) problems.push(message); };
    const host = document.createElement('div');
    host.id = 'card-probe';
    host.style.cssText = 'position:fixed;left:8px;bottom:8px;width:340px;max-width:calc(100vw - 16px);background:#0b1116;z-index:2';
    document.body.append(host);

    const stream = createChatWorkCard({log: host, title: 'Stream probe'});
    const streamCard = stream.element;
    stream.begin('Free public AI · test-model');
    await frame();
    const lineRequest = streamCard.querySelector('[data-card-line]').textContent;
    check(/Request/.test(lineRequest) && /Step 1 of 1/.test(lineRequest), 'request header: ' + lineRequest);
    stream.markRoute();
    await frame();
    const lineRoute = streamCard.querySelector('[data-card-line]').textContent;
    check(/Waiting for the first text/.test(lineRoute), 'route header: ' + lineRoute);
    stream.answerStarted('First delta', 'The model started to answer.');
    await frame();
    const lineDelta = streamCard.querySelector('[data-card-line]').textContent;
    check(/First delta/.test(lineDelta) && /Step 3 of 3/.test(lineDelta), 'delta header: ' + lineDelta);
    stream.answered();
    await frame();
    const streamDone = {
      state: streamCard.dataset.state,
      line: streamCard.querySelector('[data-card-line]').textContent,
      collapsed: streamCard.querySelector('.ai-run-card-body').hidden === true
    };
    check(streamDone.state === 'done' && streamDone.line === 'Done · 4 steps · answer ready' && streamDone.collapsed, 'stream done: ' + JSON.stringify(streamDone));
    streamCard.querySelector('.ai-run-card-toggle').click();
    await frame();
    const streamSteps = [...streamCard.querySelectorAll('.ai-run-step')].map(row => row.textContent.replace(/\\s+/g, ' ').trim());
    check(streamSteps.length === 4 && /First delta/.test(streamSteps[2] || ''), 'stream steps: ' + JSON.stringify(streamSteps));
    streamCard.remove();

    const failed = createChatWorkCard({log: host, title: 'Fail probe'});
    failed.begin('Offline coach');
    failed.failed('The request failed.');
    await frame();
    const failCard = failed.element;
    check(failCard.dataset.state === 'failed' && failCard.querySelector('[data-card-line]').textContent.startsWith('Failed · The request failed.'), 'fail header');
    check(failCard.querySelector('.ai-run-card-body').hidden === true, 'fail card not collapsed');
    failCard.querySelector('.ai-run-card-toggle').click();
    await frame();
    const failSteps = [...failCard.querySelectorAll('.ai-run-step')].map(row => row.textContent.replace(/\\s+/g, ' ').trim());
    check(failSteps.length === 1 && /Request/.test(failSteps[0]) && !failSteps.some(text => /Finish/.test(text)), 'fail steps: ' + JSON.stringify(failSteps));
    failCard.remove();

    const stopped = createChatWorkCard({log: host, title: 'Stop probe'});
    stopped.begin('Offline coach');
    stopped.markRoute();
    stopped.stopped();
    await frame();
    const stopCard = stopped.element;
    check(stopCard.dataset.state === 'stopped' && stopCard.querySelector('[data-card-line]').textContent.startsWith('Stopped'), 'stop header');
    stopCard.querySelector('.ai-run-card-toggle').click();
    await frame();
    const stopSteps = [...stopCard.querySelectorAll('.ai-run-step')].map(row => row.textContent.replace(/\\s+/g, ' ').trim());
    check(stopSteps.length === 2 && !stopSteps.some(text => /Finish/.test(text)), 'stop steps: ' + JSON.stringify(stopSteps));
    stopCard.remove();

    const fallback = createChatWorkCard({log: host, title: 'Fallback probe'});
    fallback.begin('Free public AI · test-model');
    fallback.fallback('The model request did not complete.');
    fallback.markRoute('Offline coach · free fallback');
    fallback.answerStarted('Answer', 'The offline coach answered.');
    fallback.answered();
    await frame();
    const fallbackCard = fallback.element;
    check(fallbackCard.dataset.state === 'done', 'fallback not done');
    fallbackCard.querySelector('.ai-run-card-toggle').click();
    await frame();
    const fallbackSteps = [...fallbackCard.querySelectorAll('.ai-run-step')].map(row => row.textContent.replace(/\\s+/g, ' ').trim());
    check(fallbackSteps.length === 4 && /Fallback/.test(fallbackSteps[1] || '') && /Answer/.test(fallbackSteps[2] || '') && /Finish/.test(fallbackSteps[3] || ''), 'fallback steps: ' + JSON.stringify(fallbackSteps));
    fallbackCard.remove();

    const fallbackFail = createChatWorkCard({log: host, title: 'Fallback fail probe'});
    fallbackFail.begin('Free public AI · test-model');
    fallbackFail.markRoute();
    fallbackFail.fallback('The model request did not complete.');
    fallbackFail.failed('The offline coach did not reply.');
    await frame();
    const fallbackFailCard = fallbackFail.element;
    check(fallbackFailCard.dataset.state === 'failed' && fallbackFailCard.querySelector('[data-card-line]').textContent.startsWith('Failed · The offline coach did not reply.'), 'fallback failure header');
    fallbackFailCard.querySelector('.ai-run-card-toggle').click();
    await frame();
    const fallbackFailSteps = [...fallbackFailCard.querySelectorAll('.ai-run-step')].map(row => row.textContent.replace(/\\s+/g, ' ').trim());
    check(fallbackFailSteps.length === 3 && /Fallback/.test(fallbackFailSteps[2] || '') && /Failed/.test(fallbackFailSteps[2] || '') && !fallbackFailSteps.some(text => /Finish/.test(text)), 'fallback failure steps: ' + JSON.stringify(fallbackFailSteps));
    fallbackFailCard.remove();
    host.remove();

    return {
      problems,
      demo: {lineRequest, lineRoute, lineDelta, streamDone, streamSteps},
      failSteps,
      stopSteps,
      fallbackSteps,
      fallbackFailSteps
    };
  })()`);
  if (probes.__error) throw new Error(probes.__error);
  problems.push(...probes.problems.map(item => 'probe: ' + item));

  // Narrow 320 px card layout using the demo page's existing state? Open the
  // real coach again at 320 px and check the card we already mounted there.
  await session.page('Emulation.setDeviceMetricsOverride', {width: 320, height: 800, deviceScaleFactor: 1, mobile: false});
  const narrow = await session.evaluate(`(async () => {
    await new Promise(resolve => requestAnimationFrame(() => resolve()));
    const card = document.querySelector('.ai-run-card');
    const toggle = card?.querySelector('.ai-run-card-toggle');
    const rect = card?.getBoundingClientRect();
    return {
      width: window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      rootRight: rect ? Math.round(rect.right * 100) / 100 : 0,
      toggleHeight: toggle ? Math.round(toggle.getBoundingClientRect().height * 100) / 100 : 0,
      cardRight: rect ? Math.round(rect.right * 100) / 100 : 0,
      coachRight: Math.round((document.querySelector('#coach')?.getBoundingClientRect().right || 0) * 100) / 100
    };
  })()`);
  if (narrow.__error) throw new Error(narrow.__error);
  if (narrow.scrollWidth > narrow.width + 1) problems.push('320 px overflow ' + JSON.stringify(narrow));
  if (narrow.toggleHeight < 44) problems.push('320 px card toggle under 44 px: ' + narrow.toggleHeight);

  const pageErrors = session.events
    .filter(event => event.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(event.params.type))
    .map(event => event.params.args.map(arg => arg.value ?? arg.description ?? '').join(' '));
  const exceptions = session.consoleErrors();
  const requests = session.events
    .filter(event => event.method === 'Network.requestWillBeSent')
    .map(event => event.params.request.url);
  const externalRequests = requests.filter(url => {
    try {
      const parsed = new URL(url);
      return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.origin !== baseOrigin;
    } catch {
      return false;
    }
  });
  const failedRequests = session.failedRequests();
  problems.push(...pageErrors, ...exceptions);
  if (externalRequests.length) problems.push('external requests: ' + externalRequests.join(', '));
  if (failedRequests.length) problems.push('failed requests: ' + JSON.stringify(failedRequests));

  console.log(JSON.stringify({
    ok: problems.length === 0,
    base,
    requests: requests.length,
    externalRequests: externalRequests.length,
    consoleErrors: pageErrors.length + exceptions.length,
    failedRequests: failedRequests.length,
    flagOff: {answerLength: off.raw.length, answerPreview: off.raw.slice(0, 80), cards: off.cardCount, styleLinks: off.styleLinks, aiRunResources: offAiRunResources.length},
    flagOn: {
      cardCount: on.cardCount, state: on.state, line: on.line, beforeAnswer: on.beforeAnswer,
      answerMatchesOff: on.raw === off.raw, collapsed: on.collapsed, openedSteps: on.opened.steps,
      styleCount: on.style.count, css: flagOnCss, newJsChunks: newJsResources.length, newJsChunksSample: newJsResources.slice(0, 3)
    },
    probes: {demo: probes.demo, failSteps: probes.failSteps, stopSteps: probes.stopSteps, fallbackSteps: probes.fallbackSteps, fallbackFailSteps: probes.fallbackFailSteps},
    narrow,
    problems
  }, null, 2));
  if (problems.length) process.exitCode = 1;
} finally {
  await session.close();
}
