// RUN03 browser check: previous output stays visible while busy, stale status
// is visible, completion is announced once, and the rerun film has no blank
// output frames.
//
// Run: node tools/run-stability-check.mjs [http://127.0.0.1:8765]
// Evidence: .cache/qa/run-stability.json

import {mkdir, writeFile} from 'node:fs/promises';
import {openBrowser, sleep} from './lib/browser-session.mjs';

const BASE = (process.argv[2] || process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const OUT = '.cache/qa/run-stability.json';
const cases = [];

const GOOD_RUBY = 'puts "STABLE-BASELINE"\n';
const SLOW_RUBY = 'total = 0\n12_000_000.times { total += 1 }\nputs "SLOW-MARKER #{total}"\n';
const LATE_RUBY = 'total = 0\n12_000_000.times { total += 1 }\nputs "LATE-MARKER #{total}"\n';
const GOOD_JS = [
  'function twoSum(nums, target) {',
  '  for (let i = 0; i < nums.length; i += 1) {',
  '    for (let j = i + 1; j < nums.length; j += 1) {',
  '      if (nums[i] + nums[j] === target) return [i, j];',
  '    }',
  '  }',
  '}'
].join('\n');
const SLOW_JS = [
  'function twoSum(nums, target) {',
  '  let total = 0;',
  '  for (let i = 0; i < 4e8; i += 1) total += i % 7;',
  '  for (let i = 0; i < nums.length; i += 1) {',
  '    for (let j = i + 1; j < nums.length; j += 1) {',
  '      if (nums[i] + nums[j] === target) return [i, j];',
  '    }',
  '  }',
  '  return [0, 1];',
  '}'
].join('\n');

function check(name, ok, detail = '') {
  cases.push({name, ok: Boolean(ok), detail: String(detail ?? '')});
  console.log((ok ? '  ok   ' : '  FAIL ') + name + (detail ? ' · ' + detail : ''));
  return Boolean(ok);
}

async function setCode(session, selector, value) {
  return session.evaluate(`(() => {
    const input = document.querySelector(${JSON.stringify(selector)});
    if (!input) return false;
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
    setter.call(input, ${JSON.stringify(value)});
    input.dispatchEvent(new Event('input', {bubbles: true}));
    input.dispatchEvent(new Event('change', {bubbles: true}));
    input.focus();
    return true;
  })()`);
}

async function installProbe(session) {
  await session.evaluate(`(() => {
    window.__cfAnnouncements = [];
    window.__cfLastAnnouncement = '';
    window.__cfObserver = null;
    window.__cfAnnounceSelector = '';
    window.__installAnnounce = function(selector) {
      window.__cfObserver?.disconnect();
      window.__cfAnnounceSelector = selector;
      const element = document.querySelector(selector);
      window.__cfAnnouncements = [];
      window.__cfLastAnnouncement = (element?.textContent || '').trim();
      if (!element) return false;
      window.__cfObserver = new MutationObserver(() => {
        const text = (element.textContent || '').trim();
        if (!text || text === window.__cfLastAnnouncement) return;
        window.__cfLastAnnouncement = text;
        window.__cfAnnouncements.push(text);
      });
      window.__cfObserver.observe(element, {childList: true, characterData: true, subtree: true});
      return true;
    };
    window.__resetAnnouncements = function() {
      const element = document.querySelector(window.__cfAnnounceSelector);
      window.__cfAnnouncements = [];
      window.__cfLastAnnouncement = '';
      return Boolean(element);
    };
    window.__filmFrames = [];
    window.__filmRunning = false;
    window.__startFilm = function(outputSelector, statusSelector) {
      const frames = [];
      window.__filmFrames = frames;
      window.__filmRunning = true;
      const startedAt = performance.now();
      const snap = () => {
        if (!window.__filmRunning) return;
        const output = document.querySelector(outputSelector);
        const rect = output?.getBoundingClientRect();
        const style = output ? getComputedStyle(output) : null;
        const visible = Boolean(output && rect && rect.width > 0 && rect.height > 0 && style && style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) > 0);
        frames.push({
          t: Math.round(performance.now() - startedAt),
          text: (output?.innerText || '').trim().length,
          visible,
          busy: output?.getAttribute('aria-busy') === 'true',
          stale: output?.dataset?.stale === 'true',
          status: document.querySelector(statusSelector)?.textContent?.trim() || ''
        });
        requestAnimationFrame(snap);
      };
      snap();
      return true;
    };
    window.__stopFilm = function() {
      window.__filmRunning = false;
      window.__filmFrames = window.__filmFrames.slice();
      return window.__filmFrames;
    };
    return true;
  })()`);
}

async function playground(session) {
  await session.goto(BASE + '/app/?debug=run');
  await session.waitFor('typeof window.__codefieldRuns === "function" && !!document.querySelector("#run-announce")', {attempts: 220, interval: 120});
  await session.waitFor('!!document.querySelector("#editor textarea.code-input")', {attempts: 100});
  await session.evaluate('const t=document.querySelector("#live-preview-toggle");if(t&&t.checked){t.checked=false;t.dispatchEvent(new Event("change",{bubbles:true}))}');
  if (await session.evaluate('document.querySelector("#language").value') !== 'ruby') {
    await session.evaluate('(()=>{const s=document.querySelector("#language");s.value="ruby";s.dispatchEvent(new Event("change",{bubbles:true}));return true})()');
    await session.waitFor('!!document.querySelector("#editor textarea.code-input")', {attempts: 100});
    await sleep(1200);
  }
  await sleep(400);
  await installProbe(session);
  const installOk = await session.evaluate('window.__installAnnounce("#run-announce")');
  const live = await session.evaluate(`(() => {
    const announcer = document.querySelector('#run-announce');
    return {
      output: document.querySelector('#output').getAttribute('aria-live'),
      status: document.querySelector('#output-status').getAttribute('aria-live'),
      announcer: announcer ? {role: announcer.getAttribute('role'), live: announcer.getAttribute('aria-live'), atomic: announcer.getAttribute('aria-atomic')} : null
    };
  })()`);
  check('Playground has one live completion region', installOk && live.output === 'off' && live.status === 'off' && live.announcer?.role === 'status' && live.announcer?.live === 'polite' && live.announcer?.atomic === 'true', JSON.stringify(live));

  await setCode(session, '#editor textarea.code-input', GOOD_RUBY);
  await sleep(350);
  await session.evaluate('window.__resetAnnouncements()');
  await session.evaluate('document.querySelector("#run").click();true');
  await session.waitFor('!/RUNNING|STARTING/.test(document.querySelector("#output-status").textContent) && document.querySelector("#output").innerText.includes("STABLE-BASELINE")', {attempts: 350, interval: 120});
  await sleep(250);
  const baseline = await session.evaluate('({status:document.querySelector("#output-status").textContent.trim(),output:document.querySelector("#output").innerText,entries:document.querySelectorAll("#output .history-entry").length})');
  check('Playground baseline output is visible before rerun', /STABLE-BASELINE/.test(baseline.output) && /READY/.test(baseline.status) && baseline.entries === 1, baseline.status + ' · entries=' + baseline.entries);

  await setCode(session, '#editor textarea.code-input', SLOW_RUBY);
  await sleep(300);
  await session.evaluate('window.__resetAnnouncements()');
  await session.evaluate('document.querySelector("#run").click();window.__startFilm("#output", "#output-status");true');
  await sleep(220);
  const busy = await session.evaluate(`(() => {
    const output = document.querySelector('#output');
    return {
      status: document.querySelector('#output-status').textContent.trim(),
      text: output.innerText,
      busy: output.getAttribute('aria-busy'),
      stale: output.dataset.stale || '',
      stage: document.querySelector('.compact-runner-state')?.textContent?.trim() || ''
    };
  })()`);
  check('Playground keeps previous output while busy', /STABLE-BASELINE/.test(busy.text) && busy.busy === 'true', JSON.stringify({busy: busy.busy, text: busy.text.slice(0, 80)}));
  check('Playground marks previous output stale while busy', /STALE/.test(busy.status) && busy.stale === 'true' && busy.stage === 'RUNNING', JSON.stringify({status: busy.status, stale: busy.stale, stage: busy.stage}));

  await session.waitFor('!/RUNNING|STARTING/.test(document.querySelector("#output-status").textContent)', {attempts: 450, interval: 120});
  await sleep(300);
  const done = await session.evaluate(`(() => {
    const output = document.querySelector('#output');
    return {
      status: document.querySelector('#output-status').textContent.trim(),
      note: document.querySelector('#execution-note').textContent.trim(),
      inner: output.innerText,
      text: output.textContent,
      entries: [...output.querySelectorAll('.history-entry')].map(entry => entry.textContent),
      busy: output.getAttribute('aria-busy'),
      stale: output.dataset.stale || '',
      stage: document.querySelector('.compact-runner-state')?.textContent?.trim() || '',
      frames: window.__stopFilm(),
      announcements: window.__cfAnnouncements.slice()
    };
  })()`);
  const doneBlank = done.frames.filter(frame => !frame.visible || frame.text === 0);
  const doneAnnouncements = done.announcements.filter(text => /^Run complete/.test(text));
  const latestEntry = done.entries.at(-1) || '';
  check('Playground rerun keeps old output in history and shows the new result', done.entries.length === 2 && done.entries.some(text => /STABLE-BASELINE/.test(text)) && /SLOW-MARKER/.test(latestEntry) && /SLOW-MARKER/.test(done.inner) && /READY/.test(done.status), 'entries=' + done.entries.length + ' status=' + done.status);
  check('Playground clears busy and stale after completion', done.busy === 'false' && done.stale === '' && done.stage === 'READY', JSON.stringify({busy: done.busy, stale: done.stale, stage: done.stage}));
  check('Playground fresh run replaces the stale note', !/draft changed/i.test(done.note) && /Ruby runs in your browser/.test(done.note), done.note.slice(0, 90));
  check('Playground film has no blank output frames', done.frames.length >= 5 && doneBlank.length === 0, 'frames=' + done.frames.length + ' blank=' + doneBlank.length);
  check('Playground completion is announced once', doneAnnouncements.length === 1 && doneAnnouncements[0] === 'Run complete. Program finished.', JSON.stringify(done.announcements));

  await setCode(session, '#editor textarea.code-input', LATE_RUBY);
  await sleep(300);
  await session.evaluate('window.__resetAnnouncements()');
  await session.evaluate('document.querySelector("#run").click();true');
  await sleep(420);
  await setCode(session, '#editor textarea.code-input', 'puts "NEW-CODE"');
  await session.waitFor('document.querySelector("#output-status").textContent.trim() === "/ STALE"', {attempts: 450, interval: 120});
  await sleep(350);
  const stale = await session.evaluate(`(() => {
    const output = document.querySelector('#output');
    return {
      status: document.querySelector('#output-status').textContent.trim(),
      note: document.querySelector('#execution-note').textContent.trim(),
      inner: output.innerText,
      entries: [...output.querySelectorAll('.history-entry')].map(entry => entry.textContent),
      busy: output.getAttribute('aria-busy'),
      stale: output.dataset.stale || '',
      stage: document.querySelector('.compact-runner-state')?.textContent?.trim() || '',
      announcements: window.__cfAnnouncements.slice()
    };
  })()`);
  const staleAnnouncements = stale.announcements.filter(text => /stale/i.test(text));
  check('Playground drops the late result when the code changes', !stale.entries.some(text => /LATE-MARKER/.test(text)) && stale.entries.length === 2, 'entries=' + stale.entries.length);
  check('Playground keeps previous output and shows STALE', /SLOW-MARKER/.test(stale.inner) && stale.status === '/ STALE' && stale.stale === 'true' && stale.busy === 'false' && stale.stage === 'STALE', JSON.stringify({status: stale.status, stale: stale.stale, busy: stale.busy, stage: stale.stage}));
  check('Playground stale result is announced once', staleAnnouncements.length === 1 && !stale.announcements.some(text => /^Run complete/.test(text)), JSON.stringify(stale.announcements));

  await session.evaluate('document.querySelector("#clear").click();true');
  await sleep(250);
  const cleared = await session.evaluate(`({
    status: document.querySelector('#output-status').textContent.trim(),
    note: document.querySelector('#execution-note').textContent.trim(),
    entries: document.querySelectorAll('#output .history-entry').length,
    stale: document.querySelector('#output').dataset.stale || '',
    busy: document.querySelector('#output').getAttribute('aria-busy'),
    stage: document.querySelector('.compact-runner-state')?.textContent?.trim() || ''
  })`);
  check('Playground Clear resets status, stage and note', cleared.entries === 0 && cleared.status === '/ IDLE' && cleared.stage === 'IDLE' && cleared.stale === '' && cleared.busy === 'false' && /Ruby runs in your browser/.test(cleared.note), JSON.stringify(cleared));

  await setCode(session, '#editor textarea.code-input', LATE_RUBY);
  await sleep(320);
  await session.evaluate('window.__resetAnnouncements()');
  await session.evaluate('document.querySelector("#run").click();true');
  await sleep(340);
  await session.evaluate('document.querySelector("#clear").click();true');
  await sleep(1400);
  const clearedBusy = await session.evaluate(`({
    status: document.querySelector('#output-status').textContent.trim(),
    note: document.querySelector('#execution-note').textContent.trim(),
    inner: document.querySelector('#output').innerText,
    entries: document.querySelectorAll('#output .history-entry').length,
    stale: document.querySelector('#output').dataset.stale || '',
    busy: document.querySelector('#output').getAttribute('aria-busy'),
    stage: document.querySelector('.compact-runner-state')?.textContent?.trim() || '',
    announcements: window.__cfAnnouncements.slice()
  })`);
  check('Playground Clear during a run cancels it and leaves no output', clearedBusy.entries === 0 && !/LATE-MARKER/.test(clearedBusy.inner) && clearedBusy.status === '/ IDLE' && clearedBusy.stage === 'IDLE' && clearedBusy.stale === '' && clearedBusy.busy === 'false' && !clearedBusy.announcements.some(text => /^Run complete|^Run failed/.test(text)), JSON.stringify({status: clearedBusy.status, stage: clearedBusy.stage, entries: clearedBusy.entries, announcements: clearedBusy.announcements}));

  return {errors: session.consoleErrors().slice()};
}

async function practice(session) {
  await session.goto(BASE + '/app/problems-v2.html?slug=two-sum&mode=problem&debug=run');
  await session.waitFor('typeof window.__codefieldRuns === "function"', {attempts: 240, interval: 120});
  await session.waitFor('!!document.querySelector("#practice-editor textarea.code-input") && !!document.querySelector(".run-stage-status")', {attempts: 200, interval: 120});
  await session.evaluate('const t=document.querySelector("#trace-toggle");if(t&&t.checked){t.checked=false;t.dispatchEvent(new Event("change",{bubbles:true}))}');
  await sleep(400);
  await installProbe(session);
  const installOk = await session.evaluate('window.__installAnnounce(".run-stage-status")');
  const live = await session.evaluate(`(() => {
    const status = document.querySelector('.run-stage-status');
    return {
      results: document.querySelector('#results').getAttribute('aria-live'),
      role: status?.getAttribute('role'),
      atomic: status?.getAttribute('aria-atomic')
    };
  })()`);
  check('Practice has one live completion region', installOk && live.results === 'off' && live.role === 'status' && live.atomic === 'true', JSON.stringify(live));

  await setCode(session, '#practice-editor textarea.code-input', GOOD_JS);
  await sleep(300);
  await session.evaluate('window.__resetAnnouncements()');
  await session.evaluate('document.querySelector("#test-run").click();true');
  await session.waitFor('!document.querySelector("#test-run").disabled && document.querySelector("#results").innerText.includes("published examples pass")', {attempts: 400, interval: 120});
  await sleep(250);
  const baseline = await session.evaluate('({status:document.querySelector("#test-status").textContent.trim(),results:document.querySelector("#results").innerText,stage:document.querySelector(".run-stage-status").textContent.trim(),state:document.querySelector(".run-stage").dataset.state})');
  check('Practice baseline result is visible before rerun', /published examples pass/.test(baseline.results) && /All examples passed/.test(baseline.status) && /^Run complete/.test(baseline.stage), baseline.status + ' · ' + baseline.stage);

  await setCode(session, '#practice-editor textarea.code-input', SLOW_JS);
  await sleep(300);
  await session.evaluate('window.__resetAnnouncements()');
  await session.evaluate('document.querySelector("#test-run").click();window.__startFilm("#results", ".run-stage-status");true');
  await sleep(240);
  const busy = await session.evaluate(`(() => {
    const results = document.querySelector('#results');
    const banner = document.querySelector('.practice-stale-banner');
    return {
      results: results.innerText,
      busy: results.getAttribute('aria-busy'),
      stale: results.dataset.stale || '',
      banner: banner && !banner.hidden ? banner.textContent.trim() : '',
      stageState: document.querySelector('.run-stage')?.dataset.state || '',
      stageStatus: document.querySelector('.run-stage-status').textContent.trim(),
      disabled: document.querySelector('#test-run').disabled
    };
  })()`);
  check('Practice keeps previous results while busy', /published examples pass/.test(busy.results) && busy.busy === 'true' && busy.disabled === true, JSON.stringify({busy: busy.busy, disabled: busy.disabled}));
  check('Practice shows stale banner and status while busy', busy.banner === 'RUNNING · PREVIOUS RESULT IS STALE' && busy.stale === 'true' && busy.stageState === 'running' && busy.stageStatus === 'Running · previous result is stale', JSON.stringify({banner: busy.banner, stale: busy.stale, stageState: busy.stageState, stageStatus: busy.stageStatus}));

  await session.waitFor('!document.querySelector("#test-run").disabled', {attempts: 500, interval: 120});
  await sleep(500);
  const done = await session.evaluate(`(() => {
    const results = document.querySelector('#results');
    const banner = document.querySelector('.practice-stale-banner');
    return {
      results: results.innerText,
      resultsHtmlLength: results.innerHTML.length,
      busy: results.getAttribute('aria-busy'),
      stale: results.dataset.stale || '',
      banner: banner && !banner.hidden ? banner.textContent.trim() : '',
      stageState: document.querySelector('.run-stage')?.dataset.state || '',
      stageStatus: document.querySelector('.run-stage-status').textContent.trim(),
      frames: window.__stopFilm(),
      announcements: window.__cfAnnouncements.slice()
    };
  })()`);
  const doneBlank = done.frames.filter(frame => !frame.visible || frame.text === 0);
  const doneAnnouncements = done.announcements.filter(text => /^Run complete/.test(text));
  check('Practice replaces results only after completion', done.resultsHtmlLength > 0 && /published examples pass/.test(done.results) && done.busy === 'false' && done.stale === '' && done.banner === '' && done.stageState === 'pass', JSON.stringify({busy: done.busy, stale: done.stale, banner: done.banner, stageState: done.stageState}));
  check('Practice film has no blank result frames', done.frames.length >= 5 && doneBlank.length === 0, 'frames=' + done.frames.length + ' blank=' + doneBlank.length);
  check('Practice completion is announced once', doneAnnouncements.length === 1 && /^Run complete\. \d+ of \d+ examples? passed\.$/.test(doneAnnouncements[0]), JSON.stringify(done.announcements));

  await setCode(session, '#practice-editor textarea.code-input', SLOW_JS);
  await sleep(300);
  await session.evaluate('window.__resetAnnouncements()');
  await session.evaluate('document.querySelector("#test-run").click();true');
  await sleep(280);
  await setCode(session, '#practice-editor textarea.code-input', SLOW_JS + '\n// edited during the run');
  await session.waitFor('window.__codefieldRuns().pending.length === 0', {attempts: 500, interval: 120});
  await sleep(350);
  const stale = await session.evaluate(`(() => {
    const results = document.querySelector('#results');
    const banner = document.querySelector('.practice-stale-banner');
    const journal = window.__codefieldRuns();
    return {
      results: results.innerText,
      busy: results.getAttribute('aria-busy'),
      stale: results.dataset.stale || '',
      banner: banner && !banner.hidden ? banner.textContent.trim() : '',
      stageState: document.querySelector('.run-stage')?.dataset.state || '',
      stageStatus: document.querySelector('.run-stage-status').textContent.trim(),
      status: document.querySelector('#test-status').textContent.trim(),
      enabled: !document.querySelector('#test-run').disabled,
      lastEntry: (journal.entries || []).at(-1) || null,
      announcements: window.__cfAnnouncements.slice()
    };
  })()`);
  const staleAnnouncements = stale.announcements.filter(text => /^Stale/.test(text));
  check('Practice drops the superseded run and keeps old results', /published examples pass/.test(stale.results) && !/Draft changed\. Run examples/.test(stale.results) && stale.lastEntry?.status === 'superseded' && stale.lastEntry?.applied === false, JSON.stringify({entry: stale.lastEntry && {status: stale.lastEntry.status, applied: stale.lastEntry.applied}}));
  check('Practice shows STALE and clears busy after edit', stale.banner === 'STALE · PREVIOUS RESULT IS FROM AN EARLIER DRAFT' && stale.busy === 'false' && stale.stale === 'true' && stale.stageState === 'stale' && stale.stageStatus === 'Stale · draft changed' && /STALE/.test(stale.status) && stale.enabled === true, JSON.stringify({banner: stale.banner, busy: stale.busy, stale: stale.stale, stageState: stale.stageState, stageStatus: stale.stageStatus}));
  check('Practice stale edit is not announced as a completion', staleAnnouncements.length === 1 && !stale.announcements.some(text => /^Run complete|^Run failed/.test(text)), JSON.stringify(stale.announcements));

  await session.evaluate('window.__resetAnnouncements()');
  await setCode(session, '#practice-editor textarea.code-input', SLOW_JS + '\n// edit 2');
  await sleep(120);
  await setCode(session, '#practice-editor textarea.code-input', SLOW_JS + '\n// edit 3');
  await sleep(160);
  const quiet = await session.evaluate('({announcements:window.__cfAnnouncements.slice(), stage:document.querySelector(".run-stage-status").textContent.trim(), state:document.querySelector(".run-stage").dataset.state})');
  check('Practice repeated stale edits stay silent', quiet.announcements.length === 0 && quiet.stage === 'Stale · draft changed' && quiet.state === 'stale', JSON.stringify(quiet));

  await setCode(session, '#practice-editor textarea.code-input', SLOW_JS);
  await sleep(240);
  await session.evaluate('window.__resetAnnouncements()');
  await session.evaluate('document.querySelector("#test-run").click();true');
  await sleep(280);
  await session.evaluate('document.querySelector(".run-stage-clear").click();true');
  await session.waitFor('window.__codefieldRuns().pending.length === 0', {attempts: 300, interval: 120});
  await sleep(2000);
  const clearedBusy = await session.evaluate(`(() => {
    const results = document.querySelector('#results');
    const banner = document.querySelector('.practice-stale-banner');
    const journal = window.__codefieldRuns();
    return {
      results: results.innerText,
      hasEmpty: Boolean(results.querySelector('.results-empty')),
      busy: results.getAttribute('aria-busy'),
      stale: results.dataset.stale || '',
      bannerHidden: banner?.hidden ?? true,
      bannerText: banner && !banner.hidden ? banner.textContent.trim() : '',
      stageState: document.querySelector('.run-stage')?.dataset.state || '',
      stageStatus: document.querySelector('.run-stage-status').textContent.trim(),
      status: document.querySelector('#test-status').textContent.trim(),
      enabled: !document.querySelector('#test-run').disabled,
      pending: (journal.pending || []).length,
      lastEntry: (journal.entries || []).at(-1) || null,
      announcements: window.__cfAnnouncements.slice()
    };
  })()`);
  check('Practice Clear during a run cancels it and leaves an empty pane', clearedBusy.hasEmpty && !/published examples pass/.test(clearedBusy.results) && clearedBusy.bannerHidden && clearedBusy.busy === 'false' && clearedBusy.stale === '' && clearedBusy.stageState === 'idle' && clearedBusy.stageStatus === 'Results cleared' && clearedBusy.status === 'Results cleared' && clearedBusy.enabled === true && clearedBusy.pending === 0 && clearedBusy.lastEntry?.status === 'cancelled' && clearedBusy.lastEntry?.applied === false, JSON.stringify({stageState: clearedBusy.stageState, stageStatus: clearedBusy.stageStatus, lastEntry: clearedBusy.lastEntry && {status: clearedBusy.lastEntry.status, applied: clearedBusy.lastEntry.applied}, pending: clearedBusy.pending}));
  check('Practice Clear during a run does not announce completion', !clearedBusy.announcements.some(text => /^Run complete|^Run failed/.test(text)) && clearedBusy.announcements.includes('Results cleared'), JSON.stringify(clearedBusy.announcements));

  return {errors: session.consoleErrors().slice()};
}

let session = null;
let report = {checkedAt: new Date().toISOString(), base: BASE, cases, consoleErrors: []};
try {
  session = await openBrowser({url: BASE + '/app/?debug=run', width: 1360, height: 920, settleMs: 1400});
  console.log('Playground — ' + BASE + '/app/');
  const playgroundResult = await playground(session);
  console.log('Practice — ' + BASE + '/app/problems-v2.html?slug=two-sum&mode=problem');
  const practiceResult = await practice(session);
  report.consoleErrors = [...new Set([...playgroundResult.errors, ...practiceResult.errors])];
} catch (error) {
  check('RUN03 browser check ran to completion', false, error.message);
  if (session) report.consoleErrors = session.consoleErrors().slice();
} finally {
  if (session) await session.close();
}

report.passed = cases.filter(item => item.ok).length;
report.failed = cases.filter(item => !item.ok).length;
await mkdir('.cache/qa', {recursive: true});
await writeFile(OUT, JSON.stringify(report, null, 2) + '\n');
console.log('\nChecks: ' + report.passed + '/' + cases.length + ' passed');
console.log('Console errors: ' + report.consoleErrors.length);
console.log('Evidence: ' + OUT);
if (report.failed || report.consoleErrors.length) process.exitCode = 1;
