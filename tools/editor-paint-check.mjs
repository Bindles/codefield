// VIEW01 · Keep visible editor code matching the draft.
//
// Checks fresh profiles at 390x844 and 1440x900 on Playground, Learn and
// Practice: before focus, while typing, after blur, after resize, during a
// long-document typing burst and under a forced tokenizer failure. The forced
// failure mounts the live /src/editor.js module inside each surface container;
// normal surface runs use the route bundle served by the dev server.
//
// Run: node tools/editor-paint-check.mjs [http://127.0.0.1:8766]

import assert from 'node:assert/strict';
import {openBrowser, sleep} from './lib/browser-session.mjs';

const BASE = (process.argv[2] || process.env.CODEFIELD_URL || 'http://127.0.0.1:8766').replace(/\/$/, '');
const VIEWPORTS = Object.freeze([
  Object.freeze({name: 'phone', width: 390, height: 844}),
  Object.freeze({name: 'desktop', width: 1440, height: 900})
]);
const TYPING_SAMPLE = "\nconst html = '<b class=\"x\">&</b>'; // \"quote\"\nconst total = 2 + 3;";
const LONG_DOCUMENT = Array.from(
  {length: 110},
  (_, index) => `const value${String(index).padStart(3, '0')} = '<${index}>'; // line ${index} padding padding`
).join('\n');

const TEXTAREA = 'textarea.code-input';
const HARNESS = '#view01-harness .code-editor';
const LAZY_HARNESS = '#view01-lazy-harness .code-editor';

async function call(session, fn, ...args) {
  const expression = `(${fn.toString()})(${args.map(arg => JSON.stringify(arg)).join(',')})`;
  const value = await session.evaluate(expression);
  if (value && typeof value === 'object' && value.__error) {
    throw new Error(`${value.__error}\nExpression: ${expression.slice(0, 700)}`);
  }
  return value;
}

// Browser-context helpers. Each function is serialized by call(), so it must
// stay self-contained.
function snapshotEditor(rootSelector) {
  const root = rootSelector
    ? document.querySelector(rootSelector)
    : [...document.querySelectorAll('.code-editor')].find(node => {
        const rect = node.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
      });
  if (!root) return {missing: true};
  const input = root.querySelector('textarea.code-input');
  const highlight = root.querySelector('.code-highlight');
  if (!input || !highlight) return {missing: true, reason: 'editor layers missing'};
  const isTransparent = color => {
    const text = String(color || '').trim().toLowerCase();
    if (!text || text === 'transparent') return true;
    const match = text.match(/rgba?\(([^)]+)\)/);
    if (!match) return false;
    const parts = match[1].split(/[,/\s]+/).filter(Boolean).map(Number);
    return parts.length >= 4 && parts[3] === 0;
  };
  const inputStyle = getComputedStyle(input);
  const highlightStyle = getComputedStyle(highlight);
  const rootRect = root.getBoundingClientRect();
  const highlightRect = highlight.getBoundingClientRect();
  const textVisible = !isTransparent(inputStyle.color) && !isTransparent(inputStyle.webkitTextFillColor || inputStyle.color);
  const highlightVisible = highlightStyle.display !== 'none'
    && highlightStyle.visibility !== 'hidden'
    && Number(highlightStyle.opacity || '1') > 0.01
    && highlightRect.width > 0
    && highlightRect.height > 0;
  const rawHighlightText = highlight.textContent || '';
  const normalizedHighlight = rawHighlightText.endsWith('\n') ? rawHighlightText.slice(0, -1) : rawHighlightText;
  const plain = root.classList.contains('code-editor--plain');
  const typing = root.classList.contains('code-editor--typing');
  const visibleCode = highlightVisible && !textVisible
    ? normalizedHighlight
    : textVisible && !highlightVisible ? input.value : '';
  const keys = [
    'fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'lineHeight', 'letterSpacing',
    'wordSpacing', 'textTransform', 'textIndent', 'paddingTop', 'paddingRight', 'paddingBottom',
    'paddingLeft', 'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth',
    'boxSizing', 'whiteSpace', 'tabSize', 'textAlign', 'direction'
  ];
  const diff = {};
  for (const key of keys) {
    if (inputStyle[key] !== highlightStyle[key]) diff[key] = [inputStyle[key], highlightStyle[key]];
  }
  return {
    missing: false,
    className: root.className,
    highlighted: root.classList.contains('code-editor--highlighted'),
    plain,
    typing,
    value: input.value,
    rawHighlightText,
    highlightText: normalizedHighlight,
    highlightChildren: highlight.childElementCount,
    highlightVisible,
    textVisible,
    bothVisible: highlightVisible && textVisible,
    neitherVisible: !highlightVisible && !textVisible,
    visibleCode,
    inputColor: inputStyle.color,
    inputFill: inputStyle.webkitTextFillColor,
    highlightDisplay: highlightStyle.display,
    highlightVisibility: highlightStyle.visibility,
    draftMatchesHighlight: normalizedHighlight === input.value,
    visibleMatchesDraft: visibleCode === input.value,
    diff,
    active: document.activeElement === input,
    rect: [Math.round(rootRect.width), Math.round(rootRect.height)],
    highlightRect: [Math.round(highlightRect.width), Math.round(highlightRect.height)]
  };
}

function focusEditor(rootSelector, selectAll) {
  const root = document.querySelector(rootSelector);
  const input = root?.querySelector('textarea.code-input');
  if (!input) return false;
  input.focus();
  if (selectAll) input.select();
  else input.setSelectionRange(input.value.length, input.value.length);
  return document.activeElement === input;
}

function blurEditor(rootSelector) {
  const input = document.querySelector(rootSelector)?.querySelector('textarea.code-input');
  if (!input) return false;
  input.blur();
  return document.activeElement !== input;
}

function editorValue(rootSelector) {
  return document.querySelector(rootSelector)?.querySelector('textarea.code-input')?.value ?? null;
}

function editorSelector(rootSelector) {
  const root = document.querySelector(rootSelector);
  const input = root?.querySelector('textarea.code-input');
  input?.scrollIntoView({block: 'center', inline: 'nearest'});
  return Boolean(input);
}

function ensureLiveEditorStyles() {
  if (document.querySelector('link[data-view01-live-css]')) return Promise.resolve(true);
  return new Promise((resolve, reject) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/src/editor.css';
    link.dataset.view01LiveCss = '1';
    link.onload = () => resolve(true);
    link.onerror = () => reject(new Error('Could not load /src/editor.css'));
    document.head.append(link);
  });
}

function failHarnessImmediately(value) {
  const harness = window.__view01Harness;
  if (!harness) return {missing: true};
  window.__view01SetFailure?.(true);
  harness.editor.setValue(value);
  const root = harness.wrap.querySelector('.code-editor');
  const input = root.querySelector('textarea.code-input');
  const highlight = root.querySelector('.code-highlight');
  const inputStyle = getComputedStyle(input);
  const highlightStyle = getComputedStyle(highlight);
  return {
    className: root.className,
    color: inputStyle.color,
    fill: inputStyle.webkitTextFillColor,
    highlightDisplay: highlightStyle.display,
    highlightVisibility: highlightStyle.visibility,
    value: input.value,
    highlightText: highlight.textContent
  };
}

function staticFirstPaint() {
  const root = document.querySelector('[data-static-editor]');
  const input = root?.querySelector('textarea.code-input');
  if (!input) return {missing: true};
  const style = getComputedStyle(input);
  const rect = root.getBoundingClientRect();
  return {
    value: input.value,
    color: style.color,
    fill: style.webkitTextFillColor,
    display: style.display,
    visibility: style.visibility,
    rect: [Math.round(rect.width), Math.round(rect.height)],
    hydrated: document.documentElement.dataset.cfHydrated || ''
  };
}

function installFailureHarness(containerSelector) {
  return import('/src/editor.js').then(module => {
    const host = document.querySelector(containerSelector);
    if (!host) throw new Error('Missing harness container: ' + containerSelector);
    const wrap = document.createElement('div');
    wrap.id = 'view01-harness';
    wrap.style.cssText = 'position:relative;z-index:9999;width:min(320px,90vw);height:190px;margin:6px 0;';
    host.append(wrap);
    const initial = 'const html = "<b>hi</b> & \\"quote\\"";\nconsole.log(html);';
    let failed = false;
    const editor = module.createEditor(wrap, {
      language: 'javascript',
      value: initial,
      label: 'Forced tokenizer failure harness',
      tokenize: source => {
        if (failed) throw new Error('forced tokenizer failure');
        return [{text: source, type: 'identifier'}];
      },
      autoIndent: false
    });
    const harnessRoot = wrap.querySelector('.code-editor');
    if (harnessRoot) {
      harnessRoot.style.setProperty('height', '170px', 'important');
      harnessRoot.style.setProperty('min-height', '170px', 'important');
    }
    window.__view01Harness = {editor, wrap};
    window.__view01SetFailure = value => { failed = Boolean(value); };
    return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))));
  });
}

function configureFailureHarness(failed, nextValue) {
  const harness = window.__view01Harness;
  if (!harness) return false;
  window.__view01SetFailure?.(failed);
  if (typeof nextValue === 'string') harness.editor.setValue(nextValue);
  return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))));
}

function destroyHarness(id) {
  if (id === '#view01-harness') {
    try { window.__view01Harness?.editor?.destroy(); } catch {}
    window.__view01Harness?.wrap?.remove();
    window.__view01Harness = null;
  } else {
    try { window.__view01LazyHarness?.editor?.destroy(); } catch {}
    window.__view01LazyHarness?.wrap?.remove();
    window.__view01LazyHarness = null;
  }
  return true;
}

function installLazyTokenizerHarness(containerSelector) {
  return Promise.all([import('/src/editor.js'), import('/app/tokenizers.js')]).then(([editorModule, tokenizerModule]) => {
    const host = document.querySelector(containerSelector);
    if (!host) throw new Error('Missing lazy harness container: ' + containerSelector);
    const wrap = document.createElement('div');
    wrap.id = 'view01-lazy-harness';
    wrap.style.cssText = 'position:relative;z-index:9998;width:min(320px,90vw);height:190px;margin:6px 0;';
    host.append(wrap);
    const value = 'def add(a, b):\n    return a + b';
    const editor = editorModule.createEditor(wrap, {
      language: 'python',
      value,
      label: 'Blocked lazy tokenizer harness',
      tokenize: tokenizerModule.tokenizers.python,
      autoIndent: false
    });
    const harnessRoot = wrap.querySelector('.code-editor');
    if (harnessRoot) {
      harnessRoot.style.setProperty('height', '170px', 'important');
      harnessRoot.style.setProperty('min-height', '170px', 'important');
    }
    window.__view01LazyHarness = {editor, wrap};
    return new Promise(resolve => setTimeout(() => requestAnimationFrame(() => resolve(true)), 600));
  });
}

function nextPaint() {
  return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))));
}

function learnPrepare() {
  const root = document.querySelector('.checkpoint-editor .code-editor');
  const rect = root?.getBoundingClientRect();
  if (rect && rect.width > 0 && rect.height > 0) return 'editor';
  const tab = document.querySelector('[data-learn-tab="code"]');
  const tabRect = tab?.getBoundingClientRect();
  if (tab && tabRect && tabRect.width > 0 && tabRect.height > 0) {
    tab.click();
    return 'tab';
  }
  return 'wait';
}

function practicePrepare() {
  if (document.body.classList.contains('practice-problem-open')) {
    const root = document.querySelector('#practice-editor .code-editor');
    const rect = root?.getBoundingClientRect();
    if (rect && rect.width > 0 && rect.height > 0) return 'editor';
  }
  const trigger = document.querySelector('#quick-code');
  if (trigger) {
    trigger.click();
    return 'clicked';
  }
  return 'wait';
}

function isTransparent(value) {
  const text = String(value || '').trim().toLowerCase();
  if (!text || text === 'transparent') return true;
  const match = text.match(/rgba?\(([^)]+)\)/);
  if (!match) return false;
  const parts = match[1].split(/[,/\s]+/).filter(Boolean).map(Number);
  return parts.length >= 4 && parts[3] === 0;
}

function assertEditorVisible(snapshot, label) {
  assert.ok(snapshot && snapshot.missing === false, `${label}: no editor (${JSON.stringify(snapshot)})`);
  assert.ok(snapshot.rect[0] > 40 && snapshot.rect[1] > 40, `${label}: editor is not visible (${snapshot.rect.join('x')})`);
  assert.ok(snapshot.value.length > 0, `${label}: draft is empty`);
  assert.equal(snapshot.highlighted, true, `${label}: editor lost its highlighted class (${snapshot.className})`);
}

function assertHighlightedMatch(snapshot, label, expectedValue = null) {
  assertEditorVisible(snapshot, label);
  if (expectedValue !== null) assert.equal(snapshot.value, expectedValue, `${label}: draft changed unexpectedly`);
  assert.equal(snapshot.plain, false, `${label}: unexpected plain fallback class (${snapshot.className})`);
  assert.equal(snapshot.typing, false, `${label}: unexpected typing class (${snapshot.className})`);
  assert.equal(snapshot.highlightVisible, true, `${label}: highlight layer is hidden (${snapshot.highlightDisplay}/${snapshot.highlightVisibility})`);
  assert.equal(snapshot.textVisible, false, `${label}: textarea text is visible over the highlight (${snapshot.inputColor}/${snapshot.inputFill})`);
  assert.equal(snapshot.bothVisible, false, `${label}: both editor layers are visible`);
  assert.equal(snapshot.neitherVisible, false, `${label}: both editor layers are hidden`);
  assert.equal(snapshot.draftMatchesHighlight, true, `${label}: visible highlight does not match the draft`);
  assert.equal(snapshot.visibleMatchesDraft, true, `${label}: visible code does not match the draft`);
  assert.deepEqual(snapshot.diff, {}, `${label}: highlight and textarea typography differ`);
  assert.ok(snapshot.highlightText.length === snapshot.value.length, `${label}: visible highlight length differs from draft`);
}

function assertPlainReadable(snapshot, label, {plain = true, expectedValue = null} = {}) {
  assertEditorVisible(snapshot, label);
  if (expectedValue !== null) assert.equal(snapshot.value, expectedValue, `${label}: plain draft changed unexpectedly`);
  if (plain) assert.equal(snapshot.plain, true, `${label}: still not in plain fallback after tokenizer failure`);
  assert.equal(snapshot.textVisible, true, `${label}: plain text is transparent (${snapshot.inputColor}/${snapshot.inputFill})`);
  assert.equal(snapshot.highlightVisible, false, `${label}: highlight layer still visible (${snapshot.highlightDisplay}/${snapshot.highlightVisibility})`);
  assert.equal(snapshot.bothVisible, false, `${label}: both editor layers are visible`);
  assert.equal(snapshot.neitherVisible, false, `${label}: both editor layers are hidden`);
  assert.equal(snapshot.visibleMatchesDraft, true, `${label}: plain text does not match the draft`);
}

async function waitForVisibleEditor(session, selector, label, {attempts = 350, interval = 100} = {}) {
  await session.waitFor(`(() => { const e=document.querySelector(${JSON.stringify(selector)}); if(!e) return false; const r=e.getBoundingClientRect(); return r.width>0&&r.height>0&&!!e.querySelector('textarea.code-input'); })()`, {attempts, interval});
  return label;
}

async function snapshot(session, selector) {
  return call(session, snapshotEditor, selector);
}

async function resizeViewport(session, width, height) {
  await session.page('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor: 1, mobile: false});
  await sleep(700);
}

async function printSnapshotError(session, selector, label) {
  const state = await snapshot(session, selector);
  return `${label}: ${JSON.stringify(state)}`;
}

async function runSurfaceChecks(session, {surface, rootSelector, harnessContainer, viewport, other, prepareDone = false}) {
  const label = `${viewport.name} ${surface}`;
  // First paint: the editor must already show the draft when it first appears.
  const initial = await snapshot(session, rootSelector);
  assertHighlightedMatch(initial, `${label} first paint`);
  assert.equal(initial.active, false, `${label}: editor was focused before the focus check`);

  // Typing: visible code stays equal to the draft while focused.
  const beforeType = initial.value;
  assert.equal(await call(session, focusEditor, rootSelector, false), true, `${label}: editor could not take focus`);
  await session.page('Input.insertText', {text: TYPING_SAMPLE});
  await sleep(220);
  const typedValue = beforeType + TYPING_SAMPLE;
  const typed = await snapshot(session, rootSelector);
  assertHighlightedMatch(typed, `${label} while typing`, typedValue);
  assert.equal(typed.active, true, `${label}: editor lost focus while typing`);

  // Blur: flush and verify the draft matches the visible code.
  assert.equal(await call(session, blurEditor, rootSelector), true, `${label}: editor could not blur`);
  await sleep(180);
  const blurred = await snapshot(session, rootSelector);
  assertHighlightedMatch(blurred, `${label} after blur`, typedValue);

  // Resize to the other width and back: code remains visible and matches.
  await resizeViewport(session, other.width, other.height);
  if (surface === 'learn' && await call(session, learnPrepare) === 'tab') await sleep(250);
  await waitForVisibleEditor(session, rootSelector, `${label} after resize`);
  const resized = await snapshot(session, rootSelector);
  assertHighlightedMatch(resized, `${label} after resize to ${other.width}`, typedValue);
  await resizeViewport(session, viewport.width, viewport.height);
  if (surface === 'learn' && await call(session, learnPrepare) === 'tab') await sleep(250);
  await waitForVisibleEditor(session, rootSelector, `${label} after resize back`);
  const restored = await snapshot(session, rootSelector);
  assertHighlightedMatch(restored, `${label} after resize back`, typedValue);

  // Long document: typing switches to the readable native layer, then returns
  // to a matching highlight layer when the burst stops.
  assert.equal(await call(session, focusEditor, rootSelector, true), true, `${label}: editor could not select long draft`);
  await session.page('Input.insertText', {text: LONG_DOCUMENT});
  await call(session, nextPaint);
  const duringBurst = await snapshot(session, rootSelector);
  assertEditorVisible(duringBurst, `${label} long typing`);
  if (duringBurst.typing) {
    assertPlainReadable(duringBurst, `${label} long typing`, {plain: false, expectedValue: LONG_DOCUMENT});
  } else {
    assertHighlightedMatch(duringBurst, `${label} long typing`, LONG_DOCUMENT);
  }
  await sleep(400);
  const settledLong = await snapshot(session, rootSelector);
  assertHighlightedMatch(settledLong, `${label} long typing settled`, LONG_DOCUMENT);
  assert.equal(await call(session, blurEditor, rootSelector), true, `${label}: long draft blur failed`);
  await sleep(150);
  assertHighlightedMatch(await snapshot(session, rootSelector), `${label} long typing blurred`, LONG_DOCUMENT);

  // Forced tokenizer failure: paint once, then fail. The live /src/editor.js
  // and /src/editor.css files mount inside the surface container so the
  // surface page CSS still competes, and the current editor source is tested.
  await call(session, ensureLiveEditorStyles);
  await call(session, installFailureHarness, harnessContainer);
  const harnessInitial = await snapshot(session, HARNESS);
  assertHighlightedMatch(harnessInitial, `${label} harness initial`);
  const failedValue = harnessInitial.value + '\nconst afterFailure = true;';
  const immediateFailure = await call(session, failHarnessImmediately, failedValue);
  assert.ok(!immediateFailure.missing, `${label}: immediate failure harness missing`);
  assert.equal(isTransparent(immediateFailure.color), false, `${label}: plain fallback text starts transparent in the failure frame (${immediateFailure.color})`);
  assert.equal(isTransparent(immediateFailure.fill), false, `${label}: plain fallback fill starts transparent in the failure frame (${immediateFailure.fill})`);
  assert.equal(immediateFailure.highlightDisplay, 'none', `${label}: highlight stays displayed in the failure frame (${immediateFailure.highlightDisplay})`);
  assert.equal(immediateFailure.highlightVisibility, 'hidden', `${label}: highlight stays visible in the failure frame (${immediateFailure.highlightVisibility})`);
  assert.equal(immediateFailure.value, failedValue, `${label}: failure frame lost the draft`);
  assert.equal(immediateFailure.highlightText, '', `${label}: failure frame keeps stale highlight text`);
  const failedSnap = await snapshot(session, HARNESS);
  assertPlainReadable(failedSnap, `${label} forced tokenizer failure`, {expectedValue: failedValue});
  assert.equal(failedSnap.highlightText, '', `${label}: stale highlight text stayed in the failed layer`);
  assert.equal(failedSnap.highlightChildren, 0, `${label}: stale highlight nodes stayed in the failed layer`);

  assert.equal(await call(session, focusEditor, HARNESS, false), true, `${label}: failed editor could not take focus`);
  await session.page('Input.insertText', {text: "\nconst typedWhilePlain = '<x>' & \"y\";"});
  await sleep(220);
  const failedTypedValue = failedValue + "\nconst typedWhilePlain = '<x>' & \"y\";";
  const failedTyped = await snapshot(session, HARNESS);
  assertPlainReadable(failedTyped, `${label} failed editor typing`, {expectedValue: failedTypedValue});
  assert.equal(failedTyped.active, true, `${label}: failed editor lost focus while typing`);
  assert.equal(await call(session, blurEditor, HARNESS), true, `${label}: failed editor blur failed`);
  await sleep(160);
  assertPlainReadable(await snapshot(session, HARNESS), `${label} failed editor blurred`, {expectedValue: failedTypedValue});

  await resizeViewport(session, other.width, other.height);
  const failedResized = await snapshot(session, HARNESS);
  assertPlainReadable(failedResized, `${label} failed editor resized to ${other.width}`, {expectedValue: failedTypedValue});
  await resizeViewport(session, viewport.width, viewport.height);
  assertPlainReadable(await snapshot(session, HARNESS), `${label} failed editor resized back`, {expectedValue: failedTypedValue});

  // Recovery is not required for the accepted fallback, but a later valid
  // tokenizer pass must restore the highlight without keeping stale plain state.
  await call(session, configureFailureHarness, false, failedTypedValue + '\n// recovered');
  const recovered = await snapshot(session, HARNESS);
  assertHighlightedMatch(recovered, `${label} tokenizer recovery`, failedTypedValue + '\n// recovered');
  await call(session, destroyHarness, '#view01-harness');
  return label;
}

async function checkPlayground(session, viewport, other) {
  // Before hydration: the static Playground shell must keep its plain editor
  // readable even when the route bundle has not arrived.
  await session.page('Network.setBlockedURLs', {urls: ['*route-index*.bundle.js*']});
  await session.goto(BASE + '/app/');
  await session.waitFor("!!document.querySelector('[data-static-editor] textarea.code-input')", {attempts: 200, interval: 100});
  const firstPaint = await call(session, staticFirstPaint);
  assert.ok(!firstPaint.missing, 'playground static first paint: no static editor');
  assert.ok(firstPaint.value.trim().length > 0, 'playground static first paint: draft is empty');
  assert.ok(firstPaint.rect[0] > 40 && firstPaint.rect[1] > 40, `playground static first paint: hidden (${firstPaint.rect.join('x')})`);
  assert.equal(isTransparent(firstPaint.color), false, `playground static first paint: text is transparent (${firstPaint.color})`);
  assert.equal(isTransparent(firstPaint.fill), false, `playground static first paint: text fill is transparent (${firstPaint.fill})`);
  await session.page('Network.setBlockedURLs', {urls: []});
  session.events.length = 0;
  await session.goto(BASE + '/app/');
  await session.waitFor("document.documentElement.dataset.cfHydrated==='1' && (() => { const e=document.querySelector('.editor-panel .code-editor'); if(!e) return false; const r=e.getBoundingClientRect(); return r.width>0&&r.height>0&&!!e.querySelector('textarea.code-input'); })()", {attempts: 350, interval: 100});

  const rootSelector = '.editor-panel .code-editor';
  await runSurfaceChecks(session, {surface: 'playground', rootSelector, harnessContainer: '#playground-editor-area', viewport, other});

  // A blocked lazy tokenizer module must keep the fallback highlight readable.
  await session.page('Network.setBlockedURLs', {urls: ['*src/languages/python.js*']});
  await call(session, installLazyTokenizerHarness, '#playground-editor-area');
  const lazySnap = await snapshot(session, LAZY_HARNESS);
  assertEditorVisible(lazySnap, `${viewport.name} playground blocked lazy tokenizer`);
  assert.equal(lazySnap.visibleMatchesDraft, true, `${viewport.name} playground blocked lazy tokenizer: visible code does not match draft`);
  assert.equal(lazySnap.highlightText, lazySnap.value, `${viewport.name} playground blocked lazy tokenizer: highlight text differs`);
  await call(session, destroyHarness, '#view01-lazy-harness');
  await session.page('Network.setBlockedURLs', {urls: []});

  const errors = session.consoleErrors();
  assert.deepEqual(errors, [], `playground ${viewport.name}: console errors`);
  console.log(`✓ ${viewport.name} playground: first paint, typing, blur, resize, long typing, forced failure and blocked lazy tokenizer passed`);
}

async function checkLearn(session, viewport, other) {
  await session.goto(BASE + '/app/learn.html');
  await session.waitFor("!!document.querySelector('.lesson-main h1') || !!document.querySelector('.checkpoint-editor .code-editor')", {attempts: 300, interval: 100});
  let ready = false;
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const state = await call(session, learnPrepare);
    if (state === 'editor') { ready = true; break; }
    if (state === 'tab') await sleep(300);
    else await sleep(150);
  }
  assert.ok(ready, `${viewport.name} learn: checkpoint editor did not appear`);
  const rootSelector = '.checkpoint-editor .code-editor';
  await waitForVisibleEditor(session, rootSelector, `${viewport.name} learn`);
  await runSurfaceChecks(session, {surface: 'learn', rootSelector, harnessContainer: '.learn-workbench', viewport, other});
  const errors = session.consoleErrors();
  assert.deepEqual(errors, [], `learn ${viewport.name}: console errors`);
  console.log(`✓ ${viewport.name} learn: first paint, typing, blur, resize, long typing and forced failure passed`);
}

async function checkPractice(session, viewport, other) {
  await session.goto(BASE + '/app/problems-v2.html?mode=problem');
  await session.waitFor("!!document.querySelector('#quick-code') || document.body.classList.contains('practice-problem-open')", {attempts: 300, interval: 100});
  let ready = false;
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const state = await call(session, practicePrepare);
    if (state === 'editor') { ready = true; break; }
    if (state === 'clicked') await sleep(350);
    else await sleep(150);
  }
  assert.ok(ready, `${viewport.name} practice: solution editor did not appear`);
  const rootSelector = '#practice-editor .code-editor';
  await waitForVisibleEditor(session, rootSelector, `${viewport.name} practice`);
  await runSurfaceChecks(session, {surface: 'practice', rootSelector, harnessContainer: '.practice-pad-column', viewport, other});
  const errors = session.consoleErrors();
  assert.deepEqual(errors, [], `practice ${viewport.name}: console errors`);
  console.log(`✓ ${viewport.name} practice: first paint, typing, blur, resize, long typing and forced failure passed`);
}

async function checkViewport(viewport) {
  const other = VIEWPORTS.find(item => item.name !== viewport.name);
  const session = await openBrowser({url: 'about:blank', width: viewport.width, height: viewport.height});
  try {
    await checkPlayground(session, viewport, other);
    await checkLearn(session, viewport, other);
    await checkPractice(session, viewport, other);
  } finally {
    await session.close();
  }
}

console.log(`Editor paint check · ${BASE}`);
for (const viewport of VIEWPORTS) {
  await checkViewport(viewport);
}
console.log(`Editor paint checks passed: ${VIEWPORTS.length} viewports × 3 surfaces.`);
