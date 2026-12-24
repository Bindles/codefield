// FLOW09 · Bridge the last start lesson to independent practice.
//
// Fresh-profile browser check at phone and desktop widths. For each viewport:
//   - opens values-types, checks the prerequisite link to reading-code and
//     follows it, then returns to values-types
//   - checks the Apply It challenge link and every destination URL (HTTP 200)
//   - passes the values-types checkpoint and checks the post-completion
//     recommendation now points at the independent Practice challenge, with the
//     next-lesson path to functions-scope still available
//   - checks the Today "What to do next" primary action points at the challenge
//   - follows the recommendation into Practice, confirms the challenge loads
//   - types partial code, reloads midway, and confirms lesson progress and the
//     Practice draft code are restored
//   - completes the challenge, checks the judge passes every example, returns
//     to Learn and confirms the recommendation moves to functions-scope
//
// Usage:
//   node tools/flow09-independent-practice-check.mjs [base-url] [--source]
// Default base-url: http://127.0.0.1:8766 (or CODEFIELD_URL).
// --source serves repo modules directly for pre-build checks.
// Evidence: .cache/qa/flow09-independent-practice.json

import assert from 'node:assert/strict';
import http from 'node:http';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {existsSync, statSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {openBrowser, sleep} from './lib/browser-session.mjs';
import {curriculum} from '../app/curriculum.js';
import {independentChallengeFor} from '../app/independent-challenges.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_BASE = process.env.CODEFIELD_URL || 'http://127.0.0.1:8766';
const VIEWPORTS = Object.freeze([
  Object.freeze({name: 'phone', width: 390, height: 844}),
  Object.freeze({name: 'desktop', width: 1440, height: 900})
]);
const LESSON_ID = 'values-types';
const NEXT_LESSON_ID = 'functions-scope';
const CHALLENGE_ID = 'cf-receipt-line';
const LESSONS = new Map(curriculum.lessons.map(lesson => [lesson.id, lesson]));
const EVIDENCE_PATH = path.join(ROOT, '.cache/qa/flow09-independent-practice.json');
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

/** Serve repo app files directly with source modules for pre-build checks. */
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
        if (pathname === '/app/problems-v2.html') {
          let html = await readFile(target, 'utf8');
          html = html.replace(
            /<script type="module" src="\.\/route-problems-v2\.[^"]+"[^>]*><\/script>/,
            '<script type="module" src="./unified-nav.js"></script><script type="module" src="./appearance.js"></script><script type="module" src="./practice.js"></script>'
          );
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
    url: `${base}/app/learn.html?lesson=${LESSON_ID}&language=javascript`,
    width: viewport.width,
    height: viewport.height,
    settleMs: 600
  });
  const result = {
    name: viewport.name,
    width: viewport.width,
    height: viewport.height,
    checks: [],
    links: [],
    consoleErrors: [],
    pageOverflow: []
  };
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
  const setEditorCode = async (selector, code, label) => {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const focused = await ev(`(() => {
        const input = document.querySelector(${JSON.stringify(selector)});
        if (!input) return false;
        input.focus();
        input.select();
        return true;
      })()`);
      if (!focused) throw new Error(`${label} textarea is missing: ${selector}`);
      await sleep(80);
      await session.page('Input.insertText', {text: code});
      for (let poll = 0; poll < 15; poll += 1) {
        const value = String(await ev(`document.querySelector(${JSON.stringify(selector)})?.value ?? ''`) ?? '');
        if (value.trimEnd() === code.trimEnd()) {
          await sleep(180);
          return value;
        }
        await sleep(60);
      }
    }
    throw new Error(`${label} did not accept the code change`);
  };
  const switchLearnTab = async tab => {
    if (viewport.width > 480) return;
    if (await ev(`document.body.dataset.learnTab === ${JSON.stringify(tab)}`) === true) return;
    await click(`[...document.querySelectorAll('[data-learn-tab="${tab}"]')].find(el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; })`, `${tab} tab`);
    await waitFor(`document.body.dataset.learnTab === ${JSON.stringify(tab)}`, `the ${tab} tab`);
  };
  const checkLink = async (href, label, expectedParams = {}) => {
    const absolute = new URL(href, `${base}/app/learn.html`).href;
    const url = new URL(absolute);
    for (const [key, value] of Object.entries(expectedParams)) {
      assert.equal(url.searchParams.get(key), value, `${label}: ${key}`);
    }
    const response = await fetch(absolute);
    assert.equal(response.status, 200, `${label}: HTTP 200`);
    await response.arrayBuffer();
    result.links.push({label, href, status: response.status});
    check(true, `${label} resolves (HTTP 200)`);
  };
  const overflow = async tag => {
    const value = await ev(`document.documentElement.scrollWidth - document.documentElement.clientWidth`);
    result.pageOverflow.push({tag, px: value});
    check(Number(value) <= 1, `${tag} adds no horizontal overflow`, `${value}px`);
  };

  const lesson = LESSONS.get(LESSON_ID);
  const nextLesson = LESSONS.get(NEXT_LESSON_ID);
  const challenge = independentChallengeFor(CHALLENGE_ID);
  assert.ok(lesson?.checkpoint?.solution, 'values-types checkpoint solution exists');
  assert.ok(nextLesson, 'functions-scope lesson exists');
  assert.ok(challenge?.solution, 'cf-receipt-line challenge exists');
  const partialCode = `function receiptLine(item, price, count) {\n  const total = price * count;\n  // TODO: return the line with backticks\n  return '';\n}`;

  try {
    await waitFor(`(() => {
      const h1 = document.querySelector('.lesson-main h1');
      const prerequisite = document.querySelector('.lesson-prerequisites');
      return h1?.textContent.trim() === ${JSON.stringify(lesson.title)}
        && prerequisite?.dataset.lessonPrerequisites === ${JSON.stringify(LESSON_ID)};
    })()`, 'values-types lesson');
    await overflow('values-types initial');

    // Prerequisite link: inspect, check HTTP 200, follow it, and return.
    const prereq = await ev(`(() => {
      const link = document.querySelector('.lesson-prerequisites [data-prerequisite-link="reading-code"]');
      if (!link) return null;
      const r = link.getBoundingClientRect();
      return {href: link.getAttribute('href'), text: link.textContent.trim(), visible: r.width > 0 && r.height > 0};
    })()`);
    check(Boolean(prereq?.visible), 'values-types shows a visible prerequisite link to reading-code', JSON.stringify(prereq));
    check(prereq.text.includes('Read code like a computer'), 'prerequisite link names the prior lesson', prereq.text);
    await checkLink(prereq.href, 'prerequisite link (reading-code)', {lesson: 'reading-code', language: 'javascript'});
    await click(`document.querySelector('.lesson-prerequisites [data-prerequisite-link="reading-code"]')`, 'prerequisite link');
    await waitFor(`document.querySelector('.lesson-main h1')?.textContent.trim() === ${JSON.stringify(LESSONS.get('reading-code').title)}`, 'reading-code lesson from prerequisite link');
    const readingPrereq = await ev(`document.querySelector('.lesson-prerequisites [data-prerequisite-link]')?.getAttribute('href') || ''`);
    await checkLink(readingPrereq, 'prerequisite link on reading-code (welcome)', {lesson: 'welcome', language: 'javascript'});
    await click(`[...document.querySelectorAll('.lesson-foot .pill-button.next')].find(el => el.textContent.includes(${JSON.stringify(lesson.title)}))`, 'next lesson button back to values-types');
    await waitFor(`document.querySelector('.lesson-main h1')?.textContent.trim() === ${JSON.stringify(lesson.title)} && document.querySelector('.lesson-prerequisites')?.dataset.lessonPrerequisites === ${JSON.stringify(LESSON_ID)}`, 'values-types after prerequisite review');
    check(true, 'prerequisite link opens the prior lesson and the next button returns to values-types');

    // Apply It card destination.
    const applyHref = await ev(`document.querySelector('.lesson-callout--tip a[data-practice-bridge="${CHALLENGE_ID}"]')?.getAttribute('href') || ''`);
    check(Boolean(applyHref), 'values-types shows the Apply It challenge link', applyHref);
    check(/Open the challenge: Receipt Line/.test(await ev(`document.querySelector('.lesson-callout--tip a[data-practice-bridge="${CHALLENGE_ID}"]')?.textContent || ''`)), 'Apply It link names the Receipt Line challenge');
    await checkLink(applyHref, 'Apply It challenge link', {
      p: CHALLENGE_ID, mode: 'problem', fromLesson: LESSON_ID, lesson: LESSON_ID, language: 'javascript'
    });

    // Pass the values-types checkpoint with a real run.
    await switchLearnTab('code');
    await waitFor(`(() => {
      const input = document.querySelector('.checkpoint-editor textarea');
      const run = document.querySelector('.checkpoint-actions .run');
      if (!input || !run) return false;
      const ir = input.getBoundingClientRect();
      const rr = run.getBoundingClientRect();
      return ir.width > 0 && ir.height > 0 && rr.width > 0 && rr.height > 0 && !run.disabled;
    })()`, 'values-types checkpoint editor');
    await setEditorCode('.checkpoint-editor textarea', lesson.checkpoint.solution, 'Learn checkpoint');
    await click(`document.querySelector('.checkpoint-actions .run')`, 'Run & check');
    await waitFor(`(() => {
      const result = document.querySelector('.checkpoint-result.pass');
      const run = document.querySelector('.checkpoint-actions .run');
      return Boolean(result && run && !run.disabled);
    })()`, 'values-types checkpoint pass', {timeout: 35000});
    check(true, 'values-types checkpoint passes and marks the lesson complete');

    // Post-completion recommendation: independent practice plus next lesson.
    await waitFor(`Boolean(document.querySelector('[data-workbench-next-practice="${CHALLENGE_ID}"]'))`, 'workbench practice recommendation after pass');
    const workbench = await ev(`(() => {
      const link = document.querySelector('[data-workbench-next-practice="${CHALLENGE_ID}"]');
      const r = link?.getBoundingClientRect();
      return {
        href: link?.getAttribute('href') || '',
        text: link?.textContent.trim() || '',
        hidden: Boolean(link?.hidden),
        visible: Boolean(r && r.width > 0 && r.height > 0)
      };
    })()`);
    check(workbench.visible && !workbench.hidden, 'a visible practice recommendation appears in the workbench after the pass', JSON.stringify(workbench));
    check(workbench.text.includes('Practice: Receipt Line'), 'workbench recommendation names Receipt Line', workbench.text);
    await checkLink(workbench.href, 'workbench practice recommendation', {
      p: CHALLENGE_ID, mode: 'problem', fromLesson: LESSON_ID, lesson: LESSON_ID
    });

    await switchLearnTab('lesson');
    await waitFor(`Boolean(document.querySelector('.lesson-foot a[data-next-practice="${CHALLENGE_ID}"]'))`, 'practice recommendation in lesson footer');
    const recommendation = await ev(`(() => {
      const link = document.querySelector('.lesson-foot a[data-next-practice="${CHALLENGE_ID}"]');
      const secondary = document.querySelector('.lesson-foot [data-next-lesson]');
      const footer = document.querySelector('.lesson-foot');
      const r = link?.getBoundingClientRect();
      return {
        href: link?.getAttribute('href') || '',
        text: link?.textContent.trim() || '',
        visible: Boolean(r && r.width > 0 && r.height > 0),
        classNext: link?.classList.contains('next') === true,
        secondaryText: secondary?.textContent.trim() || '',
        secondaryTarget: secondary?.dataset.nextLesson || '',
        footerText: footer?.innerText || ''
      };
    })()`);
    check(recommendation.visible && recommendation.classNext, 'practice recommendation is the primary next step in the lesson footer', JSON.stringify(recommendation));
    check(recommendation.text.includes('Practice: Receipt Line'), 'practice recommendation names Receipt Line', recommendation.text);
    await checkLink(recommendation.href, 'footer practice recommendation', {
      p: CHALLENGE_ID, mode: 'problem', fromLesson: LESSON_ID, lesson: LESSON_ID, language: 'javascript'
    });
    check(recommendation.secondaryTarget === NEXT_LESSON_ID, 'next lesson path stays available beside the practice recommendation', recommendation.secondaryText);
    check(recommendation.secondaryText.includes('Functions, scope, and return values'), 'next lesson button names functions-scope', recommendation.secondaryText);
    await checkLink('./learn.html?lesson=functions-scope&language=javascript', 'next-lesson destination (functions-scope)', {lesson: NEXT_LESSON_ID, language: 'javascript'});

    const today = await ev(`(() => {
      const primary = document.querySelector('.learn-today-primary-link');
      const r = primary?.getBoundingClientRect();
      return {
        href: primary?.getAttribute('href') || '',
        text: primary?.textContent.trim() || '',
        visible: Boolean(r && r.width > 0 && r.height > 0),
        title: document.querySelector('.learn-today-action-title')?.textContent.trim() || ''
      };
    })()`);
    check(today.visible && today.href.includes(`p=${CHALLENGE_ID}`), 'Today "What to do next" recommends the independent challenge', JSON.stringify(today));
    check(/Receipt Line/.test(today.title) && /Open the problem/.test(today.text), 'Today recommendation names the challenge and its action', JSON.stringify(today));
    await overflow('values-types after completion');
    collectErrors('learn-after-pass');

    // Follow the visible recommendation to Practice.
    await click(`[...document.querySelectorAll('.lesson-foot a[data-next-practice="${CHALLENGE_ID}"], [data-workbench-next-practice="${CHALLENGE_ID}"]')].find(el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; })`, 'practice recommendation');
    await waitFor(`location.pathname.endsWith('/problems-v2.html')
      && new URLSearchParams(location.search).get('p') === ${JSON.stringify(CHALLENGE_ID)}
      && document.querySelector('#problem-title')?.textContent.includes('Receipt Line')
      && Boolean(document.querySelector('#practice-editor textarea'))`, 'Receipt Line challenge in Practice');
    await waitFor(`(() => {
      const input = document.querySelector('#practice-editor textarea');
      const run = document.querySelector('#test-run');
      if (!input || !run) return false;
      const r = input.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && String(input.value || '').includes('function receiptLine');
    })()`, 'Practice editor with challenge starter');
    const practiceState = await ev(`(() => ({
      title: document.querySelector('#problem-title')?.textContent.trim() || '',
      meta: document.querySelector('#problem-meta')?.innerText || '',
      starter: document.querySelector('#practice-editor textarea')?.value || '',
      backHref: [...document.querySelectorAll('#problem-meta a')].find(a => /Back to the lesson/i.test(a.textContent || ''))?.getAttribute('href') || '',
      draftStatus: document.querySelector('#draft-status')?.textContent || ''
    }))()`);
    check(practiceState.title.includes('Receipt Line'), 'Practice opens the Receipt Line challenge from the recommendation', practiceState.title);
    check(normalise(practiceState.starter) === normalise(challenge.starter), 'challenge loads its runnable starter');
    check(practiceState.meta.includes('Easy') && practiceState.meta.includes('Values'), 'challenge shows difficulty and value tags', practiceState.meta);
    await checkLink(practiceState.backHref, 'Practice back-to-lesson link', {lesson: LESSON_ID, language: 'javascript'});
    await overflow('Practice challenge initial');
    collectErrors('practice-open');

    // Type partial code, wait for the draft to persist, then reload midway.
    await setEditorCode('#practice-editor textarea', partialCode, 'Practice editor');
    await waitFor(`(() => {
      try {
        const store = JSON.parse(localStorage.getItem('codefield.practice.v1') || '{}');
        const draft = store.drafts && store.drafts[${JSON.stringify(CHALLENGE_ID)}];
        const code = typeof draft === 'string' ? draft : draft?.code;
        return typeof code === 'string' && code.includes('TODO: return the line');
      } catch { return false; }
    })()`, 'Practice draft saved before reload');
    check(true, 'partial challenge code is saved to the Practice draft store');

    const practiceUrl = await ev(`location.href`);
    await session.goto(practiceUrl);
    await waitFor(`location.pathname.endsWith('/problems-v2.html')
      && new URLSearchParams(location.search).get('p') === ${JSON.stringify(CHALLENGE_ID)}
      && document.querySelector('#problem-title')?.textContent.includes('Receipt Line')
      && Boolean(document.querySelector('#practice-editor textarea'))`, 'Receipt Line after reload');
    await waitFor(`String(document.querySelector('#practice-editor textarea')?.value || '').includes('TODO: return the line')`, 'restored Practice draft code');
    const restored = await ev(`(() => {
      let ledger = {};
      let practice = {};
      try { ledger = JSON.parse(localStorage.getItem('codefield.learner.v1') || '{}'); } catch {}
      try { practice = JSON.parse(localStorage.getItem('codefield.practice.v1') || '{}'); } catch {}
      const draft = practice.drafts && practice.drafts[${JSON.stringify(CHALLENGE_ID)}];
      const lesson = ledger.progress?.lessons?.[${JSON.stringify(LESSON_ID)}];
      return {
        editor: document.querySelector('#practice-editor textarea')?.value || '',
        draftStatus: document.querySelector('#draft-status')?.textContent || '',
        ledgerLesson: Boolean(lesson?.completedAt),
        ledgerLessonLanguage: lesson?.language || '',
        storedDraft: typeof draft === 'string' ? draft : draft?.code || '',
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
      };
    })()`);
    check(restored.editor.includes('const total = price * count;') && restored.editor.includes('return \'\';'), 'reload midway restores the partial Practice code');
    check(/Draft.*restored/i.test(restored.draftStatus), 'Practice labels the restored draft', restored.draftStatus);
    check(restored.ledgerLesson, 'reload midway keeps the values-types lesson completion in the shared learner ledger', JSON.stringify({ledgerLesson: restored.ledgerLesson, language: restored.ledgerLessonLanguage}));
    check(restored.storedDraft.includes('TODO: return the line'), 'stored draft still holds the midway code');
    check(restored.overflow <= 1, 'reloaded Practice challenge adds no horizontal overflow', `${restored.overflow}px`);
    collectErrors('practice-reloaded');

    // Complete the challenge and run the real judge.
    await setEditorCode('#practice-editor textarea', challenge.solution, 'Practice editor');
    await click(`document.querySelector('#test-run')`, 'Run tests');
    await waitFor(`(() => {
      const status = document.querySelector('#test-status')?.textContent || '';
      const run = document.querySelector('#test-run');
      return /All examples passed/i.test(status) && run && !run.disabled;
    })()`, 'Receipt Line judge pass', {timeout: 35000});
    const solved = await ev(`(() => {
      let ledger = {};
      let practice = {};
      try { ledger = JSON.parse(localStorage.getItem('codefield.learner.v1') || '{}'); } catch {}
      try { practice = JSON.parse(localStorage.getItem('codefield.practice.v1') || '{}'); } catch {}
      return {
        status: document.querySelector('#test-status')?.textContent || '',
        results: document.querySelector('#results')?.innerText || '',
        ledgerPassed: Boolean(ledger.progress?.problems?.[${JSON.stringify(CHALLENGE_ID)}]?.passed),
        attemptPassed: Boolean(practice.attempts?.[${JSON.stringify(CHALLENGE_ID)}]?.passed),
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
      };
    })()`);
    check(/All examples passed/i.test(solved.status), 'challenge judge reports every example passed', solved.status);
    check(solved.ledgerPassed && solved.attemptPassed, 'solved challenge is credited to progress and attempt history', JSON.stringify({ledgerPassed: solved.ledgerPassed, attemptPassed: solved.attemptPassed}));
    check(solved.overflow <= 1, 'solved Practice challenge adds no horizontal overflow', `${solved.overflow}px`);
    collectErrors('practice-solved');

    // Return to Learn through the verified back-to-lesson link: completion is
    // restored and the recommendation moves on.
    const backUrl = new URL(practiceState.backHref, `${base}/app/learn.html`).href;
    await session.goto(backUrl);
    await waitFor(`location.pathname.endsWith('/learn.html')
      && document.querySelector('.lesson-main h1')?.textContent.trim() === ${JSON.stringify(lesson.title)}`, 'values-types after Practice');
    await waitFor(`Boolean(document.querySelector('.lesson-foot .pill-button.next'))`, 'lesson footer after solved practice');
    const afterPractice = await ev(`(() => {
      const foot = document.querySelector('.lesson-foot');
      const next = foot?.querySelector('.pill-button.next');
      const practiceLink = foot?.querySelector('[data-next-practice]');
      const bridge = document.querySelector('.lesson-callout--tip a[data-practice-bridge="${CHALLENGE_ID}"]');
      return {
        nextText: next?.textContent.trim() || '',
        nextIsLink: next?.tagName === 'A' && !practiceLink,
        hasPracticeNext: Boolean(practiceLink),
        bridgeHref: bridge?.getAttribute('href') || '',
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
      };
    })()`);
    check(!afterPractice.hasPracticeNext && afterPractice.nextText.includes('Functions, scope, and return values'), 'after solving, the recommendation moves to functions-scope', JSON.stringify(afterPractice));
    check(afterPractice.nextText === 'Next: Functions, scope, and return values →', 'next recommendation keeps its lesson label', afterPractice.nextText);
    const workbenchAfter = await ev(`(() => {
      const link = document.querySelector('[data-workbench-next-practice]');
      const r = link?.getBoundingClientRect();
      return {hidden: Boolean(link?.hidden), visible: Boolean(r && r.width > 0 && r.height > 0)};
    })()`);
    check(workbenchAfter.hidden || !workbenchAfter.visible, 'workbench practice recommendation closes after the challenge is solved', JSON.stringify(workbenchAfter));
    await overflow('values-types after Practice');
    await click(`document.querySelector('.lesson-foot .pill-button.next')`, 'next lesson recommendation');
    await waitFor(`document.querySelector('.lesson-main h1')?.textContent.trim() === ${JSON.stringify(nextLesson.title)}`, 'functions-scope lesson from next recommendation');
    check(new URLSearchParams(await ev(`location.search`)).get('lesson') === NEXT_LESSON_ID, 'next recommendation opens functions-scope');
    collectErrors('learn-after-practice');

    assert.deepEqual(result.consoleErrors, [], 'runtime console errors: ' + JSON.stringify(result.consoleErrors));
    console.log(`  ✓ ${viewport.name} no runtime console errors (${checkCount} checks)`);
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
    const totalChecks = results.viewports.reduce((sum, viewport) => sum + viewport.checks.length, 0);
    const linkCount = results.viewports.reduce((sum, viewport) => sum + viewport.links.length, 0);
    console.log(`Independent practice check passed: ${totalChecks} checks, ${linkCount} destination link checks across ${results.viewports.length} viewports.`);
    console.log('Evidence: .cache/qa/flow09-independent-practice.json');
  } finally {
    if (harness) await new Promise(resolve => harness.server.close(resolve));
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    console.error('Independent practice check failed:', error?.stack || error);
    process.exitCode = 1;
  });
}
