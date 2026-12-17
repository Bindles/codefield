// Same typing e2e harness as the 16 Dec baseline: 90-line Ruby draft (3,761 chars),
// 64-char suffix typed at the end with 8 ms gaps, fresh Edge profile, cache off.
// Usage: npm run perf:typing [-- --base=http://127.0.0.1:8765 --rounds=3 --label=x]
// or: node tools/typing-benchmark.mjs [--base=...] [--rounds=3] [--label=x]
import { execFile, spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const argv = process.argv.slice(2);
const value = name => {
  const i = argv.findIndex(a => a === `--${name}` || a.startsWith(`--${name}=`));
  if (i < 0) return '';
  const a = argv[i];
  return a.includes('=') ? a.slice(a.indexOf('=') + 1) : (argv[i + 1] || '');
};
const base = (value('base') || 'http://127.0.0.1:8765').replace(/\/$/, '');
const rounds = Math.max(1, Number(value('rounds')) || 3);
const roundFlag = argv.some(a => a === '--rounds' || a.startsWith('--rounds='));
const label = value('label') || 'bench';
const executable = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe'
].find(p => p && existsSync(p));
const sleep = ms => new Promise(r => setTimeout(r, ms));

function longDraft() {
  const lines = [];
  let index = 0;
  while (lines.length < 90) {
    const n = index;
    lines.push(`words${n} = "alpha beta gamma delta".split(" ")`);
    if (lines.length >= 90) break;
    lines.push(`counts${n} = words${n}.map { |w| w.chars.tally }`);
    if (lines.length >= 90) break;
    lines.push(`keys${n} = counts${n}.map { |h| h.keys.join("") }.join(" ")`);
    if (lines.length >= 90) break;
    lines.push(`size${n} = words${n}.sum { |w| w.length }`);
    if (lines.length >= 90) break;
    lines.push(`puts "#{keys${n}} (#{size${n}})"`);
    index += 1;
  }
  return lines.slice(0, 90).join('\n');
}
const SOURCE = longDraft();
const SUFFIX = '\nsummary = word.chars.tally.map { |k, v| "#{k}=#{v}" }.join(" ")'.slice(0, 64);

async function connect(port) {
  const version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
  const socket = new WebSocket(version.webSocketDebuggerUrl);
  await new Promise((res, rej) => { socket.onopen = res; socket.onerror = () => rej(Error('attach failed')); });
  let id = 0;
  const pending = new Map();
  socket.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) {
      const it = pending.get(m.id); pending.delete(m.id);
      if (m.error) it.reject(Error(m.error.message)); else it.resolve(m.result);
    }
  };
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const mid = ++id; pending.set(mid, { resolve, reject });
    socket.send(JSON.stringify({ id: mid, method, params, sessionId }));
  });
  return { send, close: async () => { try { await send('Browser.close'); } catch {} try { socket.close(); } catch {} } };
}

async function openPage(browser) {
  const { targetId } = await browser.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await browser.send('Target.attachToTarget', { targetId, flatten: true });
  const page = (method, params = {}) => browser.send(method, params, sessionId);
  const evaluate = async expression => {
    const r = await page('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result?.value;
  };
  await page('Page.enable'); await page('Runtime.enable'); await page('Network.enable');
  await page('Network.setCacheDisabled', { cacheDisabled: true });
  await page('Network.setBypassServiceWorker', { bypass: true }).catch(() => {});
  await page('Performance.enable');
  await page('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await page('Page.addScriptToEvaluateOnNewDocument', { source: `try { delete Navigator.prototype.serviceWorker; } catch {} window.__exceptions = []; window.addEventListener('error', e => window.__exceptions.push(String(e.message))); window.addEventListener('unhandledrejection', e => window.__exceptions.push(String(e.reason)));` });
  await page('Page.navigate', { url: `${base}/app/` });
  for (let a = 0; a < 300; a++) {
    if (await evaluate(`document.readyState === 'complete' && !!document.querySelector('#editor .code-input') && !!document.querySelector('.workspace')`)) break;
    await sleep(100);
  }
  await sleep(1800);
  return { page, evaluate, close: async () => { await browser.send('Target.closeTarget', { targetId }).catch(() => {}); } };
}

function pct(list, p) {
  const s = list.slice().sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))];
}

async function runOnce(browser) {
  const pg = await openPage(browser);
  try {
    await pg.evaluate(`(() => {
      const input = document.querySelector('#editor .code-input');
      input.focus();
      input.value = ${JSON.stringify(SOURCE)};
      input.setSelectionRange(input.value.length, input.value.length);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      return input.value.length;
    })()`);
    await sleep(1600);
    await pg.evaluate(`(() => {
      const input = document.querySelector('#editor .code-input');
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
      window.__sync = [];
      input.addEventListener('input', () => { window.__s = performance.now(); }, true);
      input.addEventListener('input', () => { window.__sync.push(performance.now() - window.__s); });
      window.__frames = [];
      let last = performance.now();
      const tick = t => { window.__frames.push(t - last); last = t; if (window.__frames.length < 5000) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
      return true;
    })()`);
    const t0 = await pg.evaluate('performance.now()');
    for (const ch of SUFFIX) {
      await pg.page('Input.insertText', { text: ch });
      await sleep(8);
    }
    await sleep(120);
    const out = await pg.evaluate(`({sync: window.__sync, frames: window.__frames.filter(f => f < 1000), len: document.querySelector('#editor .code-input').value.length, exceptions: window.__exceptions || []})`);
    const sync = out.sync;
    const mean = sync.reduce((a, b) => a + b, 0) / sync.length;
    return {
      keys: sync.length,
      syncMedian: pct(sync, 50),
      syncMean: mean,
      syncP95: pct(sync, 95),
      frameMedian: pct(out.frames, 50),
      frameMax: Math.max(...out.frames),
      valueLength: out.len,
      exceptions: out.exceptions
    };
  } finally {
    await pg.close();
  }
}

async function main() {
  if (!executable) throw Error('No Edge/Chrome found.');
  const results = [];
  for (let r = 1; r <= rounds; r++) {
    const profileDir = await mkdtemp(join(tmpdir(), 'cf-typing-'));
    const portFile = join(profileDir, 'DevToolsActivePort');
    const child = spawn(executable, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--mute-audio', `--user-data-dir=${profileDir}`, '--remote-debugging-port=0', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
    let browser = null;
    try {
      let port = 0;
      for (let a = 0; a < 100 && !port; a++) {
        if (existsSync(portFile)) { const [line] = (await readFile(portFile, 'utf8')).trim().split(/\r?\n/); port = Number(line) || 0; }
        if (!port) await sleep(100);
      }
      if (!port) throw Error('No debug port.');
      browser = await connect(port);
      const res = await runOnce(browser);
      results.push(res);
      console.log(`bench ${r}/${roundFlag ? rounds : 3}: sync median ${res.syncMedian.toFixed(2)} ms mean ${res.syncMean.toFixed(2)} ms p95 ${res.syncP95.toFixed(2)} ms; frame median ${res.frameMedian.toFixed(2)} ms max ${res.frameMax.toFixed(1)} ms; keys ${res.keys} len ${res.valueLength} exc ${res.exceptions.length}`);
    } finally {
      await browser?.close();
      if (process.platform === 'win32') await new Promise(res => execFile('taskkill', ['/pid', String(child.pid), '/T', '/F'], () => res()));
      else child.kill();
      await sleep(300);
      await rm(profileDir, { recursive: true, force: true }).catch(() => {});
    }
  }
  const avg = k => results.reduce((a, b) => a + b[k], 0) / results.length;
  console.log(JSON.stringify({
    label, base, executable,
    longDraft: { lines: SOURCE.split('\n').length, chars: SOURCE.length, suffixChars: SUFFIX.length },
    rounds: results.length,
    syncMedian: avg('syncMedian'), syncMean: avg('syncMean'), syncP95: avg('syncP95'),
    frameMedian: avg('frameMedian'), frameMaxMean: avg('frameMax'),
    exceptions: results.flatMap(r => r.exceptions), valueLengths: results.map(r => r.valueLength)
  }, null, 2));
}

main().catch(e => { console.error(e?.stack || e?.message || e); process.exit(1); });
