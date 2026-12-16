// Focused first-paint test for Learn. It uses the real loader, the real Rust
// content pack, and both target viewports. No other Learn behavior is asserted.
import {test, before, after} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createServer} from 'node:net';
import {once} from 'node:events';
import {access} from 'node:fs/promises';

const root = fileURLToPath(new URL('..', import.meta.url));
const lessonUrl = '/app/learn.html?lesson=rust-first-steps&language=rust';
const candidates = [
  process.env.LAB_BROWSER_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
].filter(Boolean);

let browserPath = '';
for (const candidate of candidates) {
  try { await access(candidate); browserPath = candidate; break; } catch {}
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function freePort() {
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
    try { if ((await fetch(url)).ok) return; } catch {}
    await sleep(120);
  }
  throw new Error(`Server did not answer ${url}`);
}

function startBrowser(profile) {
  const child = spawn(browserPath, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--disable-background-networking', '--remote-debugging-port=0', '--remote-allow-origins=*',
    `--user-data-dir=${profile}`, 'about:blank'
  ], {stdio: ['ignore', 'ignore', 'pipe']});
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
  close() { this.ws.close(); }
}

async function evaluate(cdp, expression) {
  const result = await cdp.send('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true});
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  }
  return result.result?.value;
}

let server;
let browser;
let cdp;
let profile;
let lessonBase = '';

before(async () => {
  if (!browserPath) return;
  const port = await freePort();
  lessonBase = `http://127.0.0.1:${port}${lessonUrl}`;
  profile = await mkdtemp(join(tmpdir(), 'codefield-first-paint-'));
  server = spawn(process.execPath, ['server.js'], {
    cwd: root,
    env: {...process.env, CODEFIELD_PORT: String(port)},
    stdio: 'ignore'
  });
  await waitForHttp(lessonBase);
  const started = startBrowser(profile);
  browser = started.child;
  const browserUrl = new URL(await started.ready);
  const origin = `${browserUrl.protocol === 'wss:' ? 'https:' : 'http:'}//${browserUrl.host}`;
  const target = await fetch(`${origin}/json/new?${encodeURIComponent(lessonBase)}`, {method: 'PUT'}).then(response => response.json());
  cdp = new Cdp(target.webSocketDebuggerUrl);
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  const end = Date.now() + 15000;
  while (Date.now() < end) {
    if (await evaluate(cdp, `document.readyState === 'complete'`).catch(() => false)) break;
    await sleep(100);
  }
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

const browserTest = (name, fn) => test(name, {skip: browserPath ? false : 'No local Chrome/Edge found.'}, fn);

browserTest('Learn shows its shell and lesson text within one second at desktop and phone sizes', async () => {
  const checkFrame = async (width, height) => {
    const token = `first-paint-${width}-${Date.now()}`;
    await cdp.send('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor: 1, mobile: false});
    const started = Date.now();
    await evaluate(cdp, `location.href = ${JSON.stringify(`${lessonBase}&${token}=1`)}; true`);
    let ready = false;
    while (Date.now() - started < 1000) {
      try {
        ready = await evaluate(cdp, `(() => {
          if (innerWidth !== ${width} || innerHeight !== ${height}) return false;
          if (!location.search.includes(${JSON.stringify(token)})) return false;
          if (document.documentElement.classList.contains('cf-learn-booting')) return false;
          const shell = document.querySelector('.learn-shell');
          if (!shell) return false;
          const shellStyle = getComputedStyle(shell);
          const rect = shell.getBoundingClientRect();
          if (shellStyle.display === 'none' || shellStyle.visibility === 'hidden') return false;
          if (rect.width < 100 || rect.height < 100) return false;
          if (rect.right <= 0 || rect.bottom <= 0 || rect.left >= innerWidth || rect.top >= innerHeight) return false;
          const lesson = document.querySelector('#lesson-main');
          const title = lesson?.querySelector('h1')?.textContent.trim() || '';
          const text = lesson?.innerText.trim() || '';
          return title === 'The first Rust program' && text.length > 80;
        })()`);
      } catch {}
      if (ready) break;
      await sleep(25);
    }
    const elapsed = Date.now() - started;
    assert.ok(elapsed <= 1000, `${width}x${height} Learn first paint took ${elapsed}ms`);
    assert.equal(ready, true, `${width}x${height} Learn shell or lesson text was not ready within one second`);
  };
  try {
    await checkFrame(1440, 900);
    await checkFrame(320, 568);
  } finally {
    await cdp.send('Emulation.clearDeviceMetricsOverride');
  }
});
