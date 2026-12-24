/**
 * Cold-load baseline with the service worker disabled.
 *
 * Usage:
 *   node tools/cold-load-benchmark.mjs --samples 7 --out .cache/perf/cold-load.json
 *
 * Each sample starts a new browser profile, so HTTP cache, storage, and service
 * worker state are empty. The page's serviceWorker API is removed before app
 * scripts run, and CDP bypasses service workers as a second guard.
 *
 * Reported measures:
 *   - load: navigation start to the load event, in ms
 *   - LCP: largest contentful paint, in ms
 *   - memory: JS heap used after a forced GC, in MB
 *
 * The script prints medians and ranges. It writes every raw sample to the
 * optional --out JSON file so a future run can use the same method.
 */
import { execFile, spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

const args = {};
for (let index = 2; index < process.argv.length; index += 1) {
  const value = process.argv[index];
  if (!value.startsWith('--')) continue;
  const next = process.argv[index + 1];
  args[value.slice(2)] = next && !next.startsWith('--') ? next : 'true';
  if (args[value.slice(2)] !== 'true') index += 1;
}

const base = (args.base || process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const route = args.route || '/app/';
const sampleCount = Math.max(1, Number(args.samples) || 7);
const width = Math.max(320, Number(args.width) || 1440);
const height = Math.max(320, Number(args.height) || 900);
const settleMs = Math.max(500, Number(args.settle) || 2000);
const output = args.out || '';
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const round = (value, digits = 0) => {
  const factor = 10 ** digits;
  return Math.round(Number(value) * factor) / factor;
};

function browserExecutable() {
  const candidates = [
    process.env.CODECHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  ].filter(Boolean);
  return candidates.find(path => existsSync(path)) || null;
}

async function connect(port) {
  const version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
  const socket = new WebSocket(version.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = () => reject(Error('Could not attach to the browser.'));
  });
  let id = 0;
  const pending = new Map();
  socket.onmessage = event => {
    const message = JSON.parse(event.data);
    if (!message.id || !pending.has(message.id)) return;
    const item = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) item.reject(Error(message.error.message));
    else item.resolve(message.result);
  };
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const messageId = ++id;
    pending.set(messageId, { resolve, reject });
    socket.send(JSON.stringify({ id: messageId, method, params, sessionId }));
  });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const page = (method, params = {}) => send(method, params, sessionId);
  const evaluate = async expression => {
    const result = await page('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result?.value;
  };
  return {
    page,
    evaluate,
    browser: version.Browser || '',
    close: async () => {
      await new Promise(resolve => {
        let finished = false;
        const finish = () => {
          if (finished) return;
          finished = true;
          resolve();
        };
        socket.addEventListener('close', finish, { once: true });
        try { socket.send(JSON.stringify({ id: ++id, method: 'Browser.close' })); } catch { finish(); }
        setTimeout(finish, 3000);
      });
      try { socket.close(); } catch {}
    },
    waitFor: async (expression, timeout = 20000) => {
      const started = Date.now();
      while (Date.now() - started < timeout) {
        if (await evaluate(expression)) return true;
        await sleep(100);
      }
      throw Error(`Timed out waiting for ${expression}`);
    }
  };
}

const probe = `(() => {
  window.__cfCold = { lcpMs: 0, lcpElement: '', longTasks: 0, longTaskMs: 0 };
  try {
    new PerformanceObserver(list => {
      for (const entry of list.getEntries()) {
        if (entry.startTime >= window.__cfCold.lcpMs) {
          window.__cfCold.lcpMs = entry.startTime;
          const element = entry.element;
          window.__cfCold.lcpElement = element
            ? element.tagName.toLowerCase() + (element.id ? '#' + element.id : '')
            : '';
        }
      }
    }).observe({ type: 'largest-contentful-paint', buffered: true });
  } catch {}
  try {
    new PerformanceObserver(list => {
      for (const entry of list.getEntries()) {
        window.__cfCold.longTasks += 1;
        window.__cfCold.longTaskMs += entry.duration;
      }
    }).observe({ type: 'longtask', buffered: true });
  } catch {}
  // pwa.js checks 'serviceWorker' in navigator. Remove the API before app
  // scripts run so no worker is registered during the cold measurement.
  try { delete Navigator.prototype.serviceWorker; } catch {}
  // Keep this sample on the static first paint: the boot loader starts the
  // route bundle on an idle frame, so a no-op keeps hydration out of the
  // transfer/heap numbers. tools/startup-benchmark.mjs measures the usable
  // editor with idle hydration enabled.
  try { window.requestIdleCallback = () => 0; } catch {}
})();`;

async function runSample(index, executable) {
  const profile = await mkdtemp(join(tmpdir(), 'codefield-cold-'));
  const portFile = join(profile, 'DevToolsActivePort');
  let stderr = '';
  const child = spawn(executable, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--disable-extensions', '--mute-audio', '--hide-scrollbars',
    `--window-size=${width},${height}`, '--force-device-scale-factor=1',
    `--user-data-dir=${profile}`, '--remote-debugging-port=0', 'about:blank'
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  child.stderr.on('data', chunk => { stderr += chunk.toString(); });

  let client;
  try {
    let port = 0;
    for (let attempt = 0; attempt < 100 && !port; attempt += 1) {
      // The OS assigns the port and the browser writes it here. The launcher
      // process can exit before the browser does, so poll the file, not it.
      if (existsSync(portFile)) {
        const [line] = (await readFile(portFile, 'utf8')).trim().split(/\r?\n/);
        port = Number(line) || 0;
      }
      if (!port) await sleep(100);
    }
    if (!port) throw Error(`Browser did not write DevToolsActivePort. ${stderr.slice(-600)}`);

    let ready = false;
    for (let attempt = 0; attempt < 100 && !ready; attempt += 1) {
      try {
        const response = await fetch(`http://127.0.0.1:${port}/json/version`);
        ready = response.ok;
      } catch {}
      if (!ready) await sleep(100);
    }
    if (!ready) throw Error(`Browser did not open a debugging port. ${stderr.slice(-600)}`);

    client = await connect(port);
    await client.page('Page.enable');
    await client.page('Runtime.enable');
    await client.page('Network.enable');
    await client.page('HeapProfiler.enable');
    await client.page('Performance.enable');
    await client.page('Network.setCacheDisabled', { cacheDisabled: true });
    await client.page('Network.clearBrowserCache');
    await client.page('Network.setBypassServiceWorker', { bypass: true }).catch(() => {});
    await client.page('Emulation.setDeviceMetricsOverride', {
      width, height, deviceScaleFactor: 1, mobile: false
    });
    await client.page('Page.addScriptToEvaluateOnNewDocument', { source: probe });

    const url = new URL(route, base).href;
    const started = Date.now();
    await client.page('Page.navigate', { url });
    await client.waitFor('location.href !== "about:blank" && document.readyState === "complete" && performance.getEntriesByType("navigation").length > 0');
    await sleep(settleMs);
    // Optional first-click probe: open the first problem and wait two frames.
    const clickMs = args.click ? await client.evaluate(`(() => new Promise(resolve => {
      const item = document.querySelector('#problem-list .problem-item');
      if (!item) { resolve(null); return; }
      const start = performance.now();
      const deadline = start + 5000;
      item.click();
      const check = () => {
        const editor = document.querySelector('#practice-editor .code-editor');
        const title = document.querySelector('#practice-status-problem')?.textContent?.trim();
        if (editor && editor.getClientRects().length && title) { resolve(performance.now() - start); return; }
        if (performance.now() > deadline) { resolve(-1); return; }
        setTimeout(check, 16);
      };
      check();
    }))()`) : null;

    const state = await client.evaluate(`(() => {
      const nav = performance.getEntriesByType('navigation')[0] || {};
      const resources = performance.getEntriesByType('resource');
      const serviceWorkerResource = resources.find(entry => /\\/sw\\.js(?:$|[?#])/.test(entry.name));
      const buildResource = resources.find(entry => /\\/route-index\\.[^/]+\\.bundle\\.js(?:$|[?#])/.test(entry.name));
      const declaredBuild = document.querySelector('script[data-bundle]')?.getAttribute('data-bundle') || '';
      return {
        status: nav.responseStatus || 0,
        serviceWorkerResource: serviceWorkerResource ? serviceWorkerResource.name : '',
        build: buildResource ? buildResource.name.split('/').pop() : declaredBuild.split('/').pop(),
        loadMs: nav.loadEventEnd > 0 ? nav.loadEventEnd - nav.startTime : 0,
        domContentLoadedMs: nav.domContentLoadedEventEnd > 0 ? nav.domContentLoadedEventEnd - nav.startTime : 0,
        ttfbMs: nav.responseStart > 0 ? nav.responseStart - nav.startTime : 0,
        lcpMs: window.__cfCold?.lcpMs || 0,
        lcpElement: window.__cfCold?.lcpElement || '',
        longTasks: window.__cfCold?.longTasks || 0,
        longTaskMs: window.__cfCold?.longTaskMs || 0,
        // Include the navigation document itself: resource entries cover only
        // subresources, so summing them alone under-reports total transfer.
        transferBytes: resources.reduce((total, entry) => total + (entry.transferSize || 0), 0) + (nav.transferSize || 0),
        serviceWorkerInNavigator: 'serviceWorker' in navigator,
        resources: resources.length,
        domNodes: document.getElementsByTagName('*').length,
        title: document.title,
        userAgent: navigator.userAgent
      };
    })()`);

    if (state.status && state.status !== 200) throw Error(`Route returned HTTP ${state.status}.`);
    if (!state.loadMs) throw Error('The load event did not report a duration.');
    if (!state.lcpMs) throw Error('No largest-contentful-paint entry was observed.');
    if (state.serviceWorkerInNavigator) {
      throw Error('The service worker API was not disabled before the page loaded.');
    }
    if (state.serviceWorkerResource) {
      throw Error(`A service worker script was requested: ${state.serviceWorkerResource}`);
    }

    await client.page('HeapProfiler.collectGarbage');
    await sleep(300);
    const heap = await client.page('Runtime.getHeapUsage');
    const performanceMetrics = await client.page('Performance.getMetrics');
    const performance = Object.fromEntries((performanceMetrics.metrics || []).map(item => [item.name, item.value]));

    return {
      sample: index + 1,
      wallMs: Date.now() - started,
      url,
      browser: client.browser,
      clickMs,
      ...state,
      heapUsedBytes: heap.usedSize || 0,
      heapTotalBytes: heap.totalSize || 0,
      performance
    };
  } finally {
    await client?.close();
    // On Windows, child.kill() leaves the browser's renderer and utility
    // children behind. They accumulate across samples and slow later runs.
    if (process.platform === 'win32') {
      await new Promise(resolve => execFile('taskkill', ['/pid', String(child.pid), '/T', '/F'], () => resolve()));
    } else {
      child.kill();
    }
    // Let crashpad and utility children leave before the next sample starts.
    await sleep(1200);
    await rm(profile, { recursive: true, force: true }).catch(() => {});
  }
}

function median(values) {
  if (!values.length) return 0;
  const sorted = values.slice().sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function summary(runs, key, digits = 0) {
  const values = runs.map(run => Number(run[key]) || 0);
  return {
    median: round(median(values), digits),
    min: round(Math.min(...values), digits),
    max: round(Math.max(...values), digits),
    samples: values.map(value => round(value, digits))
  };
}

async function main() {
  const executable = browserExecutable();
  if (!executable) throw Error('No Chrome or Edge found. Set CODECHROME_PATH.');

  const runs = [];
  for (let index = 0; index < sampleCount; index += 1) {
    const run = await runSample(index, executable);
    runs.push(run);
    console.log(`sample ${run.sample}: load ${round(run.loadMs)} ms, LCP ${round(run.lcpMs)} ms, heap ${round(run.heapUsedBytes / (1024 * 1024), 2)} MB`);
  }

  const heapMB = runs.map(run => run.heapUsedBytes / (1024 * 1024));
  const report = {
    mode: 'cold-load',
    base,
    route,
    viewport: `${width}x${height}`,
    browser: runs[0]?.browser || '',
    userAgent: runs[0]?.userAgent || '',
    build: runs[0]?.build || '',
    samples: runs.length,
    at: new Date().toISOString(),
    serviceWorker: 'disabled',
    cache: 'disabled',
    freshProfilePerSample: true,
    results: {
      loadMs: summary(runs, 'loadMs'),
      lcpMs: summary(runs, 'lcpMs'),
      transferKiB: {
        median: round(median(runs.map(run => (Number(run.transferBytes) || 0) / 1024)), 1),
        max: round(Math.max(...runs.map(run => (Number(run.transferBytes) || 0) / 1024)), 1)
      },
      heapUsedMB: {
        median: round(median(heapMB), 2),
        min: round(Math.min(...heapMB), 2),
        max: round(Math.max(...heapMB), 2),
        samples: heapMB.map(value => round(value, 2))
      },
      ...(runs.some(run => Number.isFinite(run.clickMs))
        ? { clickMs: summary(runs.filter(run => Number.isFinite(run.clickMs)), 'clickMs') }
        : {})
    },
    runs
  };

  const text = JSON.stringify(report, null, 2);
  if (output) {
    await mkdir(dirname(output), { recursive: true });
    await writeFile(output, text + '\n');
  }
  console.log(`Cold load (service worker disabled), ${runs.length} sample${runs.length === 1 ? '' : 's'} at ${width}x${height}`);
  console.log(`Build: ${report.build || 'unknown'}`);
  console.log(`Load: median ${report.results.loadMs.median} ms (range ${report.results.loadMs.min}-${report.results.loadMs.max})`);
  console.log(`LCP: median ${report.results.lcpMs.median} ms (range ${report.results.lcpMs.min}-${report.results.lcpMs.max})`);
  console.log(`JS heap after GC: median ${report.results.heapUsedMB.median} MB (range ${report.results.heapUsedMB.min}-${report.results.heapUsedMB.max})`);
  if (report.results.clickMs) console.log(`First click: median ${report.results.clickMs.median} ms (range ${report.results.clickMs.min}-${report.results.clickMs.max})`);
  if (output) console.log(`Wrote ${output}`);
}

main().catch(error => {
  console.error(error?.message || error);
  process.exit(1);
});
