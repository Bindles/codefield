/**
 * Cold and repeat load of a deployed site on a throttled connection.
 *
 * Usage:
 *   node tools/deployed-load-benchmark.mjs --base https://example.com --route /app/ \
 *     --samples 5 --latency 150 --download 1600 --upload 750 --out .cache/perf/deployed-load.json
 *
 * Each sample starts a fresh browser profile with an empty HTTP cache, loads
 * the route under the throttle, then navigates to the same URL again with the
 * cache enabled. It then closes the browser and reopens the same profile for a
 * third load, so the restart result keeps the disk cache but pays DNS, TLS and
 * connection setup again. The repeat loads show what immutable hashed files
 * save: the browser reuses them without a network request.
 *
 * The service worker API is removed before app scripts run, so both phases
 * measure the HTTP cache, not a service worker. CDP network events record the
 * response headers, the content encoding and the disk/memory cache state.
 *
 * Throughput flags are in kbps, matching browser devtools. 150 ms / 1600 kbps
 * down / 750 kbps up is the Lighthouse "Fast 3G" profile.
 */
import { execFile, spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

const argv = process.argv.slice(2);
const value = name => {
  const index = argv.findLastIndex(item => item === `--${name}` || item.startsWith(`--${name}=`));
  if (index < 0) return '';
  const item = argv[index];
  if (item.includes('=')) return item.slice(item.indexOf('=') + 1);
  const next = argv[index + 1];
  return next && !next.startsWith('--') ? next : '';
};

const base = (value('base') || process.env.CODEFIELD_URL || 'https://codefield-gz63gc.freebuff.site').replace(/\/$/, '');
const route = value('route') || '/app/';
const sampleCount = Math.max(1, Number(value('samples')) || 5);
const latency = Math.max(0, Number(value('latency')) || 150);
const downloadKbps = Math.max(1, Number(value('download')) || 1600);
const uploadKbps = Math.max(1, Number(value('upload')) || 750);
const width = Math.max(320, Number(value('width')) || 1440);
const height = Math.max(320, Number(value('height')) || 900);
const settleMs = Math.max(500, Number(value('settle')) || 2500);
const output = value('out') || '';
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const round = (number, digits = 0) => {
  const factor = 10 ** digits;
  return Math.round(Number(number) * factor) / factor;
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

function headerValue(headers, name) {
  if (!headers) return '';
  const key = Object.keys(headers).find(item => item.toLowerCase() === name);
  return key ? headers[key] : '';
}

async function connect(port) {
  const version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
  const socket = new WebSocket(version.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = () => reject(Error('Could not attach to the browser.'));
  });
  let id = 0;
  let eventHandler = null;
  const pending = new Map();
  socket.onmessage = event => {
    const message = JSON.parse(event.data);
    if (message.method && eventHandler) eventHandler(message);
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
    userAgent: version['User-Agent'] || '',
    setEventHandler: handler => { eventHandler = handler; },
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
    waitFor: async (expression, timeout = 30000) => {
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
  window.__cfLoad = { lcpMs: 0, lcpElement: '', longTasks: 0, longTaskMs: 0 };
  try {
    new PerformanceObserver(list => {
      for (const entry of list.getEntries()) {
        if (entry.startTime >= window.__cfLoad.lcpMs) {
          window.__cfLoad.lcpMs = entry.startTime;
          const element = entry.element;
          window.__cfLoad.lcpElement = element
            ? element.tagName.toLowerCase() + (element.id ? '#' + element.id : '')
            : '';
        }
      }
    }).observe({ type: 'largest-contentful-paint', buffered: true });
  } catch {}
  try {
    new PerformanceObserver(list => {
      for (const entry of list.getEntries()) {
        window.__cfLoad.longTasks += 1;
        window.__cfLoad.longTaskMs += entry.duration;
      }
    }).observe({ type: 'longtask', buffered: true });
  } catch {}
  // Keep the service worker out of this measurement so repeat loads show the
  // HTTP cache and the Cache-Control headers, not the app's offline shell.
  try { delete Navigator.prototype.serviceWorker; } catch {}
})();`;

const stateProbe = `(() => {
  const nav = performance.getEntriesByType('navigation')[0] || {};
  const resources = performance.getEntriesByType('resource').map(entry => ({
    name: entry.name.replace(location.origin, ''),
    initiator: entry.initiatorType,
    transfer: entry.transferSize || 0,
    encoded: entry.encodedBodySize || 0,
    decoded: entry.decodedBodySize || 0,
    start: Math.round(entry.startTime || 0),
    end: Math.round(entry.responseEnd || 0),
    duration: Math.round(entry.duration || 0),
    delivery: entry.deliveryType || '',
    status: entry.responseStatus || 0
  }));
  const shell = resources.filter(entry => /route-core\\.[A-Z0-9]+\\.css/.test(entry.name));
  const indexCss = resources.filter(entry => /route-index\\.[A-Z0-9]+\\.css/.test(entry.name));
  const bundle = resources.filter(entry => /route-index\\.[A-Z0-9]+\\.bundle\\.js/.test(entry.name));
  return {
    status: nav.responseStatus || 0,
    protocol: nav.nextHopProtocol || '',
    documentTransferBytes: nav.transferSize || 0,
    ttfbMs: nav.responseStart > 0 ? nav.responseStart - nav.startTime : 0,
    domContentLoadedMs: nav.domContentLoadedEventEnd > 0 ? nav.domContentLoadedEventEnd - nav.startTime : 0,
    loadMs: nav.loadEventEnd > 0 ? nav.loadEventEnd - nav.startTime : 0,
    lcpMs: window.__cfLoad?.lcpMs || 0,
    lcpElement: window.__cfLoad?.lcpElement || '',
    longTasks: window.__cfLoad?.longTasks || 0,
    longTaskMs: window.__cfLoad?.longTaskMs || 0,
    domNodes: document.getElementsByTagName('*').length,
    resourceCount: resources.length,
    transferBytes: resources.reduce((total, entry) => total + entry.transfer, 0),
    encodedBytes: resources.reduce((total, entry) => total + entry.encoded, 0),
    decodedBytes: resources.reduce((total, entry) => total + entry.decoded, 0),
    networkResources: resources.filter(entry => entry.transfer > 0 && !/^(data|blob):/.test(entry.name)).map(entry => entry.name),
    shellCss: shell,
    indexCss,
    bundle,
    largest: resources.slice().sort((a, b) => b.transfer - a.transfer).slice(0, 15),
    title: document.title,
    serviceWorkerInNavigator: 'serviceWorker' in navigator
  };
})()`;

function beginPhase(name) {
  const log = {
    name,
    requests: 0,
    responses: [],
    servedFromCache: 0,
    status304: 0,
    loadingFinished: 0,
    encodedBytes: 0
  };
  return log;
}

function attachPhaseLog(client, log) {
  client.setEventHandler(message => {
    if (message.method === 'Network.requestWillBeSent') {
      log.requests += 1;
      return;
    }
    if (message.method === 'Network.responseReceived') {
      const response = message.params.response;
      log.responses.push({
        requestId: message.params.requestId,
        type: message.params.type,
        url: response.url,
        status: response.status,
        mimeType: response.mimeType,
        encoding: headerValue(response.headers, 'content-encoding'),
        cacheControl: headerValue(response.headers, 'cache-control'),
        age: headerValue(response.headers, 'age'),
        cfCacheStatus: headerValue(response.headers, 'cf-cache-status'),
        vary: headerValue(response.headers, 'vary'),
        fromDiskCache: Boolean(response.fromDiskCache),
        fromMemoryCache: Boolean(response.fromMemoryCache),
        fromPrefetchCache: Boolean(response.fromPrefetchCache),
        fromServiceWorker: Boolean(response.fromServiceWorker)
      });
      if (response.status === 304) log.status304 += 1;
      return;
    }
    if (message.method === 'Network.requestServedFromCache') {
      log.servedFromCache += 1;
      return;
    }
    if (message.method === 'Network.loadingFinished') {
      log.loadingFinished += 1;
      log.encodedBytes += message.params.encodedDataLength || 0;
    }
  });
}

function summarizeNetwork(log) {
  const cacheHits = log.responses.filter(response =>
    response.fromDiskCache || response.fromMemoryCache || response.fromPrefetchCache || response.fromServiceWorker
  ).length;
  return {
    name: log.name,
    requests: log.requests,
    responses: log.responses.length,
    cacheHits,
    networkResponses: log.responses.length - cacheHits,
    servedFromCacheEvents: log.servedFromCache,
    status304: log.status304,
    loadingFinished: log.loadingFinished,
    encodedBytes: log.encodedBytes,
    networkUrls: log.responses
      .filter(response => !(response.fromDiskCache || response.fromMemoryCache || response.fromPrefetchCache || response.fromServiceWorker))
      .map(response => ({ url: response.url, status: response.status, encoding: response.encoding, cacheControl: response.cacheControl })),
    shellCssResponses: log.responses.filter(response => /route-core\.[A-Z0-9]+\.css/.test(response.url)),
    bundleResponses: log.responses.filter(response => /route-index\.[A-Z0-9]+\.bundle\.js/.test(response.url)),
    indexCssResponses: log.responses.filter(response => /route-index\.[A-Z0-9]+\.css/.test(response.url))
  };
}

async function navigate(client, url) {
  await client.page('Page.navigate', { url });
  await client.waitFor('location.href !== "about:blank" && document.readyState === "complete" && performance.getEntriesByType("navigation").length > 0');
  await sleep(settleMs);
  return client.evaluate(stateProbe);
}

async function openBrowser(executable, profile) {
  const portFile = join(profile, 'DevToolsActivePort');
  await rm(portFile, { force: true }).catch(() => {});
  let stderr = '';
  const child = spawn(executable, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--disable-extensions', '--mute-audio', '--hide-scrollbars',
    `--window-size=${width},${height}`, '--force-device-scale-factor=1',
    `--user-data-dir=${profile}`, '--remote-debugging-port=0', 'about:blank'
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  child.stderr.on('data', chunk => { stderr += chunk.toString(); });

  try {
    let port = 0;
    for (let attempt = 0; attempt < 100 && !port; attempt += 1) {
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
        ready = (await fetch(`http://127.0.0.1:${port}/json/version`)).ok;
      } catch {}
      if (!ready) await sleep(100);
    }
    if (!ready) throw Error(`Browser did not open a debugging port. ${stderr.slice(-600)}`);

    return { client: await connect(port), child };
  } catch (error) {
    await closeBrowser(null, child);
    throw error;
  }
}

async function configurePage(client) {
  await client.page('Page.enable');
  await client.page('Runtime.enable');
  await client.page('Network.enable');
  await client.page('Network.setBypassServiceWorker', { bypass: true }).catch(() => {});
  await client.page('Emulation.setDeviceMetricsOverride', {
    width, height, deviceScaleFactor: 1, mobile: false
  });
  await client.page('Page.addScriptToEvaluateOnNewDocument', { source: probe });
  await client.page('Network.emulateNetworkConditions', {
    offline: false,
    latency,
    downloadThroughput: Math.round(downloadKbps * 1024 / 8),
    uploadThroughput: Math.round(uploadKbps * 1024 / 8),
    connectionType: 'cellular3g'
  });
  await client.page('Network.setCacheDisabled', { cacheDisabled: false });
}

async function closeBrowser(client, child) {
  await client?.close();
  if (child?.pid) {
    if (process.platform === 'win32') {
      await new Promise(resolve => execFile('taskkill', ['/pid', String(child.pid), '/T', '/F'], () => resolve()));
    } else {
      child.kill();
    }
  }
  await sleep(1200);
}

async function runSample(index, executable) {
  const profile = await mkdtemp(join(tmpdir(), 'codefield-deployed-'));
  let first = null;
  let second = null;
  try {
    first = await openBrowser(executable, profile);
    await configurePage(first.client);
    // A fresh profile is already empty. Clear the cache as a guard, then leave
    // the cache enabled so the cold load stores its files for the repeat loads.
    await first.client.page('Network.clearBrowserCache');

    const url = new URL(route, base).href;

    const coldLog = beginPhase('cold');
    attachPhaseLog(first.client, coldLog);
    const cold = await navigate(first.client, url);
    const coldNetwork = summarizeNetwork(coldLog);

    await sleep(600);

    const repeatLog = beginPhase('repeat');
    attachPhaseLog(first.client, repeatLog);
    const repeat = await navigate(first.client, url);
    const repeatNetwork = summarizeNetwork(repeatLog);

    // A returning visit starts a new browser process: the disk cache survives,
    // but DNS, TLS and the HTTP connection do not. Keep the profile and reopen
    // it for that measurement.
    await closeBrowser(first.client, first.child);
    first = null;
    await sleep(300);

    second = await openBrowser(executable, profile);
    await configurePage(second.client);
    const restartLog = beginPhase('restart');
    attachPhaseLog(second.client, restartLog);
    const restart = await navigate(second.client, url);
    const restartNetwork = summarizeNetwork(restartLog);

    for (const [label, state] of [['Cold', cold], ['Repeat', repeat], ['Restart', restart]]) {
      if (state.status && state.status !== 200) throw Error(`${label} route returned HTTP ${state.status}.`);
      if (!state.loadMs) throw Error(`${label} load event did not report a duration.`);
      if (!state.lcpMs) throw Error(`${label} had no largest-contentful-paint entry.`);
      if (state.serviceWorkerInNavigator) throw Error(`${label} did not disable the service worker API.`);
    }

    return {
      sample: index + 1,
      url,
      browser: second.client.browser,
      userAgent: second.client.userAgent,
      cold,
      coldNetwork,
      repeat,
      repeatNetwork,
      restart,
      restartNetwork
    };
  } finally {
    await closeBrowser(first?.client, first?.child);
    await closeBrowser(second?.client, second?.child);
    await rm(profile, { recursive: true, force: true }).catch(() => {});
  }
}

function median(values) {
  if (!values.length) return 0;
  const sorted = values.slice().sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function summary(runs, selector, key, digits = 0) {
  const values = runs.map(run => Number(selector(run)[key]) || 0);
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
    console.log(`sample ${run.sample}: cold ${round(run.cold.loadMs)} ms / ${round(run.cold.transferBytes / 1024, 1)} KiB · repeat ${round(run.repeat.loadMs)} ms / ${round(run.repeat.transferBytes / 1024, 1)} KiB · restart ${round(run.restart.loadMs)} ms / ${round(run.restart.transferBytes / 1024, 1)} KiB · cache ${run.repeatNetwork.cacheHits}/${run.repeatNetwork.responses} same session, ${run.restartNetwork.cacheHits}/${run.restartNetwork.responses} after restart`);
  }

  const cold = key => summary(runs, run => run.cold, key);
  const repeat = key => summary(runs, run => run.repeat, key);
  const restart = key => summary(runs, run => run.restart, key);
  const cacheHits = phase => summary(runs, run => run[`${phase}Network`], 'cacheHits');
  const trackedResponses = phase => summary(runs, run => run[`${phase}Network`], 'responses');
  const transferKiB = phase => {
    const values = runs.map(run => run[phase].transferBytes / 1024);
    return {
      median: round(median(values), 1),
      min: round(Math.min(...values), 1),
      max: round(Math.max(...values), 1),
      samples: values.map(value => round(value, 1))
    };
  };
  const documentKiB = phase => {
    const values = runs.map(run => run[phase].documentTransferBytes / 1024);
    return {
      median: round(median(values), 1),
      min: round(Math.min(...values), 1),
      max: round(Math.max(...values), 1),
      samples: values.map(value => round(value, 1))
    };
  };
  const report = {
    mode: 'deployed-load',
    base,
    route,
    viewport: `${width}x${height}`,
    throttle: {
      profile: `${latency} ms / ${downloadKbps} kbps down / ${uploadKbps} kbps up`,
      latencyMs: latency,
      downloadKbps,
      uploadKbps,
      connectionType: 'cellular3g'
    },
    browser: runs[0]?.browser || '',
    userAgent: runs[0]?.userAgent || '',
    samples: runs.length,
    at: new Date().toISOString(),
    serviceWorker: 'disabled',
    cache: 'cold: empty fresh profile · repeat: HTTP cache enabled · restart: same profile after a browser restart',
    results: {
      cold: {
        loadMs: cold('loadMs'),
        lcpMs: cold('lcpMs'),
        ttfbMs: cold('ttfbMs'),
        domContentLoadedMs: cold('domContentLoadedMs'),
        transferKiB: transferKiB('cold'),
        documentKiB: documentKiB('cold'),
        requests: cold('resourceCount'),
        cacheHits: cacheHits('cold'),
        trackedResponses: trackedResponses('cold'),
        longTaskMs: cold('longTaskMs'),
        shellCssRequests: summary(runs, run => ({ count: run.cold.shellCss.length }), 'count'),
        shellCssBytes: summary(runs, run => ({ bytes: run.cold.shellCss.reduce((total, item) => total + item.transfer, 0) }), 'bytes'),
        bundleRequests: summary(runs, run => ({ count: run.cold.bundle.length }), 'count'),
        bundleBytes: summary(runs, run => ({ bytes: run.cold.bundle.reduce((total, item) => total + item.transfer, 0) }), 'bytes')
      },
      repeat: {
        loadMs: repeat('loadMs'),
        lcpMs: repeat('lcpMs'),
        ttfbMs: repeat('ttfbMs'),
        domContentLoadedMs: repeat('domContentLoadedMs'),
        transferKiB: transferKiB('repeat'),
        documentKiB: documentKiB('repeat'),
        requests: repeat('resourceCount'),
        cacheHits: cacheHits('repeat'),
        trackedResponses: trackedResponses('repeat'),
        longTaskMs: repeat('longTaskMs'),
        shellCssRequests: summary(runs, run => ({ count: run.repeat.shellCss.length }), 'count'),
        shellCssCached: summary(runs, run => ({ count: run.repeat.shellCss.filter(item => item.transfer === 0 && item.decoded > 0).length }), 'count'),
        bundleCached: summary(runs, run => ({ count: run.repeat.bundle.filter(item => item.transfer === 0 && item.decoded > 0).length }), 'count')
      },
      restart: {
        loadMs: restart('loadMs'),
        lcpMs: restart('lcpMs'),
        ttfbMs: restart('ttfbMs'),
        domContentLoadedMs: restart('domContentLoadedMs'),
        transferKiB: transferKiB('restart'),
        documentKiB: documentKiB('restart'),
        requests: restart('resourceCount'),
        cacheHits: cacheHits('restart'),
        trackedResponses: trackedResponses('restart'),
        longTaskMs: restart('longTaskMs'),
        shellCssRequests: summary(runs, run => ({ count: run.restart.shellCss.length }), 'count'),
        shellCssCached: summary(runs, run => ({ count: run.restart.shellCss.filter(item => item.transfer === 0 && item.decoded > 0).length }), 'count'),
        bundleCached: summary(runs, run => ({ count: run.restart.bundle.filter(item => item.transfer === 0 && item.decoded > 0).length }), 'count')
      },
      transferSavedKiB: {
        median: round(median(runs.map(run => (run.cold.transferBytes - run.repeat.transferBytes) / 1024)), 1),
        min: round(Math.min(...runs.map(run => (run.cold.transferBytes - run.repeat.transferBytes) / 1024)), 1),
        max: round(Math.max(...runs.map(run => (run.cold.transferBytes - run.repeat.transferBytes) / 1024)), 1)
      },
      restartTransferSavedKiB: {
        median: round(median(runs.map(run => (run.cold.transferBytes - run.restart.transferBytes) / 1024)), 1),
        min: round(Math.min(...runs.map(run => (run.cold.transferBytes - run.restart.transferBytes) / 1024)), 1),
        max: round(Math.max(...runs.map(run => (run.cold.transferBytes - run.restart.transferBytes) / 1024)), 1)
      }
    },
    runs
  };

  const text = JSON.stringify(report, null, 2);
  if (output) {
    await mkdir(dirname(output), { recursive: true });
    await writeFile(output, text + '\n');
  }

  const fmt = entry => `${entry.median} ms (${entry.min}-${entry.max})`;
  console.log(`\nDeployed load · ${base}${route} · ${report.throttle.profile}`);
  console.log(`Samples: ${runs.length} · browser: ${report.browser} · build: ${runs[0]?.cold.largest.find(item => /route-index\..*\.bundle\.js/.test(item.name))?.name || 'unknown'}`);
  console.log('| Measure | Cold | Repeat | Repeat after restart |');
  console.log('| --- | ---: | ---: | ---: |');
  console.log(`| Load | ${fmt(report.results.cold.loadMs)} | ${fmt(report.results.repeat.loadMs)} | ${fmt(report.results.restart.loadMs)} |`);
  console.log(`| LCP | ${fmt(report.results.cold.lcpMs)} | ${fmt(report.results.repeat.lcpMs)} | ${fmt(report.results.restart.lcpMs)} |`);
  console.log(`| TTFB | ${fmt(report.results.cold.ttfbMs)} | ${fmt(report.results.repeat.ttfbMs)} | ${fmt(report.results.restart.ttfbMs)} |`);
  console.log(`| Document KiB | ${report.results.cold.documentKiB.median} | ${report.results.repeat.documentKiB.median} | ${report.results.restart.documentKiB.median} |`);
  console.log(`| Subresource KiB | ${report.results.cold.transferKiB.median} | ${report.results.repeat.transferKiB.median} | ${report.results.restart.transferKiB.median} |`);
  console.log(`| Subresource requests | ${report.results.cold.requests.median} | ${report.results.repeat.requests.median} | ${report.results.restart.requests.median} |`);
  console.log(`| HTTP cache hits (CDP) | ${report.results.cold.cacheHits.median} of ${report.results.cold.trackedResponses.median} | ${report.results.repeat.cacheHits.median} of ${report.results.repeat.trackedResponses.median} | ${report.results.restart.cacheHits.median} of ${report.results.restart.trackedResponses.median} |`);
  console.log(`| Shell CSS requests | ${report.results.cold.shellCssRequests.median} | ${report.results.repeat.shellCssRequests.median} | ${report.results.restart.shellCssRequests.median} |`);
  console.log(`| Shell CSS cached | - | ${report.results.repeat.shellCssCached.median} | ${report.results.restart.shellCssCached.median} |`);
  console.log(`| Transfer saved | - | ${report.results.transferSavedKiB.median} KiB | ${report.results.restartTransferSavedKiB.median} KiB |`);
  const coldShell = runs[0]?.coldNetwork.shellCssResponses[0];
  const repeatShell = runs[0]?.repeatNetwork.shellCssResponses[0];
  const restartShell = runs[0]?.restartNetwork.shellCssResponses[0];
  const cachedEncoding = response => response?.encoding ? `${response.encoding} (cached)` : 'cache';
  console.log(`Shell encoding: cold ${coldShell?.encoding || 'unknown'} · same-session repeat ${cachedEncoding(repeatShell)} · restart ${cachedEncoding(restartShell)}`);
  if (output) console.log(`Wrote ${output}`);
}

main().catch(error => {
  console.error(error?.message || error);
  process.exit(1);
});
