// Shared headless browser session for local checks.
//
// This module wraps one Chrome or Edge process with the DevTools protocol so
// tools and tests can seed a profile, drive the app and read the result. It
// keeps the profile in the system temp folder and always removes it on close.
//
// Example:
//   import {openBrowser} from './browser-session.mjs';
//   const session = await openBrowser({url: 'http://127.0.0.1:8765/app/'});
//   try { console.log(await session.evaluate('document.title')); }
//   finally { await session.close(); }

import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const BROWSER_CANDIDATES = [
  process.env.LAB_BROWSER_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
];

export const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

export function findBrowser() {
  return BROWSER_CANDIDATES.find(candidate => candidate && existsSync(candidate)) || '';
}

export function browserAvailable() {
  return Boolean(findBrowser());
}

async function jsonVersion(port, attempts = 60) {
  for (let i = 0; i < attempts; i++) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (response.ok) return await response.json();
    } catch {}
    await sleep(150);
  }
  throw new Error('The browser did not open its debugging port ' + port + '.');
}

export async function openBrowser({
  url = 'about:blank',
  width = 1440,
  height = 900,
  port,
  profile,
  extraArgs = [],
  settleMs = 900
} = {}) {
  const browser = findBrowser();
  if (!browser) throw new Error('No Chrome or Edge binary was found. Set LAB_BROWSER_PATH.');
  const ownProfile = !profile;
  const userDataDir = profile || await mkdtemp(join(tmpdir(), 'codefield-browser-'));
  const debuggingPort = port || 9600 + Math.floor(Math.random() * 300);
  const child = spawn(browser, [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--mute-audio',
    '--disable-extensions',
    '--disable-background-networking',
    `--user-data-dir=${userDataDir}`,
    `--remote-debugging-port=${debuggingPort}`,
    ...extraArgs,
    'about:blank'
  ], {stdio: 'ignore'});

  const version = await jsonVersion(debuggingPort);
  const socket = new WebSocket(version.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = () => reject(new Error('Could not connect to the browser debugging socket.'));
  });

  let nextId = 0;
  const pending = new Map();
  const events = [];
  socket.onmessage = message => {
    const payload = JSON.parse(message.data);
    if (payload.id && pending.has(payload.id)) {
      const call = pending.get(payload.id);
      pending.delete(payload.id);
      if (payload.error) call.reject(new Error(payload.error.message));
      else call.resolve(payload.result);
      return;
    }
    if (payload.method) events.push(payload);
  };

  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const id = ++nextId;
    pending.set(id, {resolve, reject});
    socket.send(JSON.stringify({id, method, params, sessionId}));
  });

  const target = await send('Target.createTarget', {url: 'about:blank'});
  const attached = await send('Target.attachToTarget', {targetId: target.targetId, flatten: true});
  const sessionId = attached.sessionId;
  const page = (method, params = {}) => send(method, params, sessionId);

  await page('Page.enable');
  await page('Runtime.enable');
  await page('Network.enable');
  await page('Log.enable');
  await page('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor: 1, mobile: false});

  const evaluate = async expression => {
    const result = await page('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true});
    if (result.exceptionDetails) {
      return {__error: result.exceptionDetails.exception?.description || result.exceptionDetails.text};
    }
    return result.result?.value;
  };

  const goto = async nextUrl => {
    events.length = 0;
    await page('Page.navigate', {url: nextUrl});
    for (let i = 0; i < 200; i++) {
      if (await evaluate('document.readyState === "complete"')) break;
      await sleep(80);
    }
    await sleep(settleMs);
  };

  const waitFor = async (expression, {attempts = 100, interval = 100} = {}) => {
    for (let i = 0; i < attempts; i++) {
      if (await evaluate(expression) === true) return true;
      await sleep(interval);
    }
    throw new Error('Timed out waiting for ' + expression);
  };

  const consoleErrors = () => events
    .filter(event => event.method === 'Runtime.exceptionThrown')
    .map(event => event.params.exceptionDetails.exception?.description || event.params.exceptionDetails.text)
    .filter(Boolean);

  const failedRequests = () => events
    .filter(event => event.method === 'Network.loadingFailed')
    .map(event => ({url: event.params.url || '', error: event.params.errorText || ''}));

  let closed = false;
  const close = async () => {
    if (closed) return;
    closed = true;
    try { socket.close(); } catch {}
    try { child.kill(); } catch {}
    await sleep(200);
    if (ownProfile) {
      for (let attempt = 0; attempt < 5; attempt++) {
        try { await rm(userDataDir, {recursive: true, force: true}); break; }
        catch { await sleep(200); }
      }
    }
  };

  if (url && url !== 'about:blank') await goto(url);

  return {
    browser,
    profile: userDataDir,
    port: debuggingPort,
    send,
    page,
    evaluate,
    goto,
    waitFor,
    consoleErrors,
    failedRequests,
    events,
    close
  };
}
