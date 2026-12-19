// RUN04 browser check: a loop, huge output, an offline worker and a timeout
// each stop cleanly and let the learner retry successfully.
//
// Run: node tools/resource-bound-check.mjs [http://127.0.0.1:8765]
// Evidence: .cache/qa/resource-bounds.json

import {mkdir, writeFile} from 'node:fs/promises';
import {openBrowser, sleep} from './lib/browser-session.mjs';

const BASE = (process.argv[2] || process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const OUT = '.cache/qa/resource-bounds.json';
const cases = [];

const GOOD_JS = 'console.log("RETRY-OK"); 4 + 4';
const HUGE_JS = 'for (let i = 0; i < 300000; i += 1) console.log("x".repeat(20));';
const EMPTY_JS = 'for (let i = 0; i < 250000; i += 1) console.log("");';
const HUGE_PY = 'for i in range(20000):\n    print("z" * 20)';
const HUGE_TWOSUM = [
  'function twoSum(nums, target) {',
  '  for (let i = 0; i < 3000; i += 1) console.log("x".repeat(2000));',
  '  return [0, 1];',
  '}'
].join('\n');
const TIMEOUT_JS = 'while (true) {}';
const GOOD_TWOSUM = [
  'function twoSum(nums, target) {',
  '  const seen = new Map();',
  '  for (let i = 0; i < nums.length; i += 1) {',
  '    const need = target - nums[i];',
  '    if (seen.has(need)) return [seen.get(need), i];',
  '    seen.set(nums[i], i);',
  '  }',
  '  return [];',
  '}'
].join('\n');
const SLOW_TWOSUM = [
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
const LOOP_TWOSUM = [
  'function twoSum(nums, target) {',
  '  while (true) {}',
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
    const proto = input instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
    setter.call(input, ${JSON.stringify(value)});
    input.dispatchEvent(new Event('input', {bubbles: true}));
    input.dispatchEvent(new Event('change', {bubbles: true}));
    input.focus();
    return true;
  })()`);
}

async function setLanguage(session, language) {
  await session.evaluate(`(() => {
    const select = document.querySelector('#language');
    select.value = ${JSON.stringify(language)};
    select.dispatchEvent(new Event('change', {bubbles: true}));
    return true;
  })()`);
  await session.waitFor('!!document.querySelector("#editor textarea.code-input")', {attempts: 120});
  await sleep(450);
}

async function installProbe(session, selector = '#run-announce') {
  await session.evaluate(`(() => {
    window.__cfAnnouncements = [];
    window.__cfLastAnnouncement = '';
    window.__cfObserver?.disconnect();
    const element = document.querySelector(${JSON.stringify(selector)});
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
  })()`);
}

async function resetAnnouncements(session) {
  return session.evaluate(`(() => {
    const element = document.querySelector('#run-announce, .run-stage-status');
    window.__cfLastAnnouncement = (element?.textContent || '').trim();
    window.__cfAnnouncements = [];
    return true;
  })()`);
}

async function waitPlaygroundIdle(session, expression, {attempts = 300, interval = 100} = {}) {
  await session.waitFor(`(() => {
    const status = document.querySelector('#output-status')?.textContent || '';
    return !/RUNNING|STARTING/.test(status) && !document.querySelector('#run')?.disabled && ${expression};
  })()`, {attempts, interval});
}

async function playground(session) {
  await session.goto(BASE + '/app/?debug=run');
  await session.waitFor('typeof window.__codefieldRuns === "function" && !!document.querySelector("#run-announce")', {attempts: 220, interval: 120});
  await session.waitFor('!!document.querySelector("#editor textarea.code-input")', {attempts: 100});
  await session.evaluate('const t=document.querySelector("#live-preview-toggle");if(t&&t.checked){t.checked=false;t.dispatchEvent(new Event("change",{bubbles:true}))}');
  await setLanguage(session, 'javascript');
  await installProbe(session, '#run-announce');

  // 1. Infinite loop stopped on demand, then a successful retry.
  await setCode(session, '#editor textarea.code-input', 'while (true) {}');
  await sleep(250);
  await resetAnnouncements(session);
  await session.evaluate('document.querySelector("#run").click();true');
  await session.waitFor('!document.querySelector("#stop-run").hidden && document.querySelector("#stop-run").disabled === false && document.querySelector("#run").disabled === true', {attempts: 150, interval: 80});
  const stopReady = await session.evaluate(`(() => {
    const stop = document.querySelector('#stop-run');
    const run = document.querySelector('#run');
    return {label: stop?.getAttribute('aria-label') || '', text: stop?.textContent?.trim() || '', hidden: stop?.hidden, runBusy: run?.disabled, stage: document.querySelector('.compact-runner-state')?.textContent?.trim() || ''};
  })()`);
  check('Playground shows an enabled Stop control while a loop runs', stopReady.label === 'Stop running code' && stopReady.text === 'Stop' && stopReady.hidden === false && stopReady.runBusy === true && stopReady.stage === 'RUNNING', JSON.stringify(stopReady));
  await session.evaluate('document.querySelector("#stop-run").click();true');
  await waitPlaygroundIdle(session, 'document.querySelector("#output-status").textContent.includes("STOPPED")');
  await sleep(180);
  const stopped = await session.evaluate(`(() => {
    const journal = window.__codefieldRuns?.() || {};
    return {
      status: document.querySelector('#output-status').textContent.trim(),
      note: document.querySelector('#execution-note').textContent.trim(),
      stage: document.querySelector('.compact-runner-state')?.textContent?.trim() || '',
      stopHidden: document.querySelector('#stop-run').hidden,
      runDisabled: document.querySelector('#run').disabled,
      pending: (journal.pending || []).length,
      announcements: window.__cfAnnouncements.slice()
    };
  })()`);
  check('Playground Stop ends the loop and marks the stage STOPPED', /STOPPED/.test(stopped.status) && stopped.stage === 'STOPPED' && /Run stopped/.test(stopped.note) && stopped.stopHidden && !stopped.runDisabled && stopped.pending === 0, JSON.stringify({status: stopped.status, stage: stopped.stage, note: stopped.note}));
  check('Playground Stop announces Run stopped once', stopped.announcements.filter(text => text === 'Run stopped.').length === 1 && !stopped.announcements.some(text => /^Run complete|^Run failed/.test(text)), JSON.stringify(stopped.announcements));

  await setCode(session, '#editor textarea.code-input', GOOD_JS);
  await sleep(250);
  await session.evaluate('document.querySelector("#run").click();true');
  await waitPlaygroundIdle(session, 'document.querySelector("#output").innerText.includes("RETRY-OK")');
  const loopRetry = await session.evaluate('({status:document.querySelector("#output-status").textContent.trim(),output:document.querySelector("#output").innerText,stage:document.querySelector(".compact-runner-state")?.textContent?.trim()||"",stopHidden:document.querySelector("#stop-run").hidden})');
  check('Playground retry after Stop finishes successfully', /READY/.test(loopRetry.status) && /RETRY-OK/.test(loopRetry.output) && loopRetry.stage === 'READY' && loopRetry.stopHidden, loopRetry.status + ' · ' + loopRetry.stage);

  // Core stop command uses the same guarded stopped path.
  await session.waitFor('typeof window.codefieldCore?.execute === "function"', {attempts: 100});
  await setCode(session, '#editor textarea.code-input', 'while (true) {}');
  await sleep(250);
  await resetAnnouncements(session);
  await session.evaluate('document.querySelector("#run").click();true');
  await session.waitFor('!document.querySelector("#stop-run").hidden && document.querySelector("#run").disabled === true', {attempts: 120, interval: 80});
  const coreResult = await session.evaluate('window.codefieldCore.execute("stop")');
  await waitPlaygroundIdle(session, 'document.querySelector("#output-status").textContent.includes("STOPPED")');
  await sleep(180);
  const coreStopped = await session.evaluate(`(() => ({
    status: document.querySelector('#output-status').textContent.trim(),
    note: document.querySelector('#execution-note').textContent.trim(),
    stage: document.querySelector('.compact-runner-state')?.textContent?.trim() || '',
    stopHidden: document.querySelector('#stop-run').hidden,
    runDisabled: document.querySelector('#run').disabled,
    announcements: window.__cfAnnouncements.slice()
  }))()`);
  check('Playground core stop command ends a loop with the STOPPED state', coreResult?.ok === true && /STOPPED/.test(coreStopped.status) && coreStopped.stage === 'STOPPED' && /Run stopped/.test(coreStopped.note) && coreStopped.stopHidden && !coreStopped.runDisabled && coreStopped.announcements.filter(text => text === 'Run stopped.').length === 1, JSON.stringify({result: coreResult, status: coreStopped.status, stage: coreStopped.stage}));

  // 2. Huge output stops at the cap, then a successful retry.
  await setCode(session, '#editor textarea.code-input', HUGE_JS);
  await sleep(250);
  await session.evaluate('document.querySelector("#run").click();true');
  await waitPlaygroundIdle(session, 'document.querySelector("#output .history-entry:last-child")?.innerText.includes("Output limit") || document.querySelector("#output")?.innerText.includes("Output limit")', {attempts: 250, interval: 120});
  await sleep(180);
  const limited = await session.evaluate(`(() => {
    const output = document.querySelector('#output');
    const entry = output.querySelector('.history-entry:last-child');
    const entryText = entry?.innerText || '';
    return {
      status: document.querySelector('#output-status').textContent.trim(),
      stage: document.querySelector('.compact-runner-state')?.textContent?.trim() || '',
      stopHidden: document.querySelector('#stop-run').hidden,
      runDisabled: document.querySelector('#run').disabled,
      entryLength: entryText.length,
      entryStart: entryText.slice(0, 80),
      entryTail: entryText.slice(-180),
      outputLength: output.innerText.length,
      limitShown: /Output limit reached \\(200,000 characters\\)\\. Run stopped\\./.test(entryText),
      truncated: /output truncated/.test(entryText),
      limitedMarker: /x{10}/.test(entryText)
    };
  })()`);
  check('Playground huge output stops with a bounded error and keeps part of the output', limited.limitShown && limited.limitedMarker && limited.entryLength < 210000 && limited.stage === 'ERROR' && limited.stopHidden && !limited.runDisabled, JSON.stringify({status: limited.status, stage: limited.stage, entryLength: limited.entryLength, limitShown: limited.limitShown, truncated: limited.truncated}));
  check('Playground huge output never passes the 200,000 character cap', limited.entryLength <= 201000 && limited.outputLength <= 202000, 'entry=' + limited.entryLength + ' output=' + limited.outputLength);

  await setCode(session, '#editor textarea.code-input', 'console.log("AFTER-LIMIT-OK"); 1 + 1');
  await sleep(250);
  await session.evaluate('document.querySelector("#run").click();true');
  await waitPlaygroundIdle(session, 'document.querySelector("#output").innerText.includes("AFTER-LIMIT-OK")');
  const limitRetry = await session.evaluate('({status:document.querySelector("#output-status").textContent.trim(),output:document.querySelector("#output").innerText})');
  check('Playground retry after huge output finishes successfully', /READY/.test(limitRetry.status) && /AFTER-LIMIT-OK/.test(limitRetry.output), limitRetry.status);

  // Empty console lines also count toward the cap.
  await setCode(session, '#editor textarea.code-input', EMPTY_JS);
  await sleep(250);
  await session.evaluate('document.querySelector("#run").click();true');
  await waitPlaygroundIdle(session, 'document.querySelector("#output").innerText.includes("Output limit")', {attempts: 250, interval: 120});
  await sleep(180);
  const blankLimited = await session.evaluate(`(() => {
    const output = document.querySelector('#output');
    const entry = output.querySelector('.history-entry:last-child');
    const entryText = entry?.textContent || '';
    return {
      status: document.querySelector('#output-status').textContent.trim(),
      stage: document.querySelector('.compact-runner-state')?.textContent?.trim() || '',
      entryLength: entryText.length,
      limitShown: entryText.includes('Output limit reached (200,000 characters). Run stopped.'),
      stopHidden: document.querySelector('#stop-run').hidden,
      runDisabled: document.querySelector('#run').disabled
    };
  })()`);
  check('Playground blank-line output stops at the 200,000 character cap', blankLimited.limitShown && blankLimited.entryLength <= 201000 && blankLimited.stage === 'ERROR' && blankLimited.stopHidden && !blankLimited.runDisabled, JSON.stringify({status: blankLimited.status, stage: blankLimited.stage, entryLength: blankLimited.entryLength}));

  // 3. Offline worker shows a clear error and the next Run loads it.
  await session.evaluate('document.querySelector("#reset").click();true');
  await session.waitFor('document.querySelector("#output-status").textContent.trim() === "/ IDLE"', {attempts: 100, interval: 80});
  await session.page('Network.emulateNetworkConditions', {offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0});
  await setCode(session, '#editor textarea.code-input', 'console.log("OFFLINE-RETRY-OK"); 2 + 2');
  await sleep(250);
  await session.evaluate('document.querySelector("#run").click();true');
  await waitPlaygroundIdle(session, '(() => { const status=document.querySelector("#output-status").textContent; return /ERROR|Runtime unavailable/.test(status) && /Runtime unavailable/.test(document.querySelector("#execution-note").textContent); })()', {attempts: 150, interval: 120});
  await sleep(500);
  const offline = await session.evaluate(`(() => ({
    status: document.querySelector('#output-status').textContent.trim(),
    note: document.querySelector('#execution-note').textContent.trim(),
    stage: document.querySelector('.compact-runner-state')?.textContent?.trim() || '',
    stopHidden: document.querySelector('#stop-run').hidden,
    runDisabled: document.querySelector('#run').disabled,
    output: document.querySelector('#output').innerText
  }))()`);
  check('Playground offline worker fails cleanly without a stuck Stop control', /ERROR/.test(offline.status) && /Runtime unavailable/.test(offline.note) && /Run again to retry/.test(offline.note) && offline.stage === 'ERROR' && offline.stopHidden && !offline.runDisabled, JSON.stringify({status: offline.status, stage: offline.stage, note: offline.note}));
  await session.page('Network.emulateNetworkConditions', {offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1});
  await sleep(200);
  await session.evaluate('document.querySelector("#run").click();true');
  await waitPlaygroundIdle(session, 'document.querySelector("#output").innerText.includes("OFFLINE-RETRY-OK")', {attempts: 250, interval: 120});
  const offlineRetry = await session.evaluate('({status:document.querySelector("#output-status").textContent.trim(),output:document.querySelector("#output").innerText,stage:document.querySelector(".compact-runner-state")?.textContent?.trim()||""})');
  check('Playground retry after an offline worker finishes successfully', /READY/.test(offlineRetry.status) && /OFFLINE-RETRY-OK/.test(offlineRetry.output) && offlineRetry.stage === 'READY', offlineRetry.status + ' · ' + offlineRetry.stage);

  // 4. Timeout stops the runaway worker, then a successful retry.
  await setCode(session, '#editor textarea.code-input', TIMEOUT_JS);
  await sleep(250);
  await resetAnnouncements(session);
  await session.evaluate('document.querySelector("#run").click();true');
  await session.waitFor('!document.querySelector("#stop-run").hidden && document.querySelector("#run").disabled === true', {attempts: 120, interval: 100});
  await waitPlaygroundIdle(session, 'document.querySelector("#output-status").textContent.includes("TIMEOUT")', {attempts: 150, interval: 150});
  await sleep(250);
  const timed = await session.evaluate(`(() => ({
    status: document.querySelector('#output-status').textContent.trim(),
    note: document.querySelector('#execution-note').textContent.trim(),
    stage: document.querySelector('.compact-runner-state')?.textContent?.trim() || '',
    stopHidden: document.querySelector('#stop-run').hidden,
    runDisabled: document.querySelector('#run').disabled,
    output: document.querySelector('#output').innerText
  }))()`);
  check('Playground timeout ends the run and explains the retry', /TIMEOUT/.test(timed.status) && /timed out after 10 seconds/i.test(timed.output) && /Execution timed out after 10 seconds/.test(timed.note) && timed.stage === 'ERROR' && timed.stopHidden && !timed.runDisabled, JSON.stringify({status: timed.status, stage: timed.stage, note: timed.note}));
  await setCode(session, '#editor textarea.code-input', 'console.log("TIMEOUT-RETRY-OK"); 3 + 3');
  await sleep(250);
  await session.evaluate('document.querySelector("#run").click();true');
  await waitPlaygroundIdle(session, 'document.querySelector("#output").innerText.includes("TIMEOUT-RETRY-OK")', {attempts: 300, interval: 120});
  const timeoutRetry = await session.evaluate('({status:document.querySelector("#output-status").textContent.trim(),output:document.querySelector("#output").innerText})');
  check('Playground retry after a timeout finishes successfully', /READY/.test(timeoutRetry.status) && /TIMEOUT-RETRY-OK/.test(timeoutRetry.output), timeoutRetry.status);

  // 5. Ruby output also stops inside its bounded stream, then retries.
  await setLanguage(session, 'ruby');
  await setCode(session, '#editor textarea.code-input', '10000.times { puts "y" * 30 }');
  await sleep(300);
  await session.evaluate('document.querySelector("#run").click();true');
  await session.waitFor('document.querySelector("#run").disabled === true && !document.querySelector("#stop-run").hidden', {attempts: 120, interval: 100});
  await waitPlaygroundIdle(session, 'document.querySelector("#output").innerText.includes("Output limit")', {attempts: 250, interval: 120});
  await sleep(250);
  const rubyLimited = await session.evaluate(`(() => {
    const output = document.querySelector('#output');
    const entry = output.querySelector('.history-entry:last-child');
    return {
      status: document.querySelector('#output-status').textContent.trim(),
      stage: document.querySelector('.compact-runner-state')?.textContent?.trim() || '',
      outputLength: output.innerText.length,
      limitShown: /Output limit reached \\(200,000 characters\\)\\. Run stopped\\./.test(output.innerText),
      stopHidden: document.querySelector('#stop-run').hidden,
      runDisabled: document.querySelector('#run').disabled
    };
  })()`);
  check('Ruby huge output stops at the cap with a bounded result', /ERROR/.test(rubyLimited.status) && rubyLimited.limitShown && rubyLimited.stage === 'ERROR' && rubyLimited.outputLength < 203000 && rubyLimited.stopHidden && !rubyLimited.runDisabled, JSON.stringify({status: rubyLimited.status, stage: rubyLimited.stage, outputLength: rubyLimited.outputLength}));
  await setCode(session, '#editor textarea.code-input', 'puts "RUBY-RETRY-OK"');
  await sleep(300);
  await session.evaluate('document.querySelector("#run").click();true');
  await waitPlaygroundIdle(session, 'document.querySelector("#output").innerText.includes("RUBY-RETRY-OK")', {attempts: 250, interval: 120});
  const rubyRetry = await session.evaluate('({status:document.querySelector("#output-status").textContent.trim(),output:document.querySelector("#output").innerText})');
  check('Ruby retry after huge output finishes successfully', /READY/.test(rubyRetry.status) && /RUBY-RETRY-OK/.test(rubyRetry.output), rubyRetry.status);

  // 6. Python output also stops at the cap, then retries.
  await setLanguage(session, 'python');
  await setCode(session, '#editor textarea.code-input', HUGE_PY);
  await sleep(300);
  await session.evaluate('document.querySelector("#run").click();true');
  await session.waitFor('document.querySelector("#run").disabled === true && !document.querySelector("#stop-run").hidden', {attempts: 200, interval: 120});
  await waitPlaygroundIdle(session, 'document.querySelector("#output").innerText.includes("Output limit")', {attempts: 400, interval: 150});
  await sleep(250);
  const pythonLimited = await session.evaluate(`(() => {
    const output = document.querySelector('#output');
    const entry = output.querySelector('.history-entry:last-child');
    return {
      status: document.querySelector('#output-status').textContent.trim(),
      stage: document.querySelector('.compact-runner-state')?.textContent?.trim() || '',
      outputLength: output.innerText.length,
      limitShown: output.innerText.includes('Output limit reached (200,000 characters). Run stopped.'),
      stopHidden: document.querySelector('#stop-run').hidden,
      runDisabled: document.querySelector('#run').disabled
    };
  })()`);
  check('Python huge output stops at the cap with a bounded result', /ERROR/.test(pythonLimited.status) && pythonLimited.limitShown && pythonLimited.stage === 'ERROR' && pythonLimited.outputLength < 203000 && pythonLimited.stopHidden && !pythonLimited.runDisabled, JSON.stringify({status: pythonLimited.status, stage: pythonLimited.stage, outputLength: pythonLimited.outputLength}));
  await setCode(session, '#editor textarea.code-input', 'print("PY-RETRY-OK")');
  await sleep(300);
  await session.evaluate('document.querySelector("#run").click();true');
  await waitPlaygroundIdle(session, 'document.querySelector("#output").innerText.includes("PY-RETRY-OK")', {attempts: 300, interval: 120});
  const pythonRetry = await session.evaluate('({status:document.querySelector("#output-status").textContent.trim(),output:document.querySelector("#output").innerText})');
  check('Python retry after huge output finishes successfully', /READY/.test(pythonRetry.status) && /PY-RETRY-OK/.test(pythonRetry.output), pythonRetry.status);

  return {errors: session.consoleErrors().slice()};
}

async function practice(session) {
  await session.goto(BASE + '/app/problems-v2.html?slug=two-sum&mode=problem&debug=run');
  await session.waitFor('typeof window.__codefieldRuns === "function"', {attempts: 260, interval: 120});
  await session.waitFor('!!document.querySelector("#practice-editor textarea.code-input") && !!document.querySelector(".run-stage-status")', {attempts: 220, interval: 120});
  await session.evaluate('const t=document.querySelector("#trace-toggle");if(t&&t.checked){t.checked=false;t.dispatchEvent(new Event("change",{bubbles:true}))}');
  await sleep(400);
  await installProbe(session, '.run-stage-status');

  // 0. Offline worker fails clearly, then an online retry passes and becomes the baseline.
  await setCode(session, '#practice-editor textarea.code-input', GOOD_TWOSUM);
  await sleep(300);
  await session.page('Network.emulateNetworkConditions', {offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0});
  await session.evaluate('document.querySelector("#test-run").click();true');
  await session.waitFor('!document.querySelector("#test-run").disabled && /Could not run|runtime could not load|worker/i.test(document.querySelector("#results").innerText + " " + document.querySelector("#test-status").textContent)', {attempts: 120, interval: 120});
  await sleep(350);
  const offline = await session.evaluate(`(() => ({
    results: document.querySelector('#results').innerText,
    status: document.querySelector('#test-status').textContent.trim(),
    stageState: document.querySelector('.run-stage')?.dataset.state || '',
    stageStatus: document.querySelector('.run-stage-status').textContent.trim(),
    stopHidden: document.querySelector('#stop-run').hidden,
    runDisabled: document.querySelector('#test-run').disabled,
    runLabel: document.querySelector('#test-run').textContent.trim()
  }))()`);
  check('Practice offline worker fails cleanly without a stuck Stop control', /could not load/i.test(offline.results) && /Could not run/.test(offline.status) && offline.stageState === 'fail' && offline.stopHidden && !offline.runDisabled && offline.runLabel === '▶  Run examples', JSON.stringify({status: offline.status, stageState: offline.stageState, stageStatus: offline.stageStatus, runLabel: offline.runLabel, result: offline.results.slice(0, 160)}));
  await session.page('Network.emulateNetworkConditions', {offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1});
  await sleep(200);
  await session.evaluate('document.querySelector("#test-run").click();true');
  await session.waitFor('!document.querySelector("#test-run").disabled && document.querySelector("#results").innerText.includes("published examples pass") && document.querySelector(".run-stage").dataset.state === "pass"', {attempts: 400, interval: 120});
  await sleep(250);
  const baseline = await session.evaluate('({results:document.querySelector("#results").innerText,stage:document.querySelector(".run-stage-status").textContent.trim(),state:document.querySelector(".run-stage").dataset.state,stopHidden:document.querySelector("#stop-run").hidden})');
  check('Practice offline worker retry passes and becomes the baseline', /published examples pass/.test(baseline.results) && baseline.state === 'pass' && baseline.stopHidden, baseline.state + ' · ' + baseline.stage);

  // 1. Loop stopped on demand keeps old results, then a successful retry.
  await setCode(session, '#practice-editor textarea.code-input', LOOP_TWOSUM);
  await sleep(250);
  await resetAnnouncements(session);
  await session.evaluate('document.querySelector("#test-run").click();true');
  await session.waitFor('!document.querySelector("#stop-run").hidden && document.querySelector("#test-run").disabled === true && document.querySelector("#results").getAttribute("aria-busy") === "true"', {attempts: 150, interval: 80});
  const busy = await session.evaluate(`(() => {
    const stop = document.querySelector('#stop-run');
    return {label: stop?.getAttribute('aria-label') || '', text: stop?.textContent?.trim() || '', hidden: stop?.hidden, runDisabled: document.querySelector('#test-run').disabled, results: document.querySelector('#results').innerText, banner: document.querySelector('.practice-stale-banner')?.hidden === false ? document.querySelector('.practice-stale-banner').textContent.trim() : ''};
  })()`);
  check('Practice shows an enabled Stop control while a loop runs', busy.label === 'Stop running examples' && busy.text === 'Stop' && busy.hidden === false && busy.runDisabled === true && /published examples pass/.test(busy.results), JSON.stringify({label: busy.label, text: busy.text, hidden: busy.hidden, runDisabled: busy.runDisabled}));
  await session.evaluate('document.querySelector("#stop-run").click();true');
  await session.waitFor('!document.querySelector("#test-run").disabled && document.querySelector("#test-status").textContent.trim() === "Run stopped"', {attempts: 120, interval: 100});
  await sleep(300);
  const stopped = await session.evaluate(`(() => {
    const results = document.querySelector('#results');
    const banner = document.querySelector('.practice-stale-banner');
    const journal = window.__codefieldRuns?.() || {};
    return {
      results: results.innerText,
      busy: results.getAttribute('aria-busy'),
      stale: results.dataset.stale || '',
      banner: banner && !banner.hidden ? banner.textContent.trim() : '',
      stageState: document.querySelector('.run-stage')?.dataset.state || '',
      stageStatus: document.querySelector('.run-stage-status').textContent.trim(),
      status: document.querySelector('#test-status').textContent.trim(),
      badge: document.querySelector('#practice-status-run')?.textContent?.trim() || '',
      runDisabled: document.querySelector('#test-run').disabled,
      runLabel: document.querySelector('#test-run').textContent.trim(),
      stopHidden: document.querySelector('#stop-run').hidden,
      pending: (journal.pending || []).length,
      lastEntry: (journal.entries || []).at(-1) || null,
      announcements: window.__cfAnnouncements.slice()
    };
  })()`);
  check('Practice Stop keeps the previous result and marks it stopped', /published examples pass/.test(stopped.results) && stopped.busy === 'false' && stopped.stale === 'true' && stopped.banner === 'STOPPED · PREVIOUS RESULT KEPT' && stopped.stageState === 'stopped' && stopped.stageStatus === 'Run stopped.' && stopped.status === 'Run stopped' && stopped.badge === 'STOPPED' && stopped.runDisabled === false && stopped.runLabel === '▶  Run examples' && stopped.stopHidden === true, JSON.stringify({busy: stopped.busy, stale: stopped.stale, banner: stopped.banner, stageState: stopped.stageState, stageStatus: stopped.stageStatus, status: stopped.status, badge: stopped.badge, runLabel: stopped.runLabel}));
  check('Practice Stop releases the run journal as cancelled and announces Run stopped once', stopped.pending === 0 && stopped.lastEntry?.status === 'cancelled' && stopped.lastEntry?.applied === false && stopped.announcements.filter(text => text === 'Run stopped.').length === 1 && !stopped.announcements.some(text => /^Run complete|^Run failed/.test(text)), JSON.stringify({lastEntry: stopped.lastEntry && {status: stopped.lastEntry.status, applied: stopped.lastEntry.applied}, pending: stopped.pending, announcements: stopped.announcements}));

  await setCode(session, '#practice-editor textarea.code-input', GOOD_TWOSUM);
  await sleep(300);
  await session.evaluate('document.querySelector("#test-run").click();true');
  await session.waitFor('!document.querySelector("#test-run").disabled && document.querySelector("#results").innerText.includes("published examples pass") && document.querySelector(".run-stage").dataset.state === "pass"', {attempts: 400, interval: 120});
  await sleep(250);
  const retry = await session.evaluate(`(() => {
    const banner = document.querySelector('.practice-stale-banner');
    return {results: document.querySelector('#results').innerText, banner: banner && !banner.hidden ? banner.textContent.trim() : '', stale: document.querySelector('#results').dataset.stale || '', stageState: document.querySelector('.run-stage').dataset.state, stopHidden: document.querySelector('#stop-run').hidden, runDisabled: document.querySelector('#test-run').disabled};
  })()`);
  check('Practice retry after Stop passes and clears the kept-result banner', /published examples pass/.test(retry.results) && retry.banner === '' && retry.stale === '' && retry.stageState === 'pass' && retry.stopHidden && !retry.runDisabled, JSON.stringify({banner: retry.banner, stale: retry.stale, stageState: retry.stageState}));

  // 2b. Huge JavaScript logs stop at the shared cap, then retry.
  await setCode(session, '#practice-editor textarea.code-input', HUGE_TWOSUM);
  await sleep(300);
  await session.evaluate('document.querySelector("#test-run").click();true');
  await session.waitFor('!document.querySelector("#test-run").disabled && document.querySelector("#results").innerText.includes("Output limit reached")', {attempts: 250, interval: 120});
  await sleep(300);
  const practiceHuge = await session.evaluate(`(() => {
    const results = document.querySelector('#results');
    return {
      resultsLength: results.innerText.length,
      limitShown: results.innerText.includes('Output limit reached (200,000 characters). Run stopped.'),
      status: document.querySelector('#test-status').textContent.trim(),
      stageState: document.querySelector('.run-stage')?.dataset.state || '',
      stopHidden: document.querySelector('#stop-run').hidden,
      runDisabled: document.querySelector('#test-run').disabled,
      runLabel: document.querySelector('#test-run').textContent.trim()
    };
  })()`);
  check('Practice huge JavaScript output stops at the shared cap', practiceHuge.limitShown && practiceHuge.resultsLength < 260000 && practiceHuge.stageState === 'fail' && practiceHuge.stopHidden && !practiceHuge.runDisabled && practiceHuge.runLabel === '▶  Run examples', JSON.stringify({status: practiceHuge.status, stageState: practiceHuge.stageState, resultsLength: practiceHuge.resultsLength, runLabel: practiceHuge.runLabel}));
  await setCode(session, '#practice-editor textarea.code-input', GOOD_TWOSUM);
  await sleep(300);
  await session.evaluate('document.querySelector("#test-run").click();true');
  await session.waitFor('!document.querySelector("#test-run").disabled && document.querySelector("#results").innerText.includes("published examples pass") && document.querySelector(".run-stage").dataset.state === "pass"', {attempts: 400, interval: 120});
  const practiceHugeRetry = await session.evaluate('({results:document.querySelector("#results").innerText,stageState:document.querySelector(".run-stage").dataset.state,stopHidden:document.querySelector("#stop-run").hidden})');
  check('Practice retry after huge output passes', /published examples pass/.test(practiceHugeRetry.results) && practiceHugeRetry.stageState === 'pass' && practiceHugeRetry.stopHidden, practiceHugeRetry.stageState);

  // 3. Timeout ends an infinite loop and the next Run works.
  await setCode(session, '#practice-editor textarea.code-input', LOOP_TWOSUM);
  await sleep(250);
  await resetAnnouncements(session);
  await session.evaluate('document.querySelector("#test-run").click();true');
  await session.waitFor('!document.querySelector("#stop-run").hidden && document.querySelector("#test-run").disabled === true', {attempts: 120, interval: 100});
  await session.waitFor('!document.querySelector("#test-run").disabled && /Stopped after 8 seconds/.test(document.querySelector("#results").innerText)', {attempts: 140, interval: 150});
  await sleep(300);
  const timed = await session.evaluate(`(() => {
    const journal = window.__codefieldRuns?.() || {};
    return {
      results: document.querySelector('#results').innerText,
      status: document.querySelector('#test-status').textContent.trim(),
      stageState: document.querySelector('.run-stage')?.dataset.state || '',
      stageStatus: document.querySelector('.run-stage-status').textContent.trim(),
      stopHidden: document.querySelector('#stop-run').hidden,
      runDisabled: document.querySelector('#test-run').disabled,
      runLabel: document.querySelector('#test-run').textContent.trim(),
      pending: (journal.pending || []).length,
      announcements: window.__cfAnnouncements.slice()
    };
  })()`);
  check('Practice timeout ends the run with the 8 second message and re-enables Run', timed.results.includes('Stopped after 8 seconds. Check for an infinite loop.') && /Could not run/.test(timed.status) && timed.stageState === 'fail' && timed.stopHidden && !timed.runDisabled && timed.runLabel === '▶  Run examples' && timed.pending === 0, JSON.stringify({status: timed.status, stageState: timed.stageState, stageStatus: timed.stageStatus, pending: timed.pending}));
  await setCode(session, '#practice-editor textarea.code-input', GOOD_TWOSUM);
  await sleep(300);
  await session.evaluate('document.querySelector("#test-run").click();true');
  await session.waitFor('!document.querySelector("#test-run").disabled && document.querySelector("#results").innerText.includes("published examples pass") && document.querySelector(".run-stage").dataset.state === "pass"', {attempts: 400, interval: 120});
  const timeoutRetry = await session.evaluate('({results:document.querySelector("#results").innerText,stageState:document.querySelector(".run-stage").dataset.state,stopHidden:document.querySelector("#stop-run").hidden})');
  check('Practice retry after a timeout passes', /published examples pass/.test(timeoutRetry.results) && timeoutRetry.stageState === 'pass' && timeoutRetry.stopHidden, timeoutRetry.stageState);

  return {errors: session.consoleErrors().slice()};
}

let session = null;
let report = {checkedAt: new Date().toISOString(), base: BASE, cases, consoleErrors: []};
try {
  session = await openBrowser({url: 'about:blank', width: 1360, height: 920, settleMs: 1400});
  // Disable the app-shell service worker so the offline case hits the network.
  await session.page('Page.addScriptToEvaluateOnNewDocument', {source: 'try{delete Navigator.prototype.serviceWorker}catch{}'});
  console.log('Playground — ' + BASE + '/app/');
  const playgroundResult = await playground(session);
  console.log('Practice — ' + BASE + '/app/problems-v2.html?slug=two-sum&mode=problem');
  const practiceResult = await practice(session);
  report.consoleErrors = [...new Set([...playgroundResult.errors, ...practiceResult.errors])];
} catch (error) {
  check('RUN04 browser check ran to completion', false, error.message);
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
