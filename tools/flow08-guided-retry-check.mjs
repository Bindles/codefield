// FLOW08 · Guided retry for the first three Learn lessons.
//
// Runs a fresh browser profile at phone and desktop widths. For each lesson in
// the default JavaScript sequence (welcome -> reading-code -> values-types), it
// submits both common wrong answers and checks:
//   - a distinct targeted hint appears for that mistake
//   - a smaller worked example is visible and correct
//   - the learner's code stays intact and "Retry with my code" focuses it
//   - the full solution stays hidden until the explicit Show solution control
//   - the lesson still passes after the learner fixes the code
//
// Usage:
//   node tools/flow08-guided-retry-check.mjs [base-url] [--source]
// Default base-url: http://127.0.0.1:8766 (or CODEFIELD_URL).
// --source serves repo modules directly for pre-build checks.

import assert from 'node:assert/strict';
import http from 'node:http';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {existsSync, statSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {openBrowser, sleep} from './lib/browser-session.mjs';
import {curriculum, guidedRetryFor} from '../app/curriculum.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_BASE = process.env.CODEFIELD_URL || 'http://127.0.0.1:8766';
const VIEWPORTS = Object.freeze([
  Object.freeze({name: 'phone', width: 390, height: 844}),
  Object.freeze({name: 'desktop', width: 1440, height: 900})
]);
const FIRST_LOOP = Object.freeze(['welcome', 'reading-code', 'values-types']);
const LESSONS = new Map(curriculum.lessons.map(lesson => [lesson.id, lesson]));
const EVIDENCE_PATH = path.join(ROOT, '.cache/qa/flow08-guided-retry.json');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.wasm': 'application/wasm'
};

function startSourceServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer(async (req, res) => {
      try {
        const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
        let target = path.join(ROOT, pathname === '/' ? '/app/learn.html' : pathname);
        if (!target.startsWith(ROOT + path.sep) && target !== ROOT) {
          res.writeHead(403).end('Forbidden');
          return;
        }
        if (!existsSync(target)) {
          res.writeHead(404).end('Not found');
          return;
        }
        if (statSync(target).isDirectory()) target = path.join(target, 'index.html');
        if (!existsSync(target)) {
          res.writeHead(404).end('Not found');
          return;
        }
        if (pathname === '/app/learn.html') {
          let html = await readFile(target, 'utf8');
          html = html.replace(
            /<script type="module" src="\.\/route-learn\.[^"]+"[^>]*><\/script>/,
            '<script type="module" src="./unified-nav.js"></script><script type="module" src="./appearance.js"></script><script type="module" src="./learn.js"></script>'
          );
          html = html.replace('</head>', '<link rel="stylesheet" href="./learn-redesign.css">\n</head>');
          res.writeHead(200, {'Content-Type': MIME['.html'], 'Cache-Control': 'no-store'}).end(html);
          return;
        }
        const body = await readFile(target);
        res.writeHead(200, {
          'Content-Type': MIME[path.extname(target).toLowerCase()] || 'application/octet-stream',
          'Cache-Control': 'no-store'
        }).end(body);
      } catch (error) {
        res.writeHead(500).end(String(error?.message || error));
      }
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const {port} = server.address();
      resolve({server, base: `http://127.0.0.1:${port}`});
    });
  });
}

function parseArgs(argv) {
  const sourceMode = argv.includes('--source') || process.env.CODEFIELD_SOURCE === '1';
  const explicitBase = argv.find(arg => !arg.startsWith('--'));
  return {
    sourceMode,
    base: String(explicitBase || (sourceMode ? '' : DEFAULT_BASE)).replace(/\/$/, '')
  };
}

const normalise = value => String(value ?? '').replace(/\r\n?/g, '\n').trimEnd();

async function runViewport({base, viewport}) {
  const session = await openBrowser({
    url: `${base}/app/learn.html?lesson=welcome&language=javascript`,
    width: viewport.width,
    height: viewport.height,
    settleMs: 600
  });
  const result = {
    name: viewport.name,
    width: viewport.width,
    height: viewport.height,
    lessons: [],
    consoleErrors: [],
    pageOverflow: []
  };
  const ev = async expression => {
    const value = await session.evaluate(expression);
    if (value && typeof value === 'object' && '__error' in value) throw new Error(value.__error);
    return value;
  };
  const waitFor = async (expression, label, {timeout = 25000, interval = 100} = {}) => {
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
    const clicked = await ev(`(() => {
      const element = ${expression};
      if (!element) return {ok: false, reason: 'not found'};
      const rect = element.getBoundingClientRect();
      if (!(rect.width > 0 && rect.height > 0)) return {ok: false, reason: 'not visible', rect: [rect.width, rect.height]};
      if (element.disabled) return {ok: false, reason: 'disabled'};
      element.scrollIntoView({block: 'center', inline: 'nearest'});
      element.click();
      return {ok: true, text: String(element.innerText || element.getAttribute('aria-label') || '').trim().slice(0, 100)};
    })()`);
    if (!clicked?.ok) throw new Error(`Could not click ${label}: ${JSON.stringify(clicked)}`);
    return clicked;
  };
  const setCode = async code => {
    const selector = '.checkpoint-editor textarea';
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const focused = await ev(`(() => {
        const input = document.querySelector(${JSON.stringify(selector)});
        if (!input) return false;
        input.focus();
        input.select();
        return true;
      })()`);
      if (!focused) throw new Error('Checkpoint editor textarea is missing');
      await sleep(60);
      await session.page('Input.insertText', {text: code});
      for (let poll = 0; poll < 12; poll += 1) {
        const value = String(await ev(`document.querySelector(${JSON.stringify(selector)})?.value ?? ''`) ?? '');
        if (value.trimEnd() === code.trimEnd()) {
          await sleep(150);
          return value;
        }
        await sleep(50);
      }
    }
    throw new Error('The checkpoint editor did not accept the code change');
  };
  const switchTab = async tab => {
    if (viewport.width > 480) return;
    if (await ev(`document.body.dataset.learnTab === ${JSON.stringify(tab)}`) === true) return;
    await click(`[...document.querySelectorAll('[data-learn-tab="${tab}"]')].find(el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; })`, `${tab} tab`);
    await waitFor(`document.body.dataset.learnTab === ${JSON.stringify(tab)}`, `the ${tab} tab`);
  };
  const runAndWaitForFail = async (mistake, lesson) => {
    await click(`document.querySelector('.checkpoint-actions .run')`, 'Run & check');
    await waitFor(`(() => {
      const panel = document.querySelector('[data-guided-retry]');
      const result = document.querySelector('.checkpoint-result.fail');
      const run = document.querySelector('.checkpoint-actions .run');
      if (!panel || panel.hidden || !result || !run || run.disabled) return false;
      return panel.dataset.guidedRetryId === ${JSON.stringify(mistake.id)}
        && panel.dataset.guidedRetryState === 'mistake';
    })()`, `${lesson.id} guided retry for ${mistake.id}`, {timeout: 30000});
  };
  const inspectRetry = async () => ev(`(() => {
    const panel = document.querySelector('[data-guided-retry]');
    const example = panel?.querySelector('[data-guided-retry-example]');
    const code = panel?.querySelector('[data-guided-example-code]');
    const output = panel?.querySelector('[data-guided-example-output]');
    const solutionBox = document.querySelector('.solution-box');
    const solutionPre = solutionBox?.querySelector('pre');
    if (panel) panel.scrollIntoView({block: 'center', inline: 'nearest'});
    const visible = element => {
      if (!element) return false;
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      return !element.hidden && style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 1 && rect.height > 1;
    };
    const rect = panel?.getBoundingClientRect();
    return {
      hidden: panel?.hidden ?? true,
      state: panel?.dataset.guidedRetryState || '',
      id: panel?.dataset.guidedRetryId || '',
      mistakeId: panel?.dataset.mistakeId || '',
      title: panel?.querySelector('[data-guided-retry-title]')?.textContent || '',
      hint: panel?.querySelector('[data-guided-retry-hint]')?.textContent || '',
      panelVisible: visible(panel),
      panelRect: rect ? {top: Math.round(rect.top), bottom: Math.round(rect.bottom), width: Math.round(rect.width)} : null,
      exampleOpen: example?.open === true,
      exampleVisible: visible(example),
      exampleTitle: panel?.querySelector('[data-guided-example-title]')?.textContent || '',
      exampleCode: code?.textContent || '',
      exampleOutput: output?.textContent || '',
      exampleNote: panel?.querySelector('[data-guided-example-note]')?.textContent || '',
      exampleCodeVisible: visible(code),
      exampleOutputVisible: visible(output),
      retryButton: panel?.querySelector('[data-guided-retry-action]')?.textContent || '',
      retryButtonVisible: Boolean(panel?.querySelector('[data-guided-retry-action]') && visible(panel.querySelector('[data-guided-retry-action]'))),
      codeValue: document.querySelector('.checkpoint-editor textarea')?.value ?? '',
      solutionHidden: solutionBox ? solutionBox.hidden : null,
      solutionVisible: visible(solutionBox),
      solutionCode: solutionPre?.textContent || '',
      solutionButton: [...document.querySelectorAll('.checkpoint-actions button')].find(button => /Show solution|Hide solution/i.test(button.textContent || ''))?.textContent || '',
      activeClass: document.activeElement?.className || '',
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
    };
  })()`);

  try {
    for (const [index, id] of FIRST_LOOP.entries()) {
      const lesson = LESSONS.get(id);
      assert.ok(lesson, 'lesson exists: ' + id);
      const checkpoint = lesson.checkpoint;
      const expected = checkpoint.expect.kind === 'output' ? String(checkpoint.expect.value) : '';
      await waitFor(`(() => {
        const h1 = document.querySelector('.lesson-main h1');
        const prerequisite = document.querySelector('.lesson-prerequisites');
        return h1?.textContent.trim() === ${JSON.stringify(lesson.title)}
          && prerequisite?.dataset.lessonPrerequisites === ${JSON.stringify(id)};
      })()`, `${lesson.title} loaded`);
      await switchTab('code');
      await waitFor(`(() => {
        const input = document.querySelector('.checkpoint-editor textarea');
        const run = document.querySelector('.checkpoint-actions .run');
        if (!input || !run) return false;
        const ir = input.getBoundingClientRect();
        const rr = run.getBoundingClientRect();
        return ir.width > 0 && ir.height > 0 && rr.width > 0 && rr.height > 0 && !run.disabled;
      })()`, `${id} checkpoint editor`);

      const lessonRun = {id, title: lesson.title, mistakes: [], fixed: ''};
      const seenHints = new Set();
      for (const mistake of checkpoint.guidedRetry.mistakes) {
        const scriptResult = await ev(`(() => {
          const code = ${JSON.stringify(mistake.exampleCode)};
          const output = [];
          const original = console.log;
          console.log = (...args) => output.push(args.map(value => typeof value === 'string' ? value : String(value)).join(' '));
          try {
            new Function(code)();
            return {ok: true, output: output.join('\\n'), error: ''};
          } catch (error) {
            return {ok: false, output: output.join('\\n'), error: error.name + ': ' + error.message};
          } finally {
            console.log = original;
          }
        })()`);
        const wrong = !scriptResult.ok ? {ok: false, output: '', error: scriptResult.error} : {ok: true, output: scriptResult.output, error: ''};
        const matched = guidedRetryFor(lesson, {code: mistake.exampleCode, ...wrong, expected});
        assert.equal(matched?.mistakeId, mistake.id, `${mistake.id} metadata matches its wrong answer`);

        await setCode(mistake.exampleCode);
        const beforeRun = await ev(`document.querySelector('.checkpoint-editor textarea')?.value ?? ''`);
        await runAndWaitForFail(mistake, lesson);
        const panel = await inspectRetry();
        assert.equal(panel.hidden, false, `${mistake.id} guided retry stays visible`);
        assert.equal(panel.state, 'mistake', `${mistake.id} is the matched mistake state`);
        assert.equal(panel.id, mistake.id, `${mistake.id} retry id`);
        assert.equal(panel.mistakeId, mistake.id, `${mistake.id} data mistake id`);
        assert.equal(panel.panelVisible, true, `${mistake.id} panel is rendered`);
        assert.equal(panel.title, mistake.label, `${mistake.id} label matches`);
        assert.equal(/\{(expected|actual|error)\}/.test(panel.hint), false, `${mistake.id} hint placeholders resolve`);
        for (const keyword of mistake.keywords) {
          assert.ok(panel.hint.toLowerCase().includes(keyword.toLowerCase()), `${mistake.id} hint includes "${keyword}": ${panel.hint}`);
        }
        assert.equal(seenHints.has(panel.hint), false, `${mistake.id} hint is distinct from the other mistake`);
        seenHints.add(panel.hint);
        assert.equal(panel.exampleOpen, true, `${mistake.id} worked example opens`);
        assert.equal(panel.exampleVisible, true, `${mistake.id} worked example is visible`);
        assert.equal(panel.exampleCodeVisible, true, `${mistake.id} worked example code is visible`);
        assert.equal(panel.exampleOutputVisible, true, `${mistake.id} worked example output is visible`);
        assert.equal(panel.exampleTitle, mistake.worked.title);
        assert.equal(normalise(panel.exampleCode), normalise(mistake.worked.code));
        assert.equal(normalise(panel.exampleOutput), normalise(mistake.worked.output));
        assert.equal(panel.exampleNote, mistake.worked.note);
        assert.equal(normalise(panel.codeValue), normalise(mistake.exampleCode), `${mistake.id} learner code is unchanged after wrong answer`);
        assert.equal(normalise(beforeRun), normalise(mistake.exampleCode), `${mistake.id} code was set before run`);
        assert.equal(panel.solutionHidden, true, `${mistake.id} full solution stays hidden automatically`);
        assert.equal(panel.solutionVisible, false, `${mistake.id} solution box is not visible before the explicit control`);
        assert.equal(panel.retryButtonVisible, true, `${mistake.id} retry button is visible`);
        assert.ok(panel.overflow <= 1, `${mistake.id} adds no horizontal overflow (${panel.overflow}px)`);
        result.pageOverflow.push({lesson: id, mistake: mistake.id, px: panel.overflow});

        // "Retry with my code" must focus the editor without rewriting it.
        await click(`document.querySelector('[data-guided-retry] [data-guided-retry-action]')`, 'Retry with my code');
        await waitFor(`document.activeElement?.classList?.contains('code-input') === true`, 'editor focus after Retry with my code');
        const afterRetryFocus = await ev(`document.querySelector('.checkpoint-editor textarea')?.value ?? ''`);
        assert.equal(normalise(afterRetryFocus), normalise(mistake.exampleCode), `${mistake.id} retry button keeps the code`);

        // The full solution is optional and only opens through the explicit control.
        await click(`[...document.querySelectorAll('.checkpoint-actions button')].find(button => button.textContent.trim() === 'Show solution')`, 'Show solution');
        await waitFor(`(() => {
          const box = document.querySelector('.solution-box');
          return Boolean(box && !box.hidden && box.querySelector('pre')?.textContent.trim() === ${JSON.stringify(checkpoint.solution.trim())});
        })()`, `${mistake.id} explicit optional solution`);
        const shown = await inspectRetry();
        assert.equal(shown.solutionVisible, true, `${mistake.id} explicit solution is visible`);
        assert.equal(normalise(shown.solutionCode), normalise(checkpoint.solution), `${mistake.id} explicit solution content matches`);
        assert.equal(normalise(shown.codeValue), normalise(mistake.exampleCode), `${mistake.id} showing the solution does not overwrite the draft`);
        await click(`[...document.querySelectorAll('.checkpoint-actions button')].find(button => button.textContent.trim() === 'Hide solution')`, 'Hide solution');
        await waitFor(`document.querySelector('.solution-box')?.hidden === true`, `${mistake.id} solution can be hidden again`);

        lessonRun.mistakes.push({
          id: mistake.id,
          hint: panel.hint,
          workedExample: mistake.worked.code,
          workedOutput: mistake.worked.output,
          codePreserved: true,
          explicitSolutionOptional: true
        });
        console.log(`  ✓ ${viewport.name} ${id} / ${mistake.id}: targeted hint, worked example, draft kept, solution optional`);
      }

      // Fix the code and finish the lesson: the guided retry clears on a pass.
      await setCode(checkpoint.solution);
      await click(`document.querySelector('.checkpoint-actions .run')`, 'Run & check after fixing');
      await waitFor(`(() => {
        const result = document.querySelector('.checkpoint-result.pass');
        const panel = document.querySelector('[data-guided-retry]');
        const run = document.querySelector('.checkpoint-actions .run');
        return Boolean(result && panel?.hidden === true && run && !run.disabled);
      })()`, `${id} passing retry`, {timeout: 30000});
      const fixed = await ev(`(() => ({
        result: document.querySelector('.checkpoint-result')?.textContent || '',
        draft: document.querySelector('.checkpoint-editor textarea')?.value || '',
        retryHidden: document.querySelector('[data-guided-retry]')?.hidden === true,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
      }))()`);
      assert.match(fixed.result, /First pass|Passed|Bug fixed/);
      assert.equal(normalise(fixed.draft), normalise(checkpoint.solution));
      assert.equal(fixed.retryHidden, true);
      assert.ok(fixed.overflow <= 1, `${id} passing state adds no horizontal overflow (${fixed.overflow}px)`);
      lessonRun.fixed = 'pass';
      result.lessons.push(lessonRun);

      if (index < FIRST_LOOP.length - 1) {
        await switchTab('lesson');
        const nextId = FIRST_LOOP[index + 1];
        const nextLesson = LESSONS.get(nextId);
        await waitFor(`[...document.querySelectorAll('.lesson-foot .pill-button.next')].some(el => el.textContent.includes(${JSON.stringify(nextLesson.title)}))`, 'Next lesson button');
        await click(`[...document.querySelectorAll('.lesson-foot .pill-button.next')].find(el => el.textContent.includes(${JSON.stringify(nextLesson.title)}))`, 'Next lesson');
      }
    }

    const errors = session.consoleErrors();
    result.consoleErrors = errors;
    assert.deepEqual(errors, [], 'console errors: ' + errors.join(' | '));
    assert.equal(result.lessons.length, FIRST_LOOP.length);
    return result;
  } finally {
    await session.close();
  }
}

async function main() {
  const {base: requestedBase, sourceMode} = parseArgs(process.argv.slice(2));
  let harness = null;
  const base = sourceMode ? (harness = await startSourceServer()).base : requestedBase;
  const results = {generatedAt: new Date().toISOString(), base, sourceMode, viewports: []};
  try {
    for (const viewport of VIEWPORTS) {
      console.log(`Viewport ${viewport.name} ${viewport.width}x${viewport.height}`);
      results.viewports.push(await runViewport({base, viewport}));
    }
    await mkdir(path.dirname(EVIDENCE_PATH), {recursive: true});
    await writeFile(EVIDENCE_PATH, JSON.stringify(results, null, 2) + '\n');
    const mistakeCount = results.viewports.reduce((total, viewport) => total + viewport.lessons.reduce((sum, lesson) => sum + lesson.mistakes.length, 0), 0);
    console.log(`Guided retry check passed: ${mistakeCount} mistake cases across ${results.viewports.length} viewports (${results.viewports.length * FIRST_LOOP.length} lesson visits).`);
    console.log('Evidence: .cache/qa/flow08-guided-retry.json');
  } finally {
    if (harness) await new Promise(resolve => harness.server.close(resolve));
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    console.error('Guided retry check failed:', error?.stack || error);
    process.exitCode = 1;
  });
}
