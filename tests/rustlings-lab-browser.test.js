// These tests exercise the real Learn page in headless Chromium/Edge. They are
// skipped on a host without a known browser, but they are not mocked: the same
// DOM buttons and localStorage progress are used by a learner.

import {test, before, after} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createServer} from 'node:net';
import {once} from 'node:events';

const root = fileURLToPath(new URL('..', import.meta.url));
const browserCandidates = [
  process.env.LAB_BROWSER_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
].filter(Boolean);

let browserPath = '';
try {
  const {access} = await import('node:fs/promises');
  for (const candidate of browserCandidates) {
    try {
      await access(candidate);
      browserPath = candidate;
      break;
    } catch {}
  }
} catch {}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const key9 = 'rlm-02-functions-flow:9';
const key10 = 'rlm-02-functions-flow:10';
const lessonUrl = '/app/learn.html?lesson=rlm-02-functions-flow&language=rust';
const solution9 = 'fn double(value: i32) -> i32 {\n    value + value\n}\nprintln!("{}", double(6));';
const starter9 = 'fn double(value: i32) -> i32 {\n    value * 2;\n}\nprintln!("{}", double(6));';
const typeError10 = [
  "fn band(score: i32) -> &'static str {",
  '    score',
  '}',
  'println!("{}", band(85));'
].join('\n');

function today() {
  return new Date().toLocaleDateString('en-CA');
}

function progressWith({labs = {}, momentum = null} = {}) {
  return {
    completed: [],
    drafts: {},
    retrievals: {},
    labs,
    awards: {},
    xp: 0,
    combo: 0,
    bestCombo: 0,
    lastId: null,
    momentum: momentum || {
      today: today(), dailyReps: 0, dailyGoal: 3, dailyAwarded: false,
      totalReps: 0, streak: 0, bestStreak: 0, clean: 0, recoveries: 0,
      scouts: 0, calibrated: 0, bossClears: 0, badges: [], lastPassAt: ''
    }
  };
}

async function freePort() {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const {port} = probe.address();
      probe.close(() => resolve(port));
    });
  });
}

async function waitForHttp(url, timeout = 15000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {}
    await sleep(150);
  }
  throw new Error(`Server did not answer ${url}`);
}

function startBrowser(profile) {
  const args = [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--disable-background-networking', '--remote-debugging-port=0', '--remote-allow-origins=*',
    `--user-data-dir=${profile}`, 'about:blank'
  ];
  const child = spawn(browserPath, args, {stdio: ['ignore', 'ignore', 'pipe']});
  const ready = new Promise((resolve, reject) => {
    let buffered = '';
    let settled = false;
    const finish = (error, url) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      clearInterval(poll);
      if (error) reject(error); else resolve(url);
    };
    const timer = setTimeout(() => finish(new Error('Browser remote debugging did not start')), 15000);
    // Edge 158 exits the launcher process at once and prints the DevTools
    // line from a child process. The profile file is the reliable hand-off.
    const poll = setInterval(async () => {
      try {
        const [port, path] = (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n');
        if (port && path) finish(null, `ws://127.0.0.1:${port.trim()}${path.trim()}`);
      } catch {}
    }, 100);
    child.stderr.on('data', chunk => {
      buffered += String(chunk);
      const match = buffered.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (match) finish(null, match[1]);
    });
    child.once('error', error => finish(error));
    child.once('exit', code => {
      if (code && !buffered.includes('DevTools listening')) finish(new Error(`Browser exited with ${code}`));
    });
  });
  return {child, ready};
}

class Cdp {
  constructor(url) {
    this.nextId = 0;
    this.pending = new Map();
    this.ws = new WebSocket(url);
    this.opened = new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, {once: true});
      this.ws.addEventListener('error', reject, {once: true});
    });
    this.ws.addEventListener('message', event => {
      let message;
      try { message = JSON.parse(String(event.data)); } catch { return; }
      const pending = this.pending.get(message.id);
      if (!pending) return;
      this.pending.delete(message.id);
      if (message.error) pending.reject(new Error(message.error.message));
      else pending.resolve(message.result);
    });
  }

  async send(method, params = {}) {
    await this.opened;
    const id = ++this.nextId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, {resolve, reject});
      this.ws.send(JSON.stringify({id, method, params}));
    });
  }

  close() {
    this.ws.close();
  }
}

async function evaluate(cdp, expression) {
  const result = await cdp.send('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true
  });
  if (result.exceptionDetails) {
    const description = result.exceptionDetails.exception?.description || result.exceptionDetails.text;
    throw new Error(description);
  }
  return result.result?.value;
}

async function waitFor(cdp, expression, timeout = 15000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    try {
      if (await evaluate(cdp, expression)) return true;
    } catch {
      // A reload can destroy the old execution context while we poll.
    }
    await sleep(100);
  }
  throw new Error(`Timed out waiting for ${expression}`);
}

async function reload(cdp, readySelector = '.momentum-panel') {
  await cdp.send('Page.reload', {ignoreCache: true});
  await waitFor(cdp, `document.readyState === 'complete' && !!document.querySelector(${JSON.stringify(readySelector)})`, 20000);
}

async function seed(cdp, progress, readySelector = '.momentum-panel') {
  await evaluate(cdp, `localStorage.removeItem('codefield.motion.v1'); localStorage.removeItem('codefield.learner.v1'); localStorage.setItem('codefield.learn.v1', ${JSON.stringify(JSON.stringify(progress))}); true`);
  await reload(cdp, readySelector);
}

function cardSelector(key) {
  return `.book-lab[data-lab-key="${key}"]`;
}

async function openLab(cdp, key) {
  await waitFor(cdp, `!!document.querySelector(${JSON.stringify(cardSelector(key))})`, 20000);
  const opened = await evaluate(cdp, `(() => {
    const card = document.querySelector(${JSON.stringify(cardSelector(key))});
    if (!card) return false;
    card.closest('details').open = true;
    card.scrollIntoView({block: 'center'});
    return true;
  })()`);
  assert.equal(opened, true, `lab ${key} should exist`);
  await waitFor(cdp, `!!document.querySelector(${JSON.stringify(`${cardSelector(key)} textarea`)})`);
}

async function setCode(cdp, key, code) {
  await evaluate(cdp, `(() => {
    const card = document.querySelector(${JSON.stringify(cardSelector(key))});
    const textarea = card?.querySelector('textarea');
    if (!textarea) return false;
    textarea.value = ${JSON.stringify(code)};
    textarea.dispatchEvent(new Event('input', {bubbles: true}));
    return true;
  })()`);
  await sleep(120);
}

async function clickCheck(cdp, key) {
  await evaluate(cdp, `document.querySelector(${JSON.stringify(cardSelector(key))})?.querySelector('.book-lab-actions .check')?.click(); true`);
}

async function clickBoss(cdp, key) {
  await evaluate(cdp, `document.querySelector(${JSON.stringify(cardSelector(key))})?.querySelector('.boss')?.click(); true`);
}

async function waitForFailure(cdp, key) {
  await waitFor(cdp, `document.querySelector(${JSON.stringify(cardSelector(key))})?.querySelector('.book-lab-output.is-fail')`);
}

async function waitForTriage(cdp, key) {
  await waitFor(cdp, `!document.querySelector(${JSON.stringify(cardSelector(key))}).querySelector('.book-lab-triage').hidden`);
}

let server;
let browser;
let cdp;
let profile;

before(async () => {
  if (!browserPath) return;
  const port = await freePort();
  profile = await mkdtemp(join(tmpdir(), 'codefield-lab-ui-'));
  server = spawn(process.execPath, ['server.js'], {
    cwd: root,
    env: {...process.env, CODEFIELD_PORT: String(port)},
    stdio: 'ignore'
  });
  await waitForHttp(`http://127.0.0.1:${port}${lessonUrl}`);

  const started = startBrowser(profile);
  browser = started.child;
  const browserWs = await started.ready;
  const browserUrl = new URL(browserWs);
  const origin = `${browserUrl.protocol === 'wss:' ? 'https:' : 'http:'}//${browserUrl.host}`;
  const target = await fetch(`${origin}/json/new?${encodeURIComponent(`http://127.0.0.1:${port}${lessonUrl}`)}`, {method: 'PUT'}).then(response => response.json());
  cdp = new Cdp(target.webSocketDebuggerUrl);
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await waitFor(cdp, `document.readyState === 'complete' && !!document.querySelector('.momentum-panel')`, 20000);
});

after(async () => {
  cdp?.close();
  if (browser && browser.exitCode === null) {
    if (process.platform === 'win32') {
      const killer = spawn('taskkill', ['/PID', String(browser.pid), '/T', '/F'], {stdio: 'ignore'});
      await once(killer, 'exit').catch(() => {});
    } else {
      browser.kill('SIGKILL');
      await once(browser, 'exit').catch(() => {});
    }
  }
  if (server && server.exitCode === null) {
    server.kill();
    await once(server, 'exit').catch(() => {});
  }
  if (profile) await rm(profile, {recursive: true, force: true}).catch(() => {});
});

const browserSkip = browserPath ? false : 'No local Chrome/Edge found; set LAB_BROWSER_PATH and run npm run test:browser.';
const browserTest = (name, fn) => test(name, {skip: browserSkip}, fn);

browserTest('a failed check replaces the momentum panel, while a repeated failure does not', async () => {
  await seed(cdp, progressWith({
    labs: {[key10]: {}},
    momentum: {
      today: today(), dailyReps: 0, dailyGoal: 3, dailyAwarded: false,
      totalReps: 3, streak: 3, bestStreak: 3, clean: 0, recoveries: 0,
      scouts: 0, calibrated: 0, bossClears: 0, badges: [], lastPassAt: ''
    }
  }));
  await openLab(cdp, key10);
  await setCode(cdp, key10, typeError10);
  await evaluate(cdp, `window.__panelBefore = document.querySelector('.momentum-panel'); true`);
  await clickCheck(cdp, key10);
  await waitForFailure(cdp, key10);
  assert.equal(await evaluate(cdp, `document.querySelector('.momentum-panel') !== window.__panelBefore`), true, 'changed momentum should replace the panel');

  await evaluate(cdp, `window.__panelBefore = document.querySelector('.momentum-panel'); true`);
  await clickCheck(cdp, key10);
  await waitForFailure(cdp, key10);
  assert.equal(await evaluate(cdp, `document.querySelector('.momentum-panel') === window.__panelBefore`), true, 'a repeated failure should keep the same panel node');
});

browserTest('boss enter and exit restore editor code, attempts, and persisted state', async () => {
  await seed(cdp, progressWith({
    labs: {[key9]: {passed: true, code: solution9, attempts: 2, hintUsed: false, confidence: 'likely'}},
    momentum: {
      today: today(), dailyReps: 0, dailyGoal: 3, dailyAwarded: false,
      totalReps: 1, streak: 1, bestStreak: 1, clean: 0, recoveries: 0,
      scouts: 0, calibrated: 0, bossClears: 0, badges: [], lastPassAt: ''
    }
  }));
  await openLab(cdp, key9);
  const beforeCode = await evaluate(cdp, `document.querySelector(${JSON.stringify(cardSelector(key9))})?.querySelector('textarea')?.value`);
  const beforeAttempts = await evaluate(cdp, `document.querySelector(${JSON.stringify(cardSelector(key9))})?.querySelector('.book-lab-attempts')?.textContent`);
  assert.equal(beforeCode, solution9);

  await clickBoss(cdp, key9);
  assert.equal(await evaluate(cdp, `document.querySelector(${JSON.stringify(cardSelector(key9))})?.querySelector('textarea')?.value`), starter9, 'boss mode restores the starter');
  assert.match(await evaluate(cdp, `document.querySelector(${JSON.stringify(cardSelector(key9))})?.querySelector('.book-lab-attempts')?.textContent`), /BOSS · 0 failed checks/);

  await clickCheck(cdp, key9);
  await waitForFailure(cdp, key9);
  assert.match(await evaluate(cdp, `document.querySelector(${JSON.stringify(cardSelector(key9))})?.querySelector('.book-lab-attempts')?.textContent`), /BOSS · 1 failed check/);

  await clickBoss(cdp, key9);
  assert.equal(await evaluate(cdp, `document.querySelector(${JSON.stringify(cardSelector(key9))})?.querySelector('textarea')?.value`), solution9, 'leaving boss restores the prior editor code');
  assert.equal(await evaluate(cdp, `document.querySelector(${JSON.stringify(cardSelector(key9))})?.querySelector('.book-lab-attempts')?.textContent`), beforeAttempts);
  const saved = await evaluate(cdp, `JSON.parse(localStorage.getItem('codefield.learner.v1') || '{}').progress?.labs?.[${JSON.stringify(key9)}]`);
  assert.equal(saved.attempts, 2);
  assert.equal(saved.code, solution9);
  assert.equal(saved.bossCleared, false);
  assert.equal('bossBackup' in saved, false);
  assert.ok(await evaluate(cdp, `!!localStorage.getItem('codefield.learn.v1')`), 'the old Learn key stays read-only');
});

browserTest('scout buttons render the correct aria-pressed state', async () => {
  await seed(cdp, progressWith({labs: {[key10]: {}}, momentum: null}));
  await openLab(cdp, key10);
  const initial = await evaluate(cdp, `[...document.querySelector(${JSON.stringify(cardSelector(key10))}).querySelectorAll('.book-lab-scout-option')].map(button => button.getAttribute('aria-pressed'))`);
  assert.ok(initial.length >= 2);
  assert.ok(initial.every(value => value === 'false'));

  await evaluate(cdp, `(() => {
    const buttons = [...document.querySelector(${JSON.stringify(cardSelector(key10))}).querySelectorAll('.book-lab-scout-option')];
    const target = buttons.find(button => button.textContent.includes('"C"')) || buttons[1];
    target.click();
  })()`);
  const solved = await evaluate(cdp, `[...document.querySelector(${JSON.stringify(cardSelector(key10))}).querySelectorAll('.book-lab-scout-option')].map(button => button.getAttribute('aria-pressed'))`);
  assert.equal(solved.filter(value => value === 'true').length, 1);
  assert.equal(solved.filter(value => value === 'false').length, solved.length - 1);
});

browserTest('triage persists after reload and stays once-only', async () => {
  await seed(cdp, progressWith({labs: {[key10]: {}}, momentum: null}));
  await openLab(cdp, key10);
  await setCode(cdp, key10, typeError10);
  await clickCheck(cdp, key10);
  await waitForTriage(cdp, key10);
  const options = await evaluate(cdp, `[...document.querySelector(${JSON.stringify(cardSelector(key10))}).querySelectorAll('.book-lab-triage-option')].map(button => button.textContent)`);
  const typeOption = options.findIndex(text => /type|trait/i.test(text));
  assert.ok(typeOption >= 0);
  await evaluate(cdp, `document.querySelector(${JSON.stringify(cardSelector(key10))}).querySelectorAll('.book-lab-triage-option')[${typeOption}].click(); true`);
  const record = await evaluate(cdp, `JSON.parse(localStorage.getItem('codefield.learner.v1') || '{}').progress?.labs?.[${JSON.stringify(key10)}]`);
  assert.equal(record.triage, true);
  assert.ok(record.triageAt);

  await reload(cdp);
  await openLab(cdp, key10);
  await clickCheck(cdp, key10);
  await waitForTriage(cdp, key10);
  assert.equal(await evaluate(cdp, `JSON.parse(localStorage.getItem('codefield.learner.v1') || '{}').progress?.labs?.[${JSON.stringify(key10)}]?.triageAt`), record.triageAt);
  assert.match(await evaluate(cdp, `document.querySelector(${JSON.stringify(cardSelector(key10))}).querySelector('.book-lab-triage-feedback')?.textContent`), /already triaged/i);
});

browserTest('Start next rep hands focus to the next mounted editor', async () => {
  await seed(cdp, progressWith({labs: {[key9]: {passed: true, code: solution9}}, momentum: null}));
  await waitFor(cdp, `!!document.querySelector(${JSON.stringify(cardSelector(key10))})`, 20000);
  await evaluate(cdp, `document.querySelector('.momentum-panel .pill-button.next')?.click(); true`);
  await waitFor(cdp, `document.activeElement?.tagName === 'TEXTAREA' && !!document.activeElement.closest(${JSON.stringify(cardSelector(key10))})`, 15000);
});

browserTest('Motion mode starts contextually, guides the next step, and persists', async () => {
  await seed(cdp, progressWith({labs: {}, momentum: null}), '.motion-toggle');
  await evaluate(cdp, `location.href = '/app/learn.html?lesson=values-types&language=javascript'; true`);
  await waitFor(cdp, `document.readyState === 'complete' && !!document.querySelector('.motion-toggle')`, 20000);
  await waitFor(cdp, `!document.documentElement.classList.contains('cf-learn-booting')`, 15000);
  await evaluate(cdp, `document.querySelector('.motion-toggle').click(); true`);
  await waitFor(cdp, `!!document.querySelector('.motion-panel .motion-step')`, 15000);
  const initial = await evaluate(cdp, `JSON.parse(localStorage.getItem('codefield.motion.v1') || '{}')`);
  assert.equal(initial.active, true);
  assert.equal(initial.trailId, 'foundations');
  assert.equal(initial.stepIndex, 1);
  assert.match(await evaluate(cdp, `document.querySelector('.motion-panel .motion-step h3')?.textContent`), /values lesson/i);

  await evaluate(cdp, `document.querySelector('.motion-panel .motion-primary').click(); true`);
  await waitFor(cdp, `document.querySelector('.motion-target')?.classList.contains('lesson-main')`, 5000);
  assert.equal(await evaluate(cdp, `document.querySelector('.motion-target')?.classList.contains('lesson-main')`), true);
  await waitFor(cdp, `document.querySelector('.motion-panel .motion-primary')?.textContent.includes('Next stop')`, 3000);

  await evaluate(cdp, `document.querySelector('.motion-panel .motion-primary').click(); true`);
  await waitFor(cdp, `document.querySelector('.motion-panel .motion-step h3')?.textContent.includes('Try the checkpoint')`, 15000);
  await waitFor(cdp, `!!document.activeElement?.closest('.motion-panel, .checkpoint, .book-lab')`, 3000);
  await waitFor(cdp, `!!document.querySelector('.motion-target.checkpoint')`, 3000);

  // One primary action does the stop, then becomes the next stop.
  await evaluate(cdp, `document.querySelector('.motion-panel .motion-primary').click(); true`);
  await waitFor(cdp, `document.querySelector('.motion-panel .motion-primary')?.textContent.includes('Next stop')`, 3000);
  await evaluate(cdp, `document.querySelector('.motion-panel .motion-primary').click(); true`);
  await waitFor(cdp, `location.pathname.endsWith('/problems-v2.html') && document.querySelector('.motion-panel .motion-step h3')?.textContent.includes('Apply it')`, 20000);
  assert.equal(await evaluate(cdp, `JSON.parse(localStorage.getItem('codefield.motion.v1') || '{}').stepIndex`), 3);

  await evaluate(cdp, `document.querySelector('.motion-stuck').click(); true`);
  await waitFor(cdp, `!!document.querySelector('.motion-rescue')`);
  assert.match(await evaluate(cdp, `document.querySelector('.motion-rescue')?.innerText`), /Take me to the next stop[\s\S]*Open the learning map[\s\S]*Open the workspace home[\s\S]*Leave Motion/);

  await evaluate(cdp, `document.querySelector('.motion-close').click(); true`);
  await waitFor(cdp, `!document.querySelector('.motion-panel')`);
  assert.equal(await evaluate(cdp, `JSON.parse(localStorage.getItem('codefield.motion.v1') || '{}').active`), false);
  await reload(cdp, '.motion-toggle');
  assert.equal(await evaluate(cdp, `!!document.querySelector('.motion-panel')`), false);
});

browserTest('Motion holds a stored step across routes before it is visited', async () => {
  await seed(cdp, progressWith({labs: {}, momentum: null}), '.motion-toggle');
  await evaluate(cdp, `location.href = '/app/learn.html?lesson=values-types&language=javascript'; true`);
  await waitFor(cdp, `document.readyState === 'complete' && !!document.querySelector('.motion-toggle')`, 20000);
  await evaluate(cdp, `localStorage.setItem('codefield.motion.v1', JSON.stringify({
    active: true, trailId: 'foundations', stepIndex: 1, done: [],
    collapsed: false, trailPinned: false
  })); location.href = '/app/projects.html'; true`);
  await waitFor(cdp, `!!document.querySelector('.motion-panel .motion-step h3')`, 20000);
  assert.match(await evaluate(cdp, `document.querySelector('.motion-panel .motion-step h3')?.textContent`), /values lesson/i);
  const held = await evaluate(cdp, `JSON.parse(localStorage.getItem('codefield.motion.v1') || '{}')`);
  assert.equal(held.stepIndex, 1);
  assert.equal(held.trailPinned, true);
});

browserTest('Motion finishes from a contextual start without a prefilled orientation visit', async () => {
  await seed(cdp, progressWith({labs: {}, momentum: null}), '.motion-toggle');
  await evaluate(cdp, `location.href = '/app/learn.html?lesson=values-types&language=javascript'; true`);
  await waitFor(cdp, `document.readyState === 'complete' && !!document.querySelector('.motion-toggle')`, 20000);
  await waitFor(cdp, `!document.documentElement.classList.contains('cf-learn-booting')`, 15000);
  await evaluate(cdp, `document.querySelector('.motion-toggle').click(); true`);
  await waitFor(cdp, `document.querySelector('.motion-panel .motion-step h3')?.textContent.includes('values lesson')`, 15000);

  const primary = `document.querySelector('.motion-panel .motion-primary').click()`;
  const next = `document.querySelector('.motion-panel .motion-primary')?.textContent.includes('Next stop')`;
  await evaluate(cdp, `${primary}; true`);
  await waitFor(cdp, next, 3000);
  await evaluate(cdp, `${primary}; true`);
  await waitFor(cdp, `document.querySelector('.motion-panel .motion-step h3')?.textContent.includes('Try the checkpoint')`, 15000);
  await evaluate(cdp, `${primary}; true`);
  await waitFor(cdp, next, 3000);
  await evaluate(cdp, `${primary}; true`);
  await waitFor(cdp, `location.pathname.endsWith('/problems-v2.html') && document.querySelector('.motion-panel .motion-step h3')?.textContent.includes('Apply it')`, 20000);
  await evaluate(cdp, `${primary}; true`);
  await waitFor(cdp, next, 3000);
  await evaluate(cdp, `${primary}; true`);
  await waitFor(cdp, `document.querySelector('.motion-panel .motion-primary')?.textContent.includes('Finish trail')`, 20000);
  await evaluate(cdp, `document.querySelector('.motion-panel .motion-primary').click(); true`);
  await waitFor(cdp, `!!document.querySelector('.motion-panel .motion-complete')`, 5000);
  assert.match(await evaluate(cdp, `document.querySelector('.motion-complete h3')?.textContent`), /reached the end/i);
  const finished = await evaluate(cdp, `JSON.parse(localStorage.getItem('codefield.motion.v1') || '{}')`);
  assert.equal(finished.done.includes('close'), true);
  assert.equal(finished.done.includes('map'), false);
});

browserTest('Motion keeps an off-trail page recoverable instead of dead-ending', async () => {
  await seed(cdp, progressWith({labs: {}, momentum: null}), '.motion-toggle');
  await evaluate(cdp, `location.href = '/app/learn.html?lesson=values-types&language=javascript'; true`);
  await waitFor(cdp, `document.readyState === 'complete' && !!document.querySelector('.motion-toggle')`, 20000);
  await waitFor(cdp, `!document.documentElement.classList.contains('cf-learn-booting')`, 15000);
  await evaluate(cdp, `document.querySelector('.motion-toggle').click(); true`);
  await waitFor(cdp, `!!document.querySelector('.motion-panel .motion-step')`, 15000);
  await evaluate(cdp, `document.querySelector('.motion-panel .motion-primary').click(); true`);
  await waitFor(cdp, `document.querySelector('.motion-panel .motion-primary')?.textContent.includes('Next stop')`, 3000);
  await evaluate(cdp, `document.querySelector('.motion-panel .motion-primary').click(); true`);
  await waitFor(cdp, `document.querySelector('.motion-panel .motion-step h3')?.textContent.includes('Try the checkpoint')`, 15000);

  await evaluate(cdp, `location.href = '/app/projects.html'; true`);
  await waitFor(cdp, `!!document.querySelector('.motion-panel .motion-step-context')`, 20000);
  assert.match(await evaluate(cdp, `document.querySelector('.motion-step-context')?.innerText`), /The trail is still here[\s\S]*Motion kept your place/i);
  assert.match(await evaluate(cdp, `document.querySelector('.motion-step-context')?.innerText`), /Choose another direction/i);
  assert.match(await evaluate(cdp, `document.querySelector('.motion-step .motion-primary')?.textContent`), /Continue to/i);
  await evaluate(cdp, `document.querySelector('.motion-close').click(); true`);
  await waitFor(cdp, `!document.querySelector('.motion-panel')`);
  await reload(cdp, '.motion-toggle');
  assert.equal(await evaluate(cdp, `!!document.querySelector('.motion-panel')`), false);
});

browserTest('Motion keeps focus when a phone reading handoff collapses the guide', async () => {
  await cdp.send('Emulation.setDeviceMetricsOverride', {width: 360, height: 720, deviceScaleFactor: 1, mobile: false});
  try {
    await seed(cdp, progressWith({labs: {}, momentum: null}), '.motion-toggle');
    await evaluate(cdp, `location.href = '/app/learn.html?lesson=values-types&language=javascript'; true`);
    await waitFor(cdp, `document.readyState === 'complete' && !!document.querySelector('.motion-toggle')`, 20000);
    await evaluate(cdp, `document.querySelector('.motion-toggle').click(); true`);
    await waitFor(cdp, `document.querySelector('.motion-panel .motion-step h3')?.textContent.includes('values lesson')`, 15000);
    await evaluate(cdp, `document.querySelector('button[data-learn-tab="code"]').click(); true`);
    // Wait for the hidden pane, not only the data flag: the guide checks
    // whether the target is visible, and a style pass that lands after the
    // click would spotlight the reading pane while it is still on screen.
    await waitFor(cdp, `document.body.dataset.learnTab === 'code' && getComputedStyle(document.querySelector('.lesson-pane')).display === 'none'`);
    await evaluate(cdp, `(() => {
      const button = document.querySelector('.motion-panel .motion-primary');
      button.focus();
      button.click();
      return true;
    })()`);
    await waitFor(cdp, `document.body.dataset.learnTab === 'lesson' && !!document.querySelector('.motion-target.lesson-main')`, 5000);
    await waitFor(cdp, `document.activeElement?.classList.contains('motion-expand')`, 3000);
  } finally {
    await cdp.send('Emulation.clearDeviceMetricsOverride');
  }
});
