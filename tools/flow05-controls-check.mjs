// FLOW05 browser check: the shared Help, Run, Results and Terminal controls
// behave the same on Learn, Playground and Practice, and switching through the
// shared navigation preserves the current task, language and draft.
//
//   node tools/flow05-controls-check.mjs http://127.0.0.1:8766
//
// Fresh browser profiles at 390x844 and 1440x900. Run against a rebuilt app or
// an isolated preview server; the check never writes project files.

import {openBrowser, sleep} from './lib/browser-session.mjs';

const rawBase = process.argv[2] || process.env.CODEFIELD_URL || 'http://127.0.0.1:8766';
const base = rawBase.replace(/\/+$/, '').replace(/\/app$/, '');
const appBase = base + '/app';

const EXPECTED_ACTIONS = ['help', 'run', 'results', 'terminal'];
const EXPECTED_LABELS = ['Help', 'Run', 'Results', 'Terminal'];

const PG_DRAFT = "console.log('flow05 run');";
const LEARN_DRAFT = "console.log('Ready to learn');\nconsole.log('flow05 learn');";
const PRACTICE_PY_DRAFT = 'def two_sum(nums, target):\n    return "flow05 practice"\n';
const PRACTICE_JS_SOLUTION = `var twoSum = function(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    if (seen.has(need)) return [seen.get(need), i];
    seen.set(nums[i], i);
  }
  return [];
};`;

let checks = 0;
let failures = 0;

function check(ok, label, detail = '') {
  checks += 1;
  if (ok) {
    console.log('  ✓ ' + label);
  } else {
    failures += 1;
    console.error('  ✗ ' + label + (detail ? ' :: ' + detail : ''));
  }
}

function must(ok, label, detail = '') {
  check(ok, label, detail);
  if (!ok) throw new Error(label + (detail ? ' :: ' + detail : ''));
}

const js = value => JSON.stringify(value);

const PG_READY = `document.documentElement.dataset.cfHydrated === '1' && !!document.querySelector('#editor .code-input') && !!document.querySelector('#language') && !!window.codefieldWorkspaceActions`;
const LEARN_READY = `document.body.classList.contains('learn-page') && !!document.querySelector('.checkpoint-actions [data-core-run]') && window.codefieldWorkspaceActions && typeof window.codefieldWorkspaceActions.run === 'function'`;
const PRACTICE_READY = `document.body.classList.contains('practice-page') && document.body.classList.contains('practice-problem-open') && !!document.querySelector('#practice-editor .code-input') && !!document.querySelector('#test-run') && !document.querySelector('#test-run').disabled && window.codefieldWorkspaceActions && typeof window.codefieldWorkspaceActions.results === 'function'`;

async function runViewport(session, viewport) {
  console.log(`\nViewport ${viewport.name} ${viewport.width}x${viewport.height}`);
  const ev = expression => session.evaluate(expression);
  const wait = async (expression, {attempts = 160, interval = 100} = {}) => {
    try {
      await session.waitFor(expression, {attempts, interval});
      return true;
    } catch {
      return false;
    }
  };
  const waitFor = async (expression, label, options = {}) => {
    const ok = await wait(expression, options);
    if (!ok) throw new Error('Timed out waiting for ' + label);
    return true;
  };
  const resetEvents = () => { session.events.length = 0; };

  const clickPoint = async ({x, y}, settle = 350) => {
    await session.page('Input.dispatchMouseEvent', {type: 'mousePressed', x, y, button: 'left', clickCount: 1});
    await session.page('Input.dispatchMouseEvent', {type: 'mouseReleased', x, y, button: 'left', clickCount: 1});
    await sleep(settle);
  };

  const pointOf = async (selector, {index = 0, scroll = true} = {}) => {
    const point = await ev(`(() => {
      const list = [...document.querySelectorAll(${js(selector)})];
      const element = list[${index}];
      if (!element) return null;
      if (${scroll}) element.scrollIntoView({block: 'center', inline: 'center', behavior: 'instant'});
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      if (rect.width < 2 || rect.height < 2 || style.display === 'none' || style.visibility === 'hidden' || element.hidden || element.closest('[hidden]')) return null;
      const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2;
      const hit = document.elementFromPoint(x, y);
      return {x, y, w: rect.width, h: rect.height, hit: Boolean(hit && (hit === element || element.contains(hit)))};
    })()`);
    if (!point) throw new Error('No visible target: ' + selector);
    if (!point.hit) throw new Error('Target is covered by another element: ' + selector);
    return point;
  };

  const clickSelector = async (selector, options = {}) => {
    const point = await pointOf(selector, options);
    await clickPoint(point, options.settle ?? 350);
    return point;
  };

  const keyboardActivate = async (action, key = 'Enter') => {
    const selector = `[data-ws-dock] [data-ws-dock-action="${action}"]`;
    const focused = await ev(`(() => { const e = document.querySelector(${js(selector)}); if (!e) return false; e.focus({preventScroll: true}); return document.activeElement === e; })()`);
    check(focused, `${key} focus reaches the shared ${action} control`);
    const vk = key === 'Enter' ? 13 : 32;
    const code = key === 'Enter' ? 'Enter' : 'Space';
    await session.page('Input.dispatchKeyEvent', {type: 'keyDown', key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, text: key === 'Enter' ? '\r' : ' '});
    await session.page('Input.dispatchKeyEvent', {type: 'keyUp', key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk});
    await sleep(450);
  };

  const setEditorValue = async (selector, text) => {
    const ok = await ev(`(() => {
      const element = document.querySelector(${js(selector)});
      if (!element) return false;
      element.focus();
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
      setter.call(element, ${js(text)});
      element.dispatchEvent(new Event('input', {bubbles: true}));
      element.dispatchEvent(new Event('change', {bubbles: true}));
      return element.value === ${js(text)};
    })()`);
    if (!ok) throw new Error('Could not set editor text: ' + selector);
    await sleep(120);
  };

  const dockInfo = () => ev(`(() => {
    const hosts = [...document.querySelectorAll('[data-ws-dock]')];
    const host = hosts.find(item => item.getBoundingClientRect().width > 0) || hosts[0];
    if (!host) return null;
    const buttons = [...host.querySelectorAll('[data-ws-dock-action]')];
    const rectOf = element => { const r = element.getBoundingClientRect(); const s = getComputedStyle(element); return {width: r.width, height: r.height, left: r.left, right: r.right, top: r.top, bottom: r.bottom, visible: r.width > 1 && r.height > 1 && s.display !== 'none' && s.visibility !== 'hidden'}; };
    const hostRect = host.getBoundingClientRect();
    return {
      actions: buttons.map(button => button.getAttribute('data-ws-dock-action')),
      labels: buttons.map(button => button.querySelector('.ws-dock-text')?.textContent || ''),
      aria: buttons.map(button => button.getAttribute('aria-label') || ''),
      glyphs: buttons.map(button => button.querySelector('.ws-dock-glyph')?.textContent || ''),
      rects: buttons.map(rectOf),
      dockOverflow: host.scrollWidth > host.clientWidth + 2,
      docOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      host: {x: hostRect.x, width: hostRect.width, scrollWidth: host.scrollWidth, clientWidth: host.clientWidth}
    };
  })()`);

  const assertDock = async label => {
    const info = await dockInfo();
    must(info, `${label}: shared dock is mounted`);
    must(JSON.stringify(info.actions) === JSON.stringify(EXPECTED_ACTIONS), `${label}: dock order is Help, Run, Results, Terminal`, JSON.stringify(info.actions));
    must(JSON.stringify(info.labels) === JSON.stringify(EXPECTED_LABELS), `${label}: dock labels match`, JSON.stringify(info.labels));
    must(JSON.stringify(info.aria) === JSON.stringify(EXPECTED_LABELS), `${label}: dock accessible names match`, JSON.stringify(info.aria));
    must(info.glyphs.every(Boolean), `${label}: every dock control has an icon`, JSON.stringify(info.glyphs));
    must(info.rects.every(rect => rect.visible), `${label}: all four dock controls are visible`, JSON.stringify(info.rects));
    must(info.rects.every(rect => rect.left >= -1 && rect.right <= viewport.width + 1), `${label}: dock controls stay inside the viewport`, JSON.stringify(info.rects));
    check(!info.dockOverflow, `${label}: dock row has no clipped controls`, JSON.stringify(info.host));
    check(!info.docOverflow, `${label}: page has no horizontal overflow`);
    return info;
  };

  const clickDock = async action => {
    const selector = `[data-ws-dock] [data-ws-dock-action="${action}"]`;
    const point = await pointOf(selector);
    await clickPoint(point, 350);
  };

  const closeBrain = async label => {
    const opened = await wait(`!!document.querySelector('dialog#brain-menu[open]')`, {attempts: 80});
    check(opened, `${label}: shared Help opens Brain`);
    if (opened) {
      await ev(`(() => { const dialog = document.querySelector('#brain-menu'); if (dialog?.open) dialog.close(); return true; })()`);
      await wait(`!document.querySelector('#brain-menu[open]')`, {attempts: 30});
      await sleep(120);
    }
  };

  const outputState = (marker, selectors) => ev(`(() => {
    const stateOf = element => {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      const pane = element.closest('.output-panel, .live-preview, .learning-output, .practice-output-panel, .practice-result-rail') || element;
      const pr = pane.getBoundingClientRect();
      const visible = rect.width > 1 && rect.height > 1 && style.display !== 'none' && style.visibility !== 'hidden' && element.getClientRects().length > 0 && !element.closest('[hidden]');
      return {
        found: true,
        text: element.textContent.trim().slice(0, 180),
        visible,
        inView: pr.bottom > 0 && pr.top < innerHeight && pr.right > 0 && pr.left < innerWidth,
        pane: {top: Math.round(pr.top), bottom: Math.round(pr.bottom), left: Math.round(pr.left), right: Math.round(pr.right), width: Math.round(pr.width), height: Math.round(pr.height)}
      };
    };
    const elements = [...document.querySelectorAll(${js(selectors.join(','))})]
      .filter(item => item.textContent.includes(${js(marker)}));
    if (!elements.length) return {found: false};
    const visible = elements.map(stateOf).find(item => item.visible);
    return visible || stateOf(elements[0]);
  })()`);

  const assertNoErrors = label => {
    const errors = session.consoleErrors();
    check(errors.length === 0, `${label}: no runtime console errors`, errors.slice(0, 2).join(' | '));
  };

  const waitForPage = async (expression, label) => {
    const ok = await wait(expression, {attempts: 260, interval: 100});
    must(ok, label + ' loaded');
    await sleep(250);
  };

  const findNavPoint = (name, hrefPart, scrollIntoMenu = false) => ev(`(() => {
    const visible = element => {
      if (!element || element.closest('details:not([open])') || element.closest('[hidden]')) return false;
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return rect.width > 1 && rect.height > 1 && style.display !== 'none' && style.visibility !== 'hidden';
    };
    const links = [...document.querySelectorAll('.unified-header a, nav.unified-nav a')]
      .filter(anchor => anchor.textContent.trim() === ${js(name)} && (anchor.getAttribute('href') || '').includes(${js(hrefPart)}));
    const anchor = links.find(visible);
    if (!anchor) return null;
    if (${scrollIntoMenu}) anchor.scrollIntoView({block: 'center', inline: 'nearest', behavior: 'instant'});
    const rect = anchor.getBoundingClientRect();
    const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2;
    const hit = document.elementFromPoint(x, y);
    return {x, y, href: anchor.getAttribute('href'), hit: Boolean(hit && (hit === anchor || anchor.contains(hit)))};
  })()`);

  const navTo = async (name, hrefPart, label) => {
    resetEvents();
    let point = await findNavPoint(name, hrefPart, false);
    if (!point) {
      const summary = await pointOf('.unified-more > summary');
      await clickPoint(summary, 250);
      point = await findNavPoint(name, hrefPart, false);
      if (point && !point.hit) point = await findNavPoint(name, hrefPart, true);
    } else if (!point.hit) {
      point = await findNavPoint(name, hrefPart, true);
    }
    if (!point) throw new Error(`No visible shared nav link for ${name} (${hrefPart})`);
    if (!point.hit) throw new Error(`Shared nav link for ${name} is covered`);
    check(Boolean(point.href && point.href.includes(hrefPart)), `${label}: shared nav link targets ${hrefPart}`, point.href);
    await clickPoint(point, 400);
    return point.href;
  };

  const showLearnWorkbench = async () => {
    await ev(`(() => {
      const tab = [...document.querySelectorAll('button[data-learn-tab="code"]')].find(button => button.getClientRects().length);
      if (tab) tab.click();
      return Boolean(tab);
    })()`);
    await waitFor(`!!document.querySelector('#checkpoint-editor .code-editor .code-input')`, 'Learn checkpoint editor');
    await sleep(250);
  };

  // ---------- Playground ----------
  resetEvents();
  await session.goto(appBase + '/index.html');
  await waitForPage(PG_READY, 'Playground');
  await assertDock('Playground');

  await ev(`(() => { const select = document.querySelector('#language'); select.value = 'javascript'; select.dispatchEvent(new Event('change', {bubbles: true})); return select.value; })()`);
  await waitFor(`document.querySelector('#language')?.value === 'javascript' && !!document.querySelector('#editor .code-input') && typeof window.codefieldWorkspaceActions?.run === 'function'`, 'Playground JavaScript editor');
  await sleep(350);
  await setEditorValue('#editor .code-input', PG_DRAFT);
  const pgSaved = await wait(`(() => { try { const draft = JSON.parse(localStorage.getItem('codefield.workspace.v2.draft') || '{}'); return draft.language === 'javascript' && draft.code === ${js(PG_DRAFT)}; } catch { return false; } })()`, {attempts: 50});
  check(pgSaved, 'Playground saves the JavaScript draft before navigation');

  await clickDock('help');
  await closeBrain('Playground');
  await clickDock('run');
  const pgRan = await wait(`[...document.querySelectorAll('#output, #live-preview-output')].some(element => element.textContent.includes('flow05 run'))`, {attempts: 240});
  check(pgRan, 'Playground dock Run executes code and shows output');
  await sleep(300);
  let pgOut = await outputState('flow05 run', ['#output', '#live-preview-output']);
  check(pgOut.found && pgOut.visible, 'Playground Run output is visible', JSON.stringify(pgOut));
  await ev('window.scrollTo(0, 0); true');
  await sleep(200);
  await clickDock('results');
  await sleep(450);
  pgOut = await outputState('flow05 run', ['#output', '#live-preview-output']);
  check(pgOut.found && pgOut.visible && pgOut.inView, 'Playground dock Results reveals output in view', JSON.stringify(pgOut));
  await ev('window.scrollTo(0, 0); true');
  await sleep(200);
  await keyboardActivate('results', 'Enter');
  await sleep(450);
  pgOut = await outputState('flow05 run', ['#output', '#live-preview-output']);
  check(pgOut.found && pgOut.inView, 'Playground dock Results works with keyboard Enter', JSON.stringify(pgOut));
  assertNoErrors('Playground');

  // Playground -> Learn via shared nav.
  const learnHrefFromPlayground = await navTo('Learn', 'learn.html', 'Playground to Learn');
  await waitForPage(LEARN_READY, 'Learn');
  await showLearnWorkbench();
  await assertDock('Learn');
  const learnStepUrl = await ev(`location.pathname.endsWith('/learn.html') && new URLSearchParams(location.search).has('lesson')`);

  await clickDock('help');
  await closeBrain('Learn');
  await setEditorValue('#checkpoint-editor .code-input', LEARN_DRAFT);
  const learnSaved = await wait(`(() => { try { const ledger = JSON.parse(localStorage.getItem('codefield.learner.v1') || '{}'); return Object.values(ledger.drafts || {}).some(draft => String(draft?.code || '').includes('flow05 learn')); } catch { return false; } })()`, {attempts: 60});
  check(learnSaved, 'Learn saves the checkpoint draft before navigation');
  // Run from the reading view on phone: the shared control must open Code and run.
  await ev(`(() => { const tab = [...document.querySelectorAll('button[data-learn-tab="lesson"]')].find(button => button.getClientRects().length); if (tab) tab.click(); return true; })()`);
  await sleep(200);
  await clickDock('run');
  const learnRan = await wait(`(() => { const output = document.querySelector('.learning-output'); return Boolean(output && output.textContent.includes('flow05 learn')); })()`, {attempts: 240});
  check(learnRan, 'Learn dock Run opens code, runs the checkpoint and shows output');
  await sleep(300);
  let learnOut = await outputState('flow05 learn', ['.learning-output']);
  check(learnOut.found && learnOut.visible, 'Learn Run output is visible', JSON.stringify(learnOut));
  // Return to the reading tab, then let Results reveal the code/output pane.
  await ev(`(() => { const tab = [...document.querySelectorAll('button[data-learn-tab="lesson"]')].find(button => button.getClientRects().length); if (tab) tab.click(); window.scrollTo(0, 0); return true; })()`);
  await sleep(200);
  await clickDock('results');
  await sleep(500);
  learnOut = await outputState('flow05 learn', ['.learning-output']);
  check(learnOut.found && learnOut.visible && learnOut.inView, 'Learn dock Results reveals output in view', JSON.stringify(learnOut));
  await ev('window.scrollTo(0, 0); true');
  await sleep(200);
  await keyboardActivate('results', 'Enter');
  await sleep(500);
  learnOut = await outputState('flow05 learn', ['.learning-output']);
  check(learnOut.found && learnOut.inView, 'Learn dock Results works with keyboard Enter', JSON.stringify(learnOut));
  assertNoErrors('Learn');

  // Learn -> Playground via shared nav: language and draft come back.
  await navTo('Playground', 'index.html', 'Learn to Playground');
  await waitForPage(PG_READY, 'Playground return');
  const pgRestored = await wait(`document.querySelector('#language')?.value === 'javascript' && document.querySelector('#editor .code-input')?.value === ${js(PG_DRAFT)}`, {attempts: 120});
  check(pgRestored, 'Playground restores language and draft after Learn');
  assertNoErrors('Playground return');

  // Playground -> Learn via shared nav: same lesson and draft come back.
  const learnReturnHref = await navTo('Learn', 'learn.html', 'Playground to Learn return');
  check(learnReturnHref.includes('learn.html'), 'Playground keeps the last Learn task link', String(learnReturnHref));
  await waitForPage(LEARN_READY, 'Learn return');
  await showLearnWorkbench();
  const learnRestored = await wait(`document.querySelector('#checkpoint-editor .code-input')?.value === ${js(LEARN_DRAFT)}`, {attempts: 120});
  check(learnRestored, 'Learn restores the lesson draft after Playground');
  const learnUrlKept = await ev(`new URLSearchParams(location.search).get('lesson') === 'welcome' && new URLSearchParams(location.search).get('language') === 'javascript'`);
  check(Boolean(learnUrlKept && learnStepUrl), 'Learn restores the task URL (lesson and language) after switching', String(learnUrlKept));
  assertNoErrors('Learn return');

  // ---------- Practice ----------
  resetEvents();
  await session.goto(appBase + '/problems-v2.html?p=two-sum&mode=problem&language=javascript');
  await waitForPage(PRACTICE_READY, 'Practice Two Sum');
  await assertDock('Practice');
  await setEditorValue('#practice-editor .code-input', PRACTICE_JS_SOLUTION);
  await clickDock('help');
  await closeBrain('Practice');
  await clickDock('run');
  const practiceRan = await wait(`(() => {
    const status = document.querySelector('#practice-status-run');
    const rows = document.querySelectorAll('#results .result-row, #results .practice-cases, #results .results-verdict');
    return Boolean((status && (status.dataset.state === 'pass' || /PASS/i.test(status.textContent))) || rows.length);
  })()`, {attempts: 300});
  check(practiceRan, 'Practice dock Run executes examples and shows results');
  await sleep(350);
  const practiceResultVisible = await ev(`(() => {
    const pane = document.querySelector('#practice-pane-tests:not([hidden]), .practice-output-panel:not([hidden])');
    if (!pane) return null;
    const rect = pane.getBoundingClientRect();
    return {text: pane.textContent.trim().slice(0, 160), visible: rect.width > 1 && rect.height > 1, inView: rect.bottom > 0 && rect.top < innerHeight};
  })()`);
  check(Boolean(practiceResultVisible?.visible), 'Practice Run result pane is visible', JSON.stringify(practiceResultVisible));
  await ev('window.scrollTo(0, 0); true');
  await sleep(200);
  await clickDock('results');
  await sleep(500);
  const practiceResultsInView = await ev(`(() => {
    const pane = document.querySelector('#practice-pane-tests:not([hidden]), .practice-output-panel:not([hidden])');
    if (!pane) return null;
    const rect = pane.getBoundingClientRect();
    return {inView: rect.bottom > 0 && rect.top < innerHeight, top: Math.round(rect.top), bottom: Math.round(rect.bottom)};
  })()`);
  check(Boolean(practiceResultsInView?.inView), 'Practice dock Results reveals results in view', JSON.stringify(practiceResultsInView));
  await ev('window.scrollTo(0, 0); true');
  await sleep(200);
  await keyboardActivate('results', 'Enter');
  await sleep(500);
  const practiceKeyboard = await ev(`(() => {
    const pane = document.querySelector('#practice-pane-tests:not([hidden]), .practice-output-panel:not([hidden])');
    if (!pane) return false;
    const rect = pane.getBoundingClientRect();
    return rect.bottom > 0 && rect.top < innerHeight;
  })()`);
  check(practiceKeyboard === true, 'Practice dock Results works with keyboard Enter');
  assertNoErrors('Practice');

  // Switch Practice to Python and edit a draft.
  await ev(`(() => { const select = document.querySelector('#practice-language'); select.value = 'python'; select.dispatchEvent(new Event('change', {bubbles: true})); return select.value; })()`);
  await waitFor(`document.querySelector('#practice-language')?.value === 'python' && !!document.querySelector('#practice-editor .code-editor .code-input')`, 'Practice Python editor');
  await sleep(450);
  await setEditorValue('#practice-editor .code-input', PRACTICE_PY_DRAFT);
  const practiceSaved = await wait(`(() => { try { const store = JSON.parse(localStorage.getItem('codefield.practice.v1') || '{}'); return JSON.stringify(store.drafts || {}).includes('flow05 practice'); } catch { return false; } })()`, {attempts: 80});
  check(practiceSaved, 'Practice saves the Python draft and language');
  const practiceTaskUrl = await wait(`new URLSearchParams(location.search).get('p') === 'two-sum' && new URLSearchParams(location.search).get('language') === 'python'`, {attempts: 60});
  check(practiceTaskUrl, 'Practice keeps the task and language in its URL');
  assertNoErrors('Practice Python');

  // Practice -> Playground -> Practice via shared nav restores problem, language and draft.
  await navTo('Playground', 'index.html', 'Practice to Playground');
  await waitForPage(PG_READY, 'Playground after Practice');
  const practiceReturnHref = await navTo('Practice', 'problems-v2.html', 'Playground to Practice return');
  check(practiceReturnHref.includes('p=two-sum') && practiceReturnHref.includes('language=python'), 'Playground keeps the last Practice task link', String(practiceReturnHref));
  await waitForPage(PRACTICE_READY, 'Practice return');
  const practiceRestored = await ev(`({
    p: new URLSearchParams(location.search).get('p'),
    language: new URLSearchParams(location.search).get('language'),
    selected: document.querySelector('#practice-language')?.value,
    problem: document.querySelector('#practice-status-problem')?.textContent || '',
    code: document.querySelector('#practice-editor .code-input')?.value || ''
  })`);
  check(practiceRestored.p === 'two-sum' && practiceRestored.selected === 'python', 'Practice restores problem and language after switching', JSON.stringify({p: practiceRestored.p, language: practiceRestored.language, selected: practiceRestored.selected, problem: practiceRestored.problem}));
  check(/Two Sum/i.test(practiceRestored.problem), 'Practice restores the Two Sum task', practiceRestored.problem);
  check(practiceRestored.code.trim() === PRACTICE_PY_DRAFT.trim(), 'Practice restores the Python draft after switching', JSON.stringify(practiceRestored.code.slice(0, 120)));
  await assertDock('Practice return');
  assertNoErrors('Practice return');
}

let browserOpened = 0;
for (const viewport of [
  {name: 'phone', width: 390, height: 844},
  {name: 'desktop', width: 1440, height: 900}
]) {
  const session = await openBrowser({width: viewport.width, height: viewport.height, url: 'about:blank'});
  browserOpened += 1;
  try {
    await runViewport(session, viewport);
  } catch (error) {
    failures += 1;
    console.error(`  ✗ ${viewport.name} viewport stopped: ${error.message}`);
  } finally {
    await session.close();
  }
}

console.log(`\nShared controls check finished: ${checks} checks, ${failures} failed, ${browserOpened} fresh profiles.`);
if (failures) process.exit(1);
