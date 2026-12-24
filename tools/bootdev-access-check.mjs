// Record a phone, keyboard, and accessibility-semantics session for all 60
// Boot.dev Path lessons (bd-python, bd-linux, bd-git, bd-go, bd-sql, bd-models,
// bd-debug). This is an automated Edge check, not a human screen-reader
// session. Run against a built local server:
//   CODEFIELD_URL=http://127.0.0.1:8766 node tools/bootdev-access-check.mjs
import { writeFileSync } from 'node:fs';
import { openBrowser } from './lib/browser-session.mjs';
import { bootdevLingoCurriculum } from '../app/content/bootdev-lingo-curriculum.js';
import { bootdevTrackLessonIds } from '../app/content/bootdev-path.js';

const base = (process.env.CODEFIELD_URL || 'http://127.0.0.1:8766').replace(/\/$/, '');
const tracks = bootdevLingoCurriculum.stages.flatMap(stage => stage.tracks.map(track => track.id));
const entries = tracks.flatMap(trackId => bootdevTrackLessonIds(trackId).map(lessonId => ({ trackId, lessonId })));

async function pressKey(browser, key, code, keyCode, text = '') {
  await browser.page('Input.dispatchKeyEvent', { type: 'keyDown', key, code, text, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode });
  await browser.page('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode });
}

const browser = await openBrowser({ width: 390, height: 844, settleMs: 1200 });
const results = [];
const lessonResults = [];
let failed = 0;
try {
  await browser.page('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, mobile: true, deviceScaleFactor: 1 });
  for (const { trackId, lessonId } of entries) {
    const tag = `${trackId}/${lessonId}`;
    await browser.goto(`${base}/app/learn.html?lesson=${lessonId}&language=python`);
    await browser.waitFor('!!document.querySelector(".lesson-loop") && !!document.querySelector(".prediction-lock")', { attempts: 400, interval: 150 });
    const layout = await browser.evaluate(`(() => {
      const loop = document.querySelector('.lesson-loop');
      const lock = document.querySelector('.prediction-lock');
      const labelledBy = loop?.getAttribute('aria-labelledby');
      const heading = labelledBy ? document.getElementById(labelledBy) : null;
      // Long code lines scroll inside their own <pre>/<code> boxes; only cards
      // and controls must stay inside the phone viewport.
      const clipped = [...document.querySelectorAll('.lesson-loop-card, .lesson-loop-step, .prediction-lock, .prediction-lock button, .prediction-lock input, .prediction-lock label, .lesson-loop-action, .lesson-loop-status')].filter(el => {
        if (!el.getClientRects().length) return false;
        const r = el.getBoundingClientRect();
        return r.right > innerWidth + 1 || r.left < -1;
      }).length;
      const buttons = [...document.querySelectorAll('.lesson-loop button, .prediction-lock button, .prediction-lock input')];
      const radios = [...lock.querySelectorAll('input[type="radio"]')];
      const textInput = radios.length ? null : lock.querySelector('input');
      const predictionInputs = radios.length
        ? !!lock.querySelector('legend') && radios.every(input => input.closest('label'))
        : Boolean(textInput && (textInput.getAttribute('aria-label') || textInput.closest('label')?.textContent.trim()));
      return {
        overflow: document.documentElement.scrollWidth > innerWidth + 1,
        clipped,
        lockLabel: lock?.getAttribute('aria-label') || '',
        predictionInputs,
        feedbackLive: lock?.querySelector('.prediction-feedback')?.getAttribute('aria-live') === 'polite',
        loopHeading: heading?.textContent || '',
        orderedSteps: !!loop?.querySelector('ol.lesson-loop-steps'),
        statusRoles: [...document.querySelectorAll('.lesson-loop [role="status"], .prediction-lock [role="status"]')].length,
        unnamedControls: buttons.filter(el => el.tagName === 'BUTTON' && !el.textContent.trim()).length,
        trace: !!loop?.querySelector('.lesson-loop-trace'),
        practice: !!loop?.querySelector('.lesson-loop-practice'),
      };
    })()`);
    if (layout.overflow || layout.clipped) throw new Error(`${tag}: layout overflow or clipped controls`);
    if (!layout.lockLabel || !layout.predictionInputs || !layout.feedbackLive) throw new Error(`${tag}: prediction semantics missing`);
    if (!layout.loopHeading || !layout.orderedSteps || !layout.statusRoles || layout.unnamedControls) throw new Error(`${tag}: lesson-loop semantics missing`);
    if (!layout.trace || !layout.practice) throw new Error(`${tag}: practice or trace missing`);

    // Tab from a blurred page: focus must be visible and move between controls.
    await browser.evaluate('document.activeElement?.blur(); window.scrollTo(0, 0); true');
    const focusTargets = [];
    for (let index = 0; index < 4; index += 1) {
      await pressKey(browser, 'Tab', 'Tab', 9);
      await browser.evaluate('new Promise(resolve => setTimeout(resolve, 30))');
      const focus = await browser.evaluate(`(() => {
        const el = document.activeElement;
        return { tag: el?.tagName || '', label: (el?.getAttribute('aria-label') || el?.textContent || '').trim().slice(0, 40), visible: el ? el.matches(':focus-visible') : false };
      })()`);
      if (!focus.tag || focus.tag === 'BODY' || !focus.visible) throw new Error(`${tag}: Tab did not reach a visible focus target`);
      focusTargets.push(`${focus.tag}:${focus.label}`);
    }
    if (new Set(focusTargets).size < 2) throw new Error(`${tag}: Tab focus did not move`);

    // Operate the prediction with the keyboard, then activate Lock prediction with Enter.
    const kind = await browser.evaluate(`(() => {
      const lock = document.querySelector('.prediction-lock');
      if (lock.querySelector('input[type="radio"]')) {
        const radios = [...lock.querySelectorAll('input[type="radio"]')];
        (radios[1] || radios[0]).focus();
        return 'choice';
      }
      lock.querySelector('input')?.focus();
      return 'text';
    })()`);
    if (kind === 'choice') {
      const before = await browser.evaluate('document.querySelector(".prediction-lock input:checked")?.value || ""');
      const target = await browser.evaluate('document.querySelector(".prediction-lock input:focus")?.value || ""');
      await pressKey(browser, ' ', 'Space', 32, ' ');
      const after = await browser.evaluate('document.querySelector(".prediction-lock input:checked")?.value || ""');
      if (!target || after !== target || (before && after === before)) throw new Error(`${tag}: Space did not select focused prediction radio`);
    } else {
      await browser.page('Input.insertText', { text: '42' });
      const typed = await browser.evaluate('document.querySelector(".prediction-lock input")?.value || ""');
      if (!typed.includes('42')) throw new Error(`${tag}: keyboard text input failed`);
    }
    await browser.evaluate(`(() => {
      const button = [...document.querySelectorAll('.prediction-lock button')].find(b => b.textContent.trim() === 'Lock prediction');
      button?.focus();
      return true;
    })()`);
    await pressKey(browser, 'Enter', 'Enter', 13, '\r');
    await browser.waitFor('document.querySelector(".prediction-lock")?.getAttribute("data-prediction-status") !== "open"', { attempts: 60, interval: 100 });
    const status = await browser.evaluate('document.querySelector(".prediction-lock")?.getAttribute("data-prediction-status") || ""');
    if (!['correct', 'incorrect'].includes(status)) throw new Error(`${tag}: keyboard lock did not commit (${status})`);
    lessonResults.push({ trackId, lessonId, passed: true, predictionStatus: status });
    results.push(`${tag}: 390 px fits, prediction + lesson-loop semantics OK, 4 visible Tab stops, keyboard lock=${status}`);
  }
  if (browser.consoleErrors().length) throw new Error(`console errors: ${browser.consoleErrors().join('; ')}`);
  writeFileSync(new URL('./bootdev-access-results.json', import.meta.url), JSON.stringify({
    generatedAt: new Date().toISOString(),
    base,
    mode: 'automated Edge check: 390 px, keyboard, ARIA semantics; no human screen reader',
    passed: lessonResults.length,
    failed: 0,
    lessons: lessonResults
  }, null, 2) + '\n');
  console.log(`Boot.dev Path access check passed for all ${results.length} lessons (automated 390 px, keyboard, ARIA; no human screen reader).`);
  console.log('Saved tools/bootdev-access-results.json');
  for (const line of results) console.log('- ' + line);
} catch (error) {
  failed = 1;
  console.error('Boot.dev Path access check failed:', error.message);
  if (browser.consoleErrors().length) console.error('console errors:', browser.consoleErrors());
} finally {
  await browser.close();
}
if (failed) process.exitCode = 1;
