// FLOW07 · First three Learn lessons: predict, observe, change one thing, rerun.
//
// Runs a fresh browser profile at phone and desktop widths. For each lesson in
// the default JavaScript sequence (welcome -> reading-code -> values-types) it:
//   - checks the prerequisite callout and prior-lesson link
//   - submits and records a prediction
//   - runs the checkpoint solution and reads observed values + replay
//   - applies the lesson's one-change edit, reruns and reads the new output
//   - checks the draft is preserved and the page has no horizontal overflow
//
// Usage:
//   node tools/learn-first-loop-check.mjs [base-url] [--source]
// Default base-url: http://127.0.0.1:8766 (or CODEFIELD_URL).
// --source serves the repo's Learn modules directly (pre-build verification).
// Evidence: .cache/qa/learn-first-loop.json

import assert from 'node:assert/strict';
import http from 'node:http';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {existsSync, statSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {openBrowser, sleep} from './lib/browser-session.mjs';
import {curriculum} from '../app/curriculum.js';
import {predictionForLesson} from '../app/prediction-lock.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DEFAULT_BASE = process.env.CODEFIELD_URL || 'http://127.0.0.1:8766';
export const VIEWPORTS = Object.freeze([
  Object.freeze({name: 'phone', width: 390, height: 844}),
  Object.freeze({name: 'desktop', width: 1440, height: 900})
]);
export const FIRST_LOOP_IDS = Object.freeze(['welcome', 'reading-code', 'values-types']);
const LESSONS = new Map(curriculum.lessons.map(lesson => [lesson.id, lesson]));
const EVIDENCE_PATH = path.join(ROOT, '.cache/qa/learn-first-loop.json');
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

/** Serve app files directly with learn.js as a module for pre-build checks. */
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

function normaliseOutput(value) {
  return String(value ?? '').replace(/\r\n?/g, '\n').trim();
}

function parseArgs(argv) {
  const sourceMode = argv.includes('--source') || process.env.CODEFIELD_SOURCE === '1';
  const explicitBase = argv.find(arg => !arg.startsWith('--'));
  return {
    sourceMode,
    base: String(explicitBase || (sourceMode ? '' : DEFAULT_BASE)).replace(/\/$/, '')
  };
}

async function runViewport({base, viewport}) {
  const session = await openBrowser({
    url: `${base}/app/learn.html?lesson=welcome&language=javascript`,
    width: viewport.width,
    height: viewport.height,
    settleMs: 600
  });
  const run = {
    name: viewport.name,
    width: viewport.width,
    height: viewport.height,
    lessons: [],
    consoleErrors: [],
    pageOverflow: []
  };

  const ev = async expression => {
    const result = await session.evaluate(expression);
    if (result && typeof result === 'object' && '__error' in result) throw new Error(result.__error);
    return result;
  };
  const waitFor = async (expression, label, {timeout = 20000, interval = 100} = {}) => {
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
      return {ok: true, text: String(element.innerText || element.getAttribute('aria-label') || '').trim().slice(0, 80)};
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
          await sleep(120);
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

  try {
    for (const [index, id] of FIRST_LOOP_IDS.entries()) {
      const lesson = LESSONS.get(id);
      assert.ok(lesson, 'lesson exists: ' + id);
      const lock = predictionForLesson(lesson);
      assert.ok(lock, 'prediction exists: ' + id);
      const checkpoint = lesson.checkpoint;
      const change = checkpoint.changeOne;
      assert.ok(change, 'change-one metadata exists: ' + id);

      await waitFor(`(() => {
        const h1 = document.querySelector('.lesson-main h1');
        const prerequisite = document.querySelector('.lesson-prerequisites');
        return h1?.textContent.trim() === ${JSON.stringify(lesson.title)}
          && prerequisite?.dataset.lessonPrerequisites === ${JSON.stringify(id)}
          && document.querySelector('#path-open-label')?.textContent.trim() === ${JSON.stringify(`Start here · ${index + 1} of 3`)};
      })()`, `${lesson.title} with prerequisites and path position`);

      await switchTab('lesson');
      const intro = await ev(`(() => {
        const visible = element => {
          if (!element) return false;
          const rect = element.getBoundingClientRect();
          const style = getComputedStyle(element);
          return rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden';
        };
        const prereq = document.querySelector('.lesson-prerequisites');
        const prediction = document.querySelector('.prediction-lock');
        const prompt = document.querySelector('.prediction-prompt');
        const link = document.querySelector('.lesson-prerequisite-link');
        return {
          prereqVisible: visible(prereq),
          prereqText: (prereq?.innerText || '').trim(),
          linkVisible: link ? visible(link) : false,
          linkHref: link?.getAttribute('href') || '',
          linkTarget: link?.dataset.prerequisiteLink || '',
          predictionVisible: visible(prediction),
          predictionPrompt: (prompt?.textContent || '').trim(),
          predictionId: prediction?.dataset.predictionId || '',
          predictionStatus: prediction?.dataset.predictionStatus || '',
          predictionOptions: [...document.querySelectorAll('.prediction-option')].length
        };
      })()`);
      assert.equal(intro.prereqVisible, true, id + ' prerequisites are visible');
      assert.match(intro.prereqText, /PREREQUISITES/i);
      assert.ok(intro.prereqText.includes(lesson.prerequisites[0].text), id + ' shows prerequisite text');
      const priorId = lesson.prerequisites.find(item => item.lessonId)?.lessonId || '';
      if (priorId) {
        assert.equal(intro.linkVisible, true, id + ' prerequisite link is visible');
        assert.equal(intro.linkTarget, priorId);
        assert.ok(intro.linkHref.includes('lesson=' + priorId), id + ' prerequisite link points at ' + priorId);
      }
      assert.equal(intro.predictionVisible, true, id + ' prediction is visible');
      assert.equal(intro.predictionPrompt, lock.prompt);
      assert.equal(intro.predictionId, lock.id);
      assert.equal(intro.predictionStatus, 'open');
      assert.equal(intro.predictionOptions, lock.options.length);

      await click(`[...document.querySelectorAll('.prediction-option input[type="radio"]')][${lock.answer}]`, 'prediction option');
      await click(`document.querySelector('.prediction-primary')`, 'Lock prediction');
      await waitFor(`(() => {
        const lock = document.querySelector('.prediction-lock');
        const button = [...document.querySelectorAll('.prediction-actions button')].find(el => el.textContent.trim() === 'Reveal answer');
        return lock?.dataset.predictionStatus === 'correct' && Boolean(button);
      })()`, 'the committed prediction');
      await click(`[...document.querySelectorAll('.prediction-actions button')].find(el => el.textContent.trim() === 'Reveal answer')`, 'Reveal answer');
      await waitFor(`Boolean(document.querySelector('.prediction-answer')?.innerText.trim())`, 'the revealed prediction answer');
      const prediction = await ev(`(() => {
        let evidence = null;
        try {
          const state = JSON.parse(localStorage.getItem('codefield.learner.v1') || '{}');
          const events = Object.values(state.activity || {});
          evidence = events.find(event => event?.kind === 'learning.evidence'
            && event.meta?.level === 'predict'
            && String(event.meta?.sourceId || '').startsWith(${JSON.stringify(id + '::predict')})) || null;
        } catch {}
        return {
          status: document.querySelector('.prediction-lock')?.dataset.predictionStatus || '',
          answer: document.querySelector('.prediction-answer')?.innerText || '',
          evidence: evidence ? {level: evidence.meta.level, result: evidence.meta.result, sourceId: evidence.meta.sourceId, conceptId: evidence.meta.conceptId} : null
        };
      })()`);
      assert.equal(prediction.status, 'correct');
      assert.ok(prediction.answer.includes(lock.answerText), id + ' revealed answer matches');
      assert.ok(prediction.evidence, id + ' prediction is recorded in the learner ledger');
      assert.equal(prediction.evidence.level, 'predict');
      assert.equal(prediction.evidence.result, 'pass');

      await switchTab('code');
      await waitFor(`(() => {
        const input = document.querySelector('.checkpoint-editor textarea');
        const run = document.querySelector('.checkpoint-actions .run');
        if (!input || !run) return false;
        const rect = input.getBoundingClientRect();
        const runRect = run.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && runRect.width > 0 && runRect.height > 0 && !run.disabled;
      })()`, id + ' checkpoint editor');

      const guidance = await ev(`(() => {
        const hint = document.querySelector('.checkpoint-change-one');
        const visible = element => {
          if (!element) return false;
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0;
        };
        return {
          visible: visible(hint),
          text: hint?.textContent || '',
          changeOne: hint?.dataset.changeOne || '',
          find: hint?.dataset.changeFind || '',
          replace: hint?.dataset.changeReplace || '',
          expected: hint?.dataset.changeExpected || ''
        };
      })()`);
      assert.equal(guidance.visible, true, id + ' change-one guidance is visible');
      assert.equal(guidance.changeOne, change.text);
      assert.equal(guidance.find, change.find);
      assert.equal(guidance.replace, change.replace);
      assert.equal(guidance.expected, change.expected);

      await setCode(checkpoint.solution);
      await click(`document.querySelector('.checkpoint-actions .run')`, 'Run & check');
      await waitFor(`(() => {
        const replay = document.querySelector('.checkpoint-replay-host .cpr');
        const result = document.querySelector('.checkpoint-result.pass');
        const observed = replay?.querySelector('[data-observed-output]');
        const run = document.querySelector('.checkpoint-actions .run');
        if (!replay || replay.hidden || replay.dataset.state !== 'pass' || !result || !observed || !run || run.disabled) return false;
        return observed.textContent.trim() === ${JSON.stringify(normaliseOutput(checkpoint.expect.value))};
      })()`, id + ' passing checkpoint replay with observed values', {timeout: 30000});
      await waitFor(`(() => {
        try {
          const drafts = JSON.parse(localStorage.getItem('codefield.learner.v1') || '{}').drafts || {};
          const key = Object.keys(drafts).find(item => item === 'learn:' + ${JSON.stringify(id)} || item.startsWith('learn:' + ${JSON.stringify(id)} + ':'));
          return String(drafts[key]?.code || '').trimEnd() === ${JSON.stringify(checkpoint.solution.trimEnd())};
        } catch { return false; }
      })()`, id + ' saved first draft');
      const firstRun = await ev(`(() => {
        const replay = document.querySelector('.checkpoint-replay-host .cpr');
        const observed = replay?.querySelector('[data-observed-values]');
        const next = document.querySelector('.checkpoint-change-next');
        const rect = observed?.getBoundingClientRect();
        let draft = '';
        try {
          const drafts = JSON.parse(localStorage.getItem('codefield.learner.v1') || '{}').drafts || {};
          const key = Object.keys(drafts).find(item => item === 'learn:' + ${JSON.stringify(id)} || item.startsWith('learn:' + ${JSON.stringify(id)} + ':'));
          draft = String(drafts[key]?.code || '');
        } catch {}
        return {
          result: document.querySelector('.checkpoint-result')?.innerText.trim() || '',
          state: replay?.dataset.state || '',
          caption: replay?.querySelector('.cpr-caption')?.innerText || '',
          observedVisible: Boolean(rect && rect.width > 0 && rect.height > 0),
          observedText: replay?.querySelector('[data-observed-output]')?.textContent || '',
          observedVariables: replay?.querySelector('[data-observed-variables]')?.innerText || '',
          nextVisible: Boolean(next && !next.hidden && next.getBoundingClientRect().height > 0),
          nextText: next?.textContent || '',
          draft,
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
        };
      })()`);
      assert.equal(firstRun.state, 'pass');
      assert.match(firstRun.result, /First pass|Passed/);
      assert.match(firstRun.caption, /match/i);
      assert.equal(firstRun.observedVisible, true, id + ' observed values are visible');
      assert.equal(normaliseOutput(firstRun.observedText), normaliseOutput(checkpoint.expect.value));
      assert.equal(firstRun.nextVisible, true, id + ' follow-up change-one hint is visible');
      assert.ok(firstRun.nextText.includes(change.text));
      assert.equal(firstRun.draft.trimEnd(), checkpoint.solution.trimEnd(), id + ' first draft is saved');
      run.pageOverflow.push({lesson: id, stage: 'first-run', px: firstRun.overflow});
      assert.ok(firstRun.overflow <= 1, id + ' phone page overflows horizontally by ' + firstRun.overflow + 'px');

      const changedCode = checkpoint.solution.replace(change.find, change.replace);
      assert.notEqual(changedCode, checkpoint.solution);
      await setCode(changedCode);
      await click(`document.querySelector('.checkpoint-actions .run')`, 'Run & check after one change');
      await waitFor(`(() => {
        const replay = document.querySelector('.checkpoint-replay-host .cpr');
        const result = document.querySelector('.checkpoint-result.fail');
        const observed = replay?.querySelector('[data-observed-output]');
        const run = document.querySelector('.checkpoint-actions .run');
        if (!replay || replay.hidden || replay.dataset.state !== 'fail' || !result || !observed || !run || run.disabled) return false;
        return observed.textContent.trim() === ${JSON.stringify(normaliseOutput(change.expected))};
      })()`, id + ' changed rerun replay with new observed values', {timeout: 30000});
      await waitFor(`(() => {
        try {
          const drafts = JSON.parse(localStorage.getItem('codefield.learner.v1') || '{}').drafts || {};
          const key = Object.keys(drafts).find(item => item === 'learn:' + ${JSON.stringify(id)} || item.startsWith('learn:' + ${JSON.stringify(id)} + ':'));
          return String(drafts[key]?.code || '').trimEnd() === ${JSON.stringify(changedCode.trimEnd())};
        } catch { return false; }
      })()`, id + ' saved changed draft');
      const secondRun = await ev(`(() => {
        const replay = document.querySelector('.checkpoint-replay-host .cpr');
        const observed = replay?.querySelector('[data-observed-output]');
        const textarea = document.querySelector('.checkpoint-editor textarea');
        let draft = '';
        try {
          const drafts = JSON.parse(localStorage.getItem('codefield.learner.v1') || '{}').drafts || {};
          const key = Object.keys(drafts).find(item => item === 'learn:' + ${JSON.stringify(id)} || item.startsWith('learn:' + ${JSON.stringify(id)} + ':'));
          draft = String(drafts[key]?.code || '');
        } catch {}
        const rect = observed?.getBoundingClientRect();
        return {
          result: document.querySelector('.checkpoint-result')?.innerText.trim() || '',
          state: replay?.dataset.state || '',
          observedText: observed?.textContent || '',
          observedVisible: Boolean(rect && rect.width > 0 && rect.height > 0),
          code: textarea?.value || '',
          draft,
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
        };
      })()`);
      assert.equal(secondRun.state, 'fail');
      assert.match(secondRun.result, /Not yet|compare/i);
      assert.equal(secondRun.observedVisible, true);
      assert.equal(normaliseOutput(secondRun.observedText), normaliseOutput(change.expected));
      assert.notEqual(normaliseOutput(secondRun.observedText), normaliseOutput(firstRun.observedText));
      assert.equal(secondRun.code.trimEnd(), changedCode.trimEnd(), id + ' editor keeps the changed code');
      assert.equal(secondRun.draft.trimEnd(), changedCode.trimEnd(), id + ' saved draft keeps the changed code');
      run.pageOverflow.push({lesson: id, stage: 'changed-run', px: secondRun.overflow});
      assert.ok(secondRun.overflow <= 1, id + ' page overflows horizontally by ' + secondRun.overflow + 'px');

      run.lessons.push({
        id,
        title: lesson.title,
        pathPosition: `${index + 1} of 3`,
        prerequisite: lesson.prerequisites[0].text,
        prerequisiteLink: priorId || null,
        prediction: {id: lock.id, prompt: lock.prompt, status: prediction.status, recorded: prediction.evidence},
        firstRun: {state: firstRun.state, observed: normaliseOutput(firstRun.observedText), variables: firstRun.observedVariables.trim()},
        changedRun: {state: secondRun.state, observed: normaliseOutput(secondRun.observedText), draftSaved: true},
        pageOverflow: 0
      });
      console.log(`  ✓ ${viewport.name} ${id}: predict recorded, observed "${normaliseOutput(firstRun.observedText).replace(/\n/g, ' / ')}", changed "${normaliseOutput(secondRun.observedText).replace(/\n/g, ' / ')}"`);

      if (index < FIRST_LOOP_IDS.length - 1) {
        await switchTab('lesson');
        const nextId = FIRST_LOOP_IDS[index + 1];
        const nextLesson = LESSONS.get(nextId);
        const nextText = await ev(`[...document.querySelectorAll('.lesson-foot .pill-button.next')].map(el => el.textContent.trim()).at(0) || ''`);
        assert.ok(nextText.includes(nextLesson.title), `Next button should name ${nextLesson.title}: ${nextText}`);
        await click(`[...document.querySelectorAll('.lesson-foot .pill-button.next')].find(el => el.textContent.includes(${JSON.stringify(nextLesson.title)}))`, 'Next lesson');
      }
    }

    const errors = session.consoleErrors();
    run.consoleErrors = errors;
    assert.deepEqual(errors, [], 'console errors: ' + errors.join(' | '));
    assert.ok(run.lessons.length === FIRST_LOOP_IDS.length);
    return run;
  } finally {
    await session.close();
  }
}

async function main() {
  const {base: requestedBase, sourceMode} = parseArgs(process.argv.slice(2));
  let harness = null;
  const base = sourceMode ? (harness = await startSourceServer()).base : requestedBase;
  const results = {
    generatedAt: new Date().toISOString(),
    base,
    sourceMode,
    viewports: []
  };
  try {
    for (const viewport of VIEWPORTS) {
      console.log(`Viewport ${viewport.name} ${viewport.width}x${viewport.height}`);
      results.viewports.push(await runViewport({base, viewport}));
    }
    await mkdir(path.dirname(EVIDENCE_PATH), {recursive: true});
    await writeFile(EVIDENCE_PATH, JSON.stringify(results, null, 2) + '\n');
    const total = results.viewports.reduce((sum, viewport) => sum + viewport.lessons.length, 0);
    console.log(`Learn first-loop check passed: ${total} lesson visits across ${VIEWPORTS.length} viewports.`);
    console.log('Evidence: .cache/qa/learn-first-loop.json');
  } finally {
    if (harness) await new Promise(resolve => harness.server.close(resolve));
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    console.error('Learn first-loop check failed:', error?.stack || error);
    process.exitCode = 1;
  });
}
