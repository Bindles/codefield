// VIEW02 browser check: the phone dual view keeps code, results and controls
// visible at every supported width, in short keyboard viewports, and under
// real pointer and keyboard input.
//
//   node tools/view02-dual-view-check.mjs http://127.0.0.1:8766
//
// The check uses one fresh browser profile, clears local storage before each
// surface, and never writes project files. It runs against the built app.

import {openBrowser, sleep} from './lib/browser-session.mjs';

const rawBase = process.argv[2] || process.env.CODEFIELD_URL || 'http://127.0.0.1:8766';
const base = rawBase.replace(/\/+$/, '').replace(/\/app$/, '');
const origin = new URL(base).origin;

const SIZES = [
  ['320x844', 320, 844],
  ['360x800', 360, 800],
  ['390x844', 390, 844],
  ['430x932', 430, 932],
  ['600x900', 600, 900],
  ['768x1024', 768, 1024],
  ['1024x768', 1024, 768],
  ['1440x900', 1440, 900],
  ['844x390', 844, 390]
];
const SURFACES = ['playground', 'learn', 'practice'];
const COMPACT = [
  ['phone keyboard', 390, 844, 390, 420],
  ['landscape keyboard', 844, 390, 844, 260]
];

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

const js = value => JSON.stringify(value);

const PROBE = `(() => {
  const vis = el => {
    if (!el) return false;
    const r = el.getBoundingClientRect(), s = getComputedStyle(el);
    for (let p = el; p && p !== document.documentElement; p = p.parentElement) {
      if (p.hidden) return false;
      const ps = getComputedStyle(p);
      if (ps.display === 'none' || ps.visibility === 'hidden') return false;
    }
    return r.width > 1 && r.height > 1 && s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0.05;
  };
  const rect = el => {
    const r = el.getBoundingClientRect();
    return {x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), left: Math.round(r.left), top: Math.round(r.top), right: Math.round(r.right), bottom: Math.round(r.bottom)};
  };
  const inView = el => {
    const r = el.getBoundingClientRect();
    return r.right > 1 && r.left < innerWidth - 1 && r.bottom > 1 && r.top < innerHeight - 1;
  };
  const hit = el => {
    if (!el) return {ok: false, hit: 'missing'};
    const r = el.getBoundingClientRect();
    const l = Math.max(0, r.left), t = Math.max(0, r.top), rr = Math.min(innerWidth, r.right), bb = Math.min(innerHeight, r.bottom);
    if (rr - l < 2 || bb - t < 2) return {ok: false, hit: 'offscreen'};
    const x = l + (rr - l) / 2, y = t + (bb - t) / 2;
    const found = document.elementFromPoint(x, y);
    const sameEditor = el.closest('.code-editor') && found?.closest?.('.code-editor') === el.closest('.code-editor');
    const ok = Boolean(found && (found === el || el.contains(found) || found.contains(el) || sameEditor));
    return {ok, hit: found ? found.tagName + (found.id ? '#' + found.id : '') + '.' + String(found.className || '').split(' ').slice(0, 2).join('.') : 'none'};
  };
  const info = el => el && vis(el) ? {rect: rect(el), inView: inView(el), hit: hit(el)} : null;
  const first = selectors => {
    for (const selector of selectors) {
      const list = [...document.querySelectorAll(selector)];
      const found = list.find(vis);
      if (found) return found;
    }
    return null;
  };
  const q = s => document.querySelector(s);
  const surface = document.body.classList.contains('playground-page') ? 'playground'
    : document.body.classList.contains('learn-page') ? 'learn' : 'practice';
  const o = {
    surface,
    viewport: [innerWidth, innerHeight],
    docW: document.documentElement.scrollWidth,
    overflow: document.documentElement.scrollWidth > innerWidth + 1,
    compact: document.documentElement.classList.contains('cf-compact-viewport'),
    vv: getComputedStyle(document.documentElement).getPropertyValue('--cf-vv-height').trim()
  };
  o.code = info(q('.code-input'));
  if (surface === 'playground') {
    o.run = info(q('#run'));
    o.result = info(first(['#live-preview-output', '#output']));
    o.undo = info(first(['.mobile-pad-row [data-undo]', '[data-undo]']));
    o.methods = info(first(['.methods-toggle', '.mobile-pad-row [data-method]']));
    o.tabs = [...document.querySelectorAll('.sig-rail-tab, .live-preview-tab')].filter(vis).map(el => ({label: el.textContent.trim().slice(0, 24), ...info(el)}));
  } else if (surface === 'learn') {
    const run = [...document.querySelectorAll('.checkpoint-actions button, button')].find(b => vis(b) && /Run & check/i.test(b.textContent || ''));
    o.run = info(run);
    o.result = info(first(['.learning-output', '.checkpoint-result']));
    o.undo = info(first(['.mobile-pad-row [data-undo]', '[data-undo]']));
    o.tabs = [...document.querySelectorAll('.mobile-learn-tabs button, [data-learn-tab]')].filter(vis).map(el => ({label: el.textContent.trim().slice(0, 24), ...info(el)}));
  } else {
    o.run = info(q('#test-run'));
    o.result = info(first(['.practice-program-output', '#results', '.practice-result-pane:not([hidden])']));
    o.undo = info(first(['.mobile-pad-row [data-undo]', '[data-undo]']));
    o.methods = info(first(['#practice-methods', '.mobile-pad-row [data-method]']));
    o.tabs = [...document.querySelectorAll('.practice-result-links button, .statement-tabs button')].filter(vis).map(el => ({label: el.textContent.trim().slice(0, 24), ...info(el)}));
  }
  return o;
})()`;

const READY = {
  playground: `document.documentElement.dataset.cfHydrated === '1' && !!document.querySelector('.code-input') && !!document.querySelector('#run')`,
  learn: `(() => { const input = document.querySelector('.checkpoint-editor .code-input'); const r = input?.getBoundingClientRect(); return document.body.classList.contains('learn-page') && Boolean(r && r.width > 1 && r.height > 1) && [...document.querySelectorAll('button')].some(b => /Run & check/i.test(b.textContent || '') && b.getBoundingClientRect().width > 0); })()`,
  practice: `document.body.classList.contains('practice-page') && document.body.classList.contains('practice-problem-open') && !!document.querySelector('#practice-editor .code-input') && !!document.querySelector('#test-run')`
};

async function waitFor(session, expression, {attempts = 220, interval = 100} = {}) {
  for (let i = 0; i < attempts; i += 1) {
    if (await session.evaluate(expression) === true) return true;
    await sleep(interval);
  }
  return false;
}

async function prepare(session, surface, width, height) {
  await session.page('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor: 1, mobile: false});
  await session.page('Storage.clearDataForOrigin', {origin, storageTypes: 'local_storage'});
  session.events.length = 0;
  if (surface === 'playground') {
    await session.goto(base + '/app/');
    if (!await waitFor(session, `document.documentElement.dataset.cfHydrated === '1' && !!document.querySelector('.code-input') && !!document.querySelector('#run')`, {attempts: 260})) {
      throw new Error('Playground did not become ready');
    }
    await sleep(600);
  } else if (surface === 'learn') {
    await session.goto(base + '/app/learn.html?lesson=welcome&language=javascript');
    if (!await waitFor(session, `document.body.classList.contains('learn-page') && !!document.querySelector('[data-learn-tab="code"]')`, {attempts: 300})) throw new Error('Learn page did not load');
    await sleep(700);
    const state = await session.evaluate(`(() => { const tab = document.querySelector('[data-learn-tab="code"]'); const input = document.querySelector('.checkpoint-editor .code-input'); const tr = tab?.getBoundingClientRect(); const ir = input?.getBoundingClientRect(); return {tabVisible: Boolean(tr && tr.width > 0 && tr.height > 0), selected: tab?.getAttribute('aria-selected'), codeVisible: Boolean(ir && ir.width > 1 && ir.height > 1)}; })()`);
    if (!state.codeVisible) {
      await session.evaluate(`(() => { const tab = document.querySelector('[data-learn-tab="code"]'); if (tab) tab.click(); return true; })()`);
      await waitFor(session, `(() => { const input = document.querySelector('.checkpoint-editor .code-input'); const r = input?.getBoundingClientRect(); return Boolean(r && r.width > 1 && r.height > 1); })()`, {attempts: 160});
      await sleep(400);
    }
    if (!await waitFor(session, READY.learn, {attempts: 200})) throw new Error('Learn code workbench did not become ready');
  } else {
    await session.goto(base + '/app/problems-v2.html?p=two-sum');
    if (!await waitFor(session, `document.body.classList.contains('practice-page') && (document.body.classList.contains('practice-problem-open') || !!document.querySelector('#quick-code'))`, {attempts: 260})) {
      throw new Error('Practice did not load');
    }
    const open = await session.evaluate(`document.body.classList.contains('practice-problem-open')`);
    if (!open) {
      await session.evaluate(`document.querySelector('#quick-code')?.click(); true`);
      await waitFor(session, READY.practice, {attempts: 200});
    }
    if (!await waitFor(session, READY.practice, {attempts: 200})) throw new Error('Practice editor did not open');
    await sleep(500);
  }
  return session.evaluate(PROBE);
}

function checkLayout(label, data, {compact = false, requireUndo = false} = {}) {
  check(!data.overflow, `${label}: no horizontal overflow`, `docW=${data.docW} viewport=${data.viewport}`);
  check(Boolean(data.code && data.code.inView && data.code.hit.ok), `${label}: code editor is visible and not covered`, JSON.stringify(data.code));
  check(Boolean(data.result && data.result.inView && data.result.hit.ok), `${label}: results stay visible and not covered`, JSON.stringify(data.result));
  check(Boolean(data.run && data.run.inView && data.run.hit.ok), `${label}: Run is visible and not covered`, JSON.stringify(data.run));
  if (requireUndo || data.undo) {
    check(Boolean(data.undo && data.undo.inView && data.undo.hit.ok), `${label}: Undo is visible and not covered`, JSON.stringify(data.undo));
  }
  if (data.methods) {
    check(Boolean(data.methods.inView && data.methods.hit.ok), `${label}: Methods control is visible and not covered`, JSON.stringify(data.methods));
  }
  if (data.tabs) {
    for (const tab of data.tabs) {
      if (!tab) continue;
      check(Boolean(tab.inView && tab.hit.ok), `${label}: tab "${tab.label}" is visible and not covered`, JSON.stringify(tab));
    }
  }
  if (compact) {
    check(data.compact === true, `${label}: compact viewport mode is active`);
    const vv = parseInt(data.vv, 10);
    check(Number.isFinite(vv) && Math.abs(vv - data.viewport[1]) <= 2, `${label}: visual viewport height is published (${data.vv})`, `innerHeight=${data.viewport[1]}`);
  }
}

async function pointOf(session, selector) {
  return session.evaluate(`(() => {
    const el = document.querySelector(${js(selector)});
    if (!el) return null;
    el.scrollIntoView({block: 'center', inline: 'center', behavior: 'instant'});
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return null;
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const found = document.elementFromPoint(x, y);
    return {x, y, ok: Boolean(found && (found === el || el.contains(found) || found.contains(el) || (el.closest('.code-editor') && found.closest('.code-editor') === el.closest('.code-editor'))))};
  })()`);
}

async function click(session, selector, settle = 350) {
  const point = await pointOf(session, selector);
  if (!point) throw new Error('No visible control: ' + selector);
  if (!point.ok) throw new Error('Control is covered: ' + selector);
  await session.page('Input.dispatchMouseEvent', {type: 'mousePressed', x: point.x, y: point.y, button: 'left', clickCount: 1});
  await session.page('Input.dispatchMouseEvent', {type: 'mouseReleased', x: point.x, y: point.y, button: 'left', clickCount: 1});
  await sleep(settle);
}

async function setEditor(session, text) {
  const ok = await session.evaluate(`(() => {
    const input = document.querySelector('.code-input');
    if (!input) return false;
    input.focus();
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
    setter.call(input, ${js(text)});
    input.dispatchEvent(new Event('input', {bubbles: true}));
    input.dispatchEvent(new Event('change', {bubbles: true}));
    return input.value === ${js(text)};
  })()`);
  if (!ok) throw new Error('Could not set editor text');
  await sleep(250);
}

const session = await openBrowser({url: 'about:blank', width: 1440, height: 900, settleMs: 400});
try {
  for (const surface of SURFACES) {
    for (const [name, width, height] of SIZES) {
      const label = `${surface} ${name}`;
      const data = await prepare(session, surface, width, height);
      const phone = width <= 759;
      checkLayout(label, data, {requireUndo: phone && (surface === 'playground' || surface === 'practice')});
      const errors = session.consoleErrors();
      check(errors.length === 0, `${label}: no console errors`, errors.slice(0, 2).join(' | '));
    }
    for (const [name, width, height, kw, kh] of COMPACT) {
      const label = `${surface} ${name} ${width}x${height}->${kw}x${kh}`;
      const before = await prepare(session, surface, width, height);
      check(Boolean(before.code && before.code.inView), `${label}: code is focused/available before shrink`, JSON.stringify(before.code));
      await session.evaluate(`document.querySelector('.code-input')?.focus(); true`);
      await session.page('Emulation.setDeviceMetricsOverride', {width: kw, height: kh, deviceScaleFactor: 1, mobile: false});
      await sleep(600);
      const data = await session.evaluate(PROBE);
      checkLayout(label, data, {compact: true, requireUndo: (surface === 'playground' || surface === 'practice') && kw <= 759});
      const errors = session.consoleErrors();
      check(errors.length === 0, `${label}: no console errors`, errors.slice(0, 2).join(' | '));
    }
  }

  // Real interactions at phone width.
  {
    console.log('\nPhone interactions 390x844');
    await prepare(session, 'playground', 390, 844);
    await setEditor(session, `puts 6 * 7`);
    await click(session, '#run', 2200);
    const ran = await waitFor(session, `[...document.querySelectorAll('#live-preview-output, #output')].some(el => el.textContent.includes('42'))`, {attempts: 80});
    check(ran, 'Playground Run executes and shows 42');
    const baseline = await session.evaluate(`document.querySelector('.code-input').value`);
    await session.evaluate(`(() => { const input = document.querySelector('.code-input'); input.focus(); input.setSelectionRange(input.value.length, input.value.length); return true; })()`);
    await session.page('Input.insertText', {text: ' '});
    await sleep(300);
    const changed = await session.evaluate(`document.querySelector('.code-input').value`);
    check(changed === baseline + ' ', 'Playground editor accepts typing');
    if (await session.evaluate(`Boolean(document.querySelector('.mobile-pad-row [data-undo]'))`)) {
      await click(session, '.mobile-pad-row [data-undo]', 400);
      const undone = await session.evaluate(`document.querySelector('.code-input').value`);
      check(undone === baseline, 'Playground Undo restores the previous text', JSON.stringify(undone));
    }
    const methods = await session.evaluate(`(() => { const el = document.querySelector('.methods-toggle') || document.querySelector('.mobile-pad-row [data-method]'); if (!el) return null; const r = el.getBoundingClientRect(); return {x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height}; })()`);
    check(Boolean(methods && methods.w > 1 && methods.h > 1), 'Playground Methods control is ready', JSON.stringify(methods));

    await prepare(session, 'learn', 390, 844);
    await setEditor(session, `console.log('Ready to learn');\nconsole.log('Lesson 1');`);
    const learnRun = await session.evaluate(`(() => { const b = [...document.querySelectorAll('.checkpoint-actions button, button')].find(el => el.getBoundingClientRect().width > 0 && /Run & check/i.test(el.textContent || '')); if (!b) return null; const r = b.getBoundingClientRect(); return {x: r.x + r.width / 2, y: r.y + r.height / 2}; })()`);
    check(Boolean(learnRun), 'Learn Run & check control is ready');
    if (learnRun) {
      await session.page('Input.dispatchMouseEvent', {type: 'mousePressed', x: learnRun.x, y: learnRun.y, button: 'left', clickCount: 1});
      await session.page('Input.dispatchMouseEvent', {type: 'mouseReleased', x: learnRun.x, y: learnRun.y, button: 'left', clickCount: 1});
    }
    const learnRan = await waitFor(session, `document.querySelector('.learning-output')?.textContent.includes('Ready to learn')`, {attempts: 120});
    check(learnRan, 'Learn Run & check shows observed output');
    const learnedTabs = await session.evaluate(`(() => { const tabs = [...document.querySelectorAll('[data-learn-tab]')].filter(el => el.getBoundingClientRect().width > 0); return tabs.map(tab => { const r = tab.getBoundingClientRect(); const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return {name: tab.dataset.learnTab, ok: Boolean(hit && (hit === tab || tab.contains(hit)))}; }); })()`);
    check(learnedTabs.some(tab => tab.name === 'lesson') && learnedTabs.some(tab => tab.name === 'code') && learnedTabs.every(tab => tab.ok), 'Learn tabs are visible and not covered', JSON.stringify(learnedTabs));

    await prepare(session, 'practice', 390, 844);
    const solution = `var twoSum = function(nums, target) {\n  const seen = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    const need = target - nums[i];\n    if (seen.has(need)) return [seen.get(need), i];\n    seen.set(nums[i], i);\n  }\n  return [];\n};`;
    await setEditor(session, solution);
    await click(session, '#test-run', 2500);
    const practiceRan = await waitFor(session, `(() => { const el = document.querySelector('#practice-status-run'); const rows = document.querySelectorAll('#results .result-row, #results .results-verdict, #results .practice-cases'); return rows.length > 0 || Boolean(el && /PASS/i.test(el.textContent || '')); })()`, {attempts: 120});
    check(practiceRan, 'Practice Run examples produces a result');
    const practiceUndo = await session.evaluate(`Boolean(document.querySelector('.mobile-pad-row [data-undo]'))`);
    check(practiceUndo, 'Practice phone pad exposes Undo');
    if (practiceUndo) {
      await session.evaluate(`(() => { const input = document.querySelector('.code-input'); input.focus(); input.setSelectionRange(input.value.length, input.value.length); return true; })()`);
      await session.page('Input.insertText', {text: ' '});
      await sleep(300);
      const beforeUndo = await session.evaluate(`document.querySelector('.code-input').value`);
      await click(session, '.mobile-pad-row [data-undo]', 400);
      const afterUndo = await session.evaluate(`document.querySelector('.code-input').value`);
      check(afterUndo === solution && beforeUndo !== solution, 'Practice Undo restores the previous text');
    }
    const practiceMethods = await session.evaluate(`(() => { const el = document.querySelector('#practice-methods'); if (!el) return null; const r = el.getBoundingClientRect(); return {x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height}; })()`);
    check(Boolean(practiceMethods && practiceMethods.w > 1 && practiceMethods.h > 1), 'Practice Methods control is ready', JSON.stringify(practiceMethods));
    const errors = session.consoleErrors();
    check(errors.length === 0, 'Phone interactions: no console errors', errors.slice(0, 2).join(' | '));
  }
} finally {
  await session.close();
}

console.log(`\nDual view check finished: ${checks} checks, ${failures} failed, 9 widths x 3 surfaces + 2 compact viewports.`);
if (failures) process.exit(1);
