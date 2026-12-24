// Editor unification check (CF-01/CF-02).
//
// Confirms the shared Codefield editor (workspace-editor.js + src/editor.js)
// owns every learner-facing code-editing surface, including the lesson-loop
// practice cards that used to draw their own textarea, gutter and highlighter.
//
// For each viewport (phone 390x844, desktop 1440x900) with a fresh profile:
//   - opens a lesson with auto-checked practice (fix-off-by-one)
//   - confirms the practice card mounts the shared .code-editor, gutter,
//     highlight layer and Editor tools, with no legacy lesson-loop editor
//   - types the reference solution, runs the tests through the shared editor,
//     confirms the editor locks while tests run, then passes and unlocks
//   - opens Playground, Practice, Documentation Lab, Ruby Trail and Voice and
//     confirms each code field is the same shared editor
//
// Usage: node tools/editor-unification-check.mjs [base-url]
// Default base-url: http://127.0.0.1:8766 (or CODEFIELD_URL).
// Evidence: .cache/qa/editor-unification.json

import {mkdir, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {openBrowser, sleep} from './lib/browser-session.mjs';
import {contentCurriculum} from '../app/content-sdk.js';
import {bundledContent} from '../app/content/index.js';
import {lessonLoopModel} from '../app/lesson-loop.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_BASE = process.env.CODEFIELD_URL || 'http://127.0.0.1:8766';
const VIEWPORTS = Object.freeze([
  Object.freeze({name: 'phone', width: 390, height: 844}),
  Object.freeze({name: 'desktop', width: 1440, height: 900})
]);
const LESSON_ID = 'fix-off-by-one';
const content = contentCurriculum(bundledContent);
const lesson = content.lessons.find(item => item.id === LESSON_ID);
const model = lessonLoopModel(lesson, {projects: content.projects || []});
const practiceItem = model?.practice?.find(item => item.kind === 'debug' && item.solution && item.tests?.length);
if (!lesson || !practiceItem) throw new Error(`Lesson fixture ${LESSON_ID} has no auto-checked debug practice item`);

const SURFACES = Object.freeze([
  Object.freeze({name: 'Playground', path: '/app/index.html', selector: '#editor .code-editor textarea.code-input', waitFor: `!!document.querySelector('#run')`}),
  Object.freeze({name: 'Practice', path: '/app/problems-v2.html?p=two-sum&language=javascript&mode=problem', selector: '#practice-editor .code-editor textarea.code-input'}),
  Object.freeze({name: 'Documentation Lab', path: '/app/documentation-lab.html', selector: '#editor .code-editor textarea.code-input'}),
  Object.freeze({name: 'Ruby Trail', path: '/app/ruby-trail.html', selector: '#editor .code-editor textarea.code-input'}),
  Object.freeze({name: 'Voice workspace', path: '/app/voice.html', selector: '#editor .code-editor textarea.code-input'})
]);

const normalise = value => String(value ?? '').replace(/\r\n?/g, '\n').trimEnd();

const parseArgs = argv => ({
  base: String(argv.find(arg => !arg.startsWith('--')) || DEFAULT_BASE).replace(/\/$/, '')
});

async function runViewport({base, viewport}) {
  const session = await openBrowser({
    url: `${base}/app/learn.html?lesson=${LESSON_ID}&language=python`,
    width: viewport.width,
    height: viewport.height,
    settleMs: 600
  });
  const result = {name: viewport.name, width: viewport.width, height: viewport.height, checks: [], surfaces: [], consoleErrors: []};
  let checkCount = 0;
  const check = (condition, label, detail = '') => {
    checkCount += 1;
    if (!condition) throw new Error(`${viewport.name}: ${label}${detail ? ` :: ${detail}` : ''}`);
    result.checks.push(label);
    console.log(`  ✓ ${viewport.name} ${label}`);
  };
  const collectErrors = tag => {
    const errors = session.consoleErrors();
    if (errors.length) result.consoleErrors.push({tag, errors});
  };
  const ev = async expression => {
    const value = await session.evaluate(expression);
    if (value && typeof value === 'object' && '__error' in value) throw new Error(value.__error);
    return value;
  };
  const waitFor = async (expression, label, {timeout = 30000, interval = 100} = {}) => {
    const started = performance.now();
    while (performance.now() - started < timeout) {
      let ready = false;
      try { ready = await session.evaluate(expression) === true; } catch {}
      if (ready) return;
      await sleep(interval);
    }
    throw new Error(`Timed out waiting for ${label}`);
  };
  const click = async (expression, label) => {
    const clicked = await ev(`(() => { const element = ${expression}; if (!element) return false; element.click(); return true; })()`);
    if (!clicked) throw new Error(`Could not click ${label}`);
  };
  const setCode = async (selector, code, label) => {
    const ok = await ev(`(() => {
      const input = document.querySelector(${JSON.stringify(selector)});
      if (!input) return false;
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set;
      if (setter) setter.call(input, ${JSON.stringify(code)});
      else input.value = ${JSON.stringify(code)};
      input.dispatchEvent(new Event('input', {bubbles: true}));
      return input.value === ${JSON.stringify(code)};
    })()`);
    check(ok === true, `${label} accepts typed code`);
  };
  const overflow = async tag => {
    const value = await ev(`document.documentElement.scrollWidth - document.documentElement.clientWidth`);
    check(Number(value) <= 1, `${tag} adds no horizontal overflow`, `${value}px`);
  };

  try {
    // Part A: the lesson-loop practice card mounts the shared editor.
    const cardSelector = `.lesson-loop-practice[data-practice-id="${practiceItem.id}"]`;
    const editorSelector = `${cardSelector} .lesson-loop-editor .code-editor textarea.code-input`;
    await waitFor(`Boolean(document.querySelector(${JSON.stringify(editorSelector)}))`, 'lesson-loop shared editor mount', {timeout: 30000});
    await waitFor(`(() => {
      const card = document.querySelector(${JSON.stringify(cardSelector)});
      const run = [...(card?.querySelectorAll('.lesson-loop-action') || [])].find(button => button.textContent === 'Run tests');
      const ta = card?.querySelector('.code-editor textarea.code-input');
      return Boolean(run && !run.disabled && ta && ta.getBoundingClientRect().width > 0);
    })()`, 'lesson-loop Run tests enabled after editor mount');

    const mounted = await ev(`(() => {
      const card = document.querySelector(${JSON.stringify(cardSelector)});
      const editor = card?.querySelector('.lesson-loop-editor');
      const code = card?.querySelector('.code-editor');
      const input = code?.querySelector('textarea.code-input');
      const tools = card?.querySelector('.shared-editor-tools');
      const rect = code?.getBoundingClientRect();
      const frame = editor?.getBoundingClientRect();
      return {
        sharedEditor: Boolean(code && input),
        gutter: Boolean(code?.querySelector('.code-gutter')),
        highlight: Boolean(code?.querySelector('.code-highlight')),
        tools: Boolean(tools),
        value: input?.value || '',
        height: Math.round(rect?.height || 0),
        width: Math.round(rect?.width || 0),
        frameWidth: Math.round(frame?.width || 0),
        viewportWidth: innerWidth,
        legacyGutter: Boolean(card?.querySelector('.lesson-loop-editor-gutter')),
        legacyHighlight: Boolean(card?.querySelector('.lesson-loop-editor-highlight')),
        legacyInput: Boolean(card?.querySelector('.lesson-loop-code-input')),
        loading: card?.querySelector('.lesson-loop-editor-loading')?.textContent || ''
      };
    })()`);
    check(mounted.sharedEditor, 'lesson-loop practice code is a shared .code-editor with textarea.code-input', JSON.stringify(mounted));
    check(mounted.gutter && mounted.highlight, 'lesson-loop editor renders the shared gutter and highlight layers');
    check(mounted.tools, 'lesson-loop editor exposes the shared Editor tools panel');
    check(!mounted.legacyGutter && !mounted.legacyHighlight && !mounted.legacyInput && !mounted.loading, 'the legacy lesson-loop editor and loading note are gone', JSON.stringify(mounted));
    check(normalise(mounted.value) === normalise(practiceItem.starter), 'lesson-loop editor starts from the item starter code');
    check(mounted.height >= 180 && mounted.width > 0 && mounted.width <= mounted.viewportWidth && mounted.frameWidth <= mounted.viewportWidth, 'lesson-loop editor keeps a usable, unclipped size', `${mounted.width}x${mounted.height} in ${mounted.viewportWidth}`);
    await overflow('lesson with shared lesson-loop editor');

    // Run failing starter, then the reference solution, through the shared editor.
    await click(`[...document.querySelector(${JSON.stringify(cardSelector)}).querySelectorAll('.lesson-loop-action')].find(button => button.textContent === 'Run tests')`, 'lesson-loop Run tests');
    const locked = await ev(`document.querySelector(${JSON.stringify(editorSelector)})?.disabled === true`);
    check(locked, 'shared editor locks while lesson-loop tests run');
    await waitFor(`/of \\d+ tests passed/.test(document.querySelector(${JSON.stringify(cardSelector)})?.querySelector('.lesson-loop-status')?.textContent || '')`, 'lesson-loop starter test result', {timeout: 90000});
    check(await ev(`document.querySelector(${JSON.stringify(editorSelector)})?.disabled === false`), 'shared editor unlocks after the test run');

    await setCode(editorSelector, practiceItem.solution, 'lesson-loop shared editor');
    await click(`[...document.querySelector(${JSON.stringify(cardSelector)}).querySelectorAll('.lesson-loop-action')].find(button => button.textContent === 'Run tests')`, 'lesson-loop Run tests after fix');
    await waitFor(`(() => {
      const status = document.querySelector(${JSON.stringify(cardSelector)})?.querySelector('.lesson-loop-status');
      const text = status?.textContent || '';
      return text.includes('${practiceItem.tests.length} of ${practiceItem.tests.length} tests passed') && !status.classList.contains('is-wrong');
    })()`, 'lesson-loop reference solution pass', {timeout: 90000});
    const passed = await ev(`(() => {
      const card = document.querySelector(${JSON.stringify(cardSelector)});
      const input = card.querySelector('.code-editor textarea.code-input');
      return {
        status: card.querySelector('.lesson-loop-status')?.textContent || '',
        rows: card.querySelectorAll('.lesson-loop-test-result').length,
        passedRows: card.querySelectorAll('.lesson-loop-test-result.is-correct').length,
        editorValue: input.value,
        disabled: input.disabled
      };
    })()`);
    check(/auto-checked practice evidence/.test(passed.status), 'lesson-loop pass saves auto-checked practice evidence', passed.status);
    check(passed.rows === practiceItem.tests.length && passed.passedRows === practiceItem.tests.length, 'every lesson-loop test row reports passed', JSON.stringify(passed));
    check(normalise(passed.editorValue) === normalise(practiceItem.solution) && passed.disabled === false, 'lesson-loop keeps the edited code and re-enables the shared editor');
    collectErrors('lesson-loop');

    // Part B: other code surfaces use the same shared editor.
    for (const surface of SURFACES) {
      await session.goto(`${base}${surface.path}`);
      try {
        await waitFor(`${surface.waitFor ? `(${surface.waitFor}) && ` : ''}Boolean(document.querySelector(${JSON.stringify(surface.selector)}))`, `${surface.name} shared editor`, {timeout: 30000});
      } catch (error) {
        check(false, `${surface.name} mounts the shared editor`, String(error?.message || error));
      }
      const state = await ev(`(() => {
        const input = document.querySelector(${JSON.stringify(surface.selector)});
        const root = input?.closest('.editor-panel, .panel, main, body');
        const rect = input?.getBoundingClientRect();
        const host = input?.closest('.editor-host');
        const panel = input?.closest('.editor-panel');
        // Playground keeps its own pane toolbar and method atlas; other
        // surfaces expose the shared Editor tools details next to the editor.
        const tools = Boolean(host?.querySelector('.shared-editor-tools')) || Boolean(panel?.querySelector('.cf-static-tools'));
        return {
          found: Boolean(input),
          tools,
          gutter: Boolean(input?.closest('.code-editor')?.querySelector('.code-gutter')),
          width: Math.round(rect?.width || 0),
          height: Math.round(rect?.height || 0),
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          rawCodeTextareas: [...document.querySelectorAll('textarea')].filter(area => /code|solution|starter|pseudocode/i.test((area.getAttribute('aria-label') || '') + ' ' + (area.name || '')) && !area.classList.contains('code-input') && area.getClientRects().length > 0).length
        };
      })()`);
      result.surfaces.push({name: surface.name, ...state});
      check(state.found, `${surface.name} mounts the shared editor`, JSON.stringify(state));
      check(state.gutter, `${surface.name} shared editor shows the shared gutter`, JSON.stringify(state));
      check(state.width > 0 && state.height > 0 && state.overflow <= 1, `${surface.name} shared editor is visible without page overflow`, JSON.stringify(state));
      check(state.rawCodeTextareas === 0, `${surface.name} has no unshared code textarea`, JSON.stringify(state));
      collectErrors(surface.name);
    }

    check(result.consoleErrors.length === 0, 'no runtime console errors on editor surfaces', JSON.stringify(result.consoleErrors).slice(0, 400));
  } catch (error) {
    console.error(`${viewport.name}: ${error?.message || error}`);
    result.error = String(error?.message || error);
  } finally {
    await session.close();
  }
  return {...result, checkCount};
}

async function main() {
  const {base} = parseArgs(process.argv.slice(2));
  const results = [];
  let failed = 0;
  for (const viewport of VIEWPORTS) {
    console.log(`\n${viewport.name} ${viewport.width}x${viewport.height}`);
    const result = await runViewport({base, viewport});
    results.push(result);
    if (result.error) failed += 1;
  }
  const checkCount = results.reduce((total, result) => total + result.checkCount, 0);
  const evidence = {
    check: 'editor-unification',
    base,
    lesson: LESSON_ID,
    practiceItem: practiceItem.id,
    ranAt: new Date().toISOString(),
    checks: checkCount,
    failed,
    viewports: results.map(({checks, ...rest}) => ({...rest, checkCount: rest.checkCount ?? checks?.length ?? 0}))
  };
  const evidenceDir = path.join(ROOT, '.cache', 'qa');
  await mkdir(evidenceDir, {recursive: true});
  await writeFile(path.join(evidenceDir, 'editor-unification.json'), JSON.stringify(evidence, null, 2));
  if (failed) {
    console.error(`\nEditor unification check failed: ${failed} viewport(s) had errors.`);
    process.exit(1);
  }
  console.log(`\nEditor unification check passed: ${checkCount} checks across ${VIEWPORTS.length} viewports.`);
  console.log('Evidence: .cache/qa/editor-unification.json');
}

await main();
