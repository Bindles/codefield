// Startup and interaction baseline for the Playground route.
//
// Measures 20 cold samples (one fresh browser profile each) and 20 warm
// samples (reloads in one profile). A sample ends when the editor holds text
// and the Run button is enabled, so the number describes a usable page, not
// just a finished network load. Transfer bytes and long tasks come from the
// browser performance timeline.
//
// Usage:
//   node tools/startup-benchmark.mjs
//   node tools/startup-benchmark.mjs --cold 20 --warm 20 --out .cache/perf/startup.json
//
// The tool prints p50 and p95 and writes every raw sample to the output file.

import os from 'node:os';
import {mkdir, writeFile} from 'node:fs/promises';
import {dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {openBrowser, sleep} from './lib/browser-session.mjs';

// Runs before every page script. The interval records the first moment the
// page is usable: the editor has text, the Run button is enabled and the
// language picker has a value.
export const BOOT_PROBE = `(() => {
  const boot = window.__cfBoot = {readyAt: null, longTasks: [], errors: []};
  try {
    new PerformanceObserver(list => {
      for (const entry of list.getEntries()) {
        boot.longTasks.push({start: entry.startTime, duration: entry.duration});
      }
    }).observe({type: 'longtask', buffered: true});
  } catch {}
  addEventListener('error', event => boot.errors.push(String(event.message || event.type)));
  const started = performance.now();
  const timer = setInterval(() => {
    const editor = document.querySelector('#editor textarea.code-input');
    const run = document.querySelector('#run');
    const language = document.querySelector('#language');
    if (editor && editor.value && run && !run.disabled && language && language.value) {
      boot.readyAt = performance.now();
      clearInterval(timer);
    }
    if (performance.now() - started > 30000) clearInterval(timer);
  }, 16);
})();`;

export function percentile(values, p) {
  const numbers = values.filter(value => Number.isFinite(value)).sort((a, b) => a - b);
  if (!numbers.length) return null;
  const rank = (numbers.length - 1) * Math.min(1, Math.max(0, p));
  const low = Math.floor(rank);
  const high = Math.ceil(rank);
  if (low === high) return numbers[low];
  return numbers[low] + (numbers[high] - numbers[low]) * (rank - low);
}

function distribution(values) {
  return {
    p50: percentile(values, 0.5),
    p95: percentile(values, 0.95),
    min: values.length ? Math.min(...values) : null,
    max: values.length ? Math.max(...values) : null
  };
}

export function summarizeSamples(samples) {
  const ok = samples.filter(sample => sample && !sample.error);
  const ready = ok.map(sample => sample.readyAt);
  const load = ok.map(sample => sample.loadMs);
  const dom = ok.map(sample => sample.domContentLoadedMs);
  const ttfb = ok.map(sample => sample.ttfbMs);
  const bytes = ok.map(sample => sample.transferBytes);
  const longCount = ok.map(sample => sample.longTaskCount);
  const longTotal = ok.map(sample => sample.longTaskTotalMs);
  return {
    requested: samples.length,
    completed: ok.length,
    failed: samples.length - ok.length,
    ready: distribution(ready),
    load: distribution(load),
    domContentLoaded: distribution(dom),
    ttfb: distribution(ttfb),
    transferBytes: distribution(bytes),
    longTasks: {
      count: distribution(longCount),
      totalMs: distribution(longTotal)
    }
  };
}

// Pure reducer for browser performance entries. Kept out of the page probe so
// the maths can be tested in Node.
export function metricsFromEntries({navigation = {}, resources = [], boot = {}} = {}) {
  const sum = key => resources.reduce((total, entry) => total + (Number(entry[key]) || 0), 0) +
    (Number(navigation[key]) || 0);
  const longTasks = Array.isArray(boot.longTasks) ? boot.longTasks : [];
  return {
    readyAt: Number.isFinite(boot.readyAt) ? Math.round(boot.readyAt * 10) / 10 : null,
    ttfbMs: Math.round(Number(navigation.responseStart) || 0),
    domContentLoadedMs: Math.round(Number(navigation.domContentLoadedEventEnd) || 0),
    loadMs: Math.round(Number(navigation.loadEventEnd) || 0),
    transferBytes: sum('transferSize'),
    encodedBytes: sum('encodedBodySize'),
    decodedBytes: sum('decodedBodySize'),
    resourceCount: resources.length,
    cachedResources: resources.filter(entry => (Number(entry.transferSize) || 0) === 0).length,
    longTaskCount: longTasks.length,
    longTaskTotalMs: Math.round(longTasks.reduce((total, entry) => total + (Number(entry.duration) || 0), 0)),
    longTaskMaxMs: Math.round(longTasks.reduce((max, entry) => Math.max(max, Number(entry.duration) || 0), 0)),
    errors: Array.isArray(boot.errors) ? boot.errors.slice(0, 5) : []
  };
}

export function describeEnvironment({cpu = os.cpus()[0]?.model?.trim() || '', memoryBytes = os.totalmem()} = {}) {
  return {
    platform: os.platform(),
    arch: os.arch(),
    release: os.release(),
    version: os.version(),
    hostname: os.hostname(),
    cpu,
    cores: os.cpus().length,
    memoryBytes,
    memoryGiB: Math.round((memoryBytes / 1024 ** 3) * 10) / 10,
    node: process.version
  };
}

function parseArgs(argv) {
  const args = {};
  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index];
    if (!value.startsWith('--')) continue;
    const next = argv[index + 1];
    args[value.slice(2)] = next && !next.startsWith('--') ? next : 'true';
    if (args[value.slice(2)] !== 'true') index += 1;
  }
  return args;
}

async function browserVersion(port) {
  try {
    const version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
    return version.Browser || '';
  } catch {
    return '';
  }
}

async function measure(session, url, {settleMs = 250} = {}) {
  // A navigation resolves before the new document commits. Compare the document
  // time origin so a poll can never read the previous page's readiness.
  const before = await session.evaluate('performance.timeOrigin');
  await session.page('Page.navigate', {url});
  for (let attempt = 0; attempt < 400; attempt += 1) {
    const state = await session.evaluate('({origin: performance.timeOrigin, ready: Number.isFinite(window.__cfBoot?.readyAt)})');
    if (state && state.origin !== before && state.ready === true) break;
    await sleep(25);
  }
  // Let the long-task observer and the first paint tail settle.
  await sleep(settleMs);
  const raw = await session.evaluate(`(() => {
    const navigation = performance.getEntriesByType('navigation')[0] || {};
    const entries = performance.getEntriesByType('resource').map(entry => ({
      transferSize: entry.transferSize,
      encodedBodySize: entry.encodedBodySize,
      decodedBodySize: entry.decodedBodySize
    }));
    return {navigation: {
      responseStart: navigation.responseStart,
      domContentLoadedEventEnd: navigation.domContentLoadedEventEnd,
      loadEventEnd: navigation.loadEventEnd,
      transferSize: navigation.transferSize,
      encodedBodySize: navigation.encodedBodySize,
      decodedBodySize: navigation.decodedBodySize
    }, resources: entries, boot: window.__cfBoot || {}};
  })()`);
  if (!raw || raw.__error) throw new Error(raw?.__error || 'The page did not return metrics.');
  const metrics = metricsFromEntries(raw);
  if (metrics.readyAt === null) throw new Error('The editor was not usable within 10 seconds.');
  metrics.title = await session.evaluate('document.title');
  return metrics;
}

async function coldSample(url, width, height) {
  const session = await openBrowser({url: 'about:blank', width, height, settleMs: 0});
  try {
    const version = await browserVersion(session.port);
    await session.page('Page.addScriptToEvaluateOnNewDocument', {source: BOOT_PROBE});
    const metrics = await measure(session, url);
    const errors = session.consoleErrors();
    const failed = session.failedRequests();
    return {...metrics, browser: version, consoleErrors: errors, failedRequests: failed};
  } finally {
    await session.close();
  }
}

async function warmSamples(url, width, height, count) {
  const session = await openBrowser({url: 'about:blank', width, height, settleMs: 0});
  const samples = [];
  try {
    await session.page('Page.addScriptToEvaluateOnNewDocument', {source: BOOT_PROBE});
    // The first navigation fills the HTTP cache and the service worker. It is
    // not counted as a warm sample.
    await measure(session, url);
    for (let index = 0; index < count; index += 1) {
      const metrics = await measure(session, url);
      samples.push(metrics);
    }
    return samples;
  } finally {
    await session.close();
  }
}

// Click the problem picker and stop on the frame where the dialog is open.
// This is the smallest real interaction a first session performs.
async function interactionSamples(session, count) {
  const samples = [];
  for (let index = 0; index < count; index += 1) {
    const ms = await session.evaluate(`(() => new Promise(resolve => {
      const trigger = document.querySelector('#problem-picker-open');
      const dialog = document.querySelector('#problem-picker');
      if (!trigger || !dialog) { resolve(-1); return; }
      const started = performance.now();
      trigger.click();
      const check = () => {
        if (dialog.open) { requestAnimationFrame(() => resolve(Math.round((performance.now() - started) * 10) / 10)); return; }
        if (performance.now() - started > 3000) { resolve(-1); return; }
        setTimeout(check, 8);
      };
      check();
    }))()`);
    if (Number.isFinite(ms) && ms >= 0) samples.push(ms);
    await session.evaluate('document.querySelector("#problem-picker-close")?.click()');
    await sleep(60);
  }
  return samples;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const base = (args.base || process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
  const route = args.route || '/app/';
  const url = new URL(route, base).href;
  const coldCount = Math.max(1, Number(args.cold) || 20);
  const warmCount = Math.max(1, Number(args.warm) || 20);
  const interactionCount = Math.max(1, Number(args.interaction) || 10);
  const width = Math.max(320, Number(args.width) || 1440);
  const height = Math.max(320, Number(args.height) || 900);
  const output = args.out || '.cache/perf/startup.json';
  const environment = describeEnvironment();

  console.log('Codefield startup baseline');
  console.log(`  URL: ${url} at ${width}x${height}`);
  console.log(`  Hardware: ${environment.cpu}, ${environment.cores} cores, ${environment.memoryGiB} GiB`);
  console.log(`  System: ${environment.platform} ${environment.release} (${environment.version})`);
  console.log(`  Cold samples: ${coldCount} · warm samples: ${warmCount}`);

  const cold = [];
  let browser = '';
  const started = Date.now();
  for (let index = 0; index < coldCount; index += 1) {
    try {
      const sample = await coldSample(url, width, height);
      browser = sample.browser || browser;
      cold.push(sample);
      process.stdout.write(`  cold ${index + 1}/${coldCount}: ${Math.round(sample.readyAt)} ms ready\r`);
    } catch (error) {
      cold.push({error: error.message});
      process.stdout.write(`  cold ${index + 1}/${coldCount}: failed (${error.message})\r`);
    }
  }
  console.log('');

  const warm = await warmSamples(url, width, height, warmCount);
  console.log(`  warm: ${warm.length}/${warmCount} complete`);
  let interaction = [];
  const interactionSession = await openBrowser({url, width, height, settleMs: 1200});
  try {
    interaction = await interactionSamples(interactionSession, interactionCount);
  } finally {
    await interactionSession.close();
  }
  console.log(`  interactions: ${interaction.length}/${interactionCount} complete`);

  const coldSummary = summarizeSamples(cold);
  const warmSummary = summarizeSamples(warm);
  const report = {
    checkedAt: new Date().toISOString(),
    url,
    viewport: {width, height},
    environment,
    browser,
    durationMs: Date.now() - started,
    cold: {summary: coldSummary, samples: cold},
    warm: {summary: warmSummary, samples: warm},
    interaction: {count: interactionCount, summary: distribution(interaction), samples: interaction}
  };

  await mkdir(dirname(output), {recursive: true});
  await writeFile(output, JSON.stringify(report, null, 2) + '\n');

  const line = (label, summary) => {
    const ms = value => value === null ? '—' : Math.round(value).toLocaleString('en-US');
    console.log(`${label}`);
    console.log(`  usable editor  p50 ${ms(summary.ready.p50)} ms · p95 ${ms(summary.ready.p95)} ms · min ${ms(summary.ready.min)} · max ${ms(summary.ready.max)}`);
    console.log(`  load event     p50 ${ms(summary.load.p50)} ms · p95 ${ms(summary.load.p95)} ms`);
    console.log(`  DCL            p50 ${ms(summary.domContentLoaded.p50)} ms · p95 ${ms(summary.domContentLoaded.p95)} ms`);
    console.log(`  transfer       p50 ${ms(summary.transferBytes.p50)} bytes · p95 ${ms(summary.transferBytes.p95)} bytes`);
    console.log(`  long tasks     p50 ${summary.longTasks.count.p50 ?? 0} · p95 ${summary.longTasks.count.p95 ?? 0} · p50 total ${ms(summary.longTasks.totalMs.p50)} ms`);
  };

  console.log('');
  line(`Cold (${coldSummary.completed}/${coldSummary.requested} complete)`, coldSummary);
  console.log('');
  line(`Warm (${warmSummary.completed}/${warmSummary.requested} complete)`, warmSummary);
  console.log('');
  const interactionSummary = distribution(interaction);
  console.log(`Interaction · picker open (${interaction.length}/${interactionCount} complete)`);
  console.log(`  click to open  p50 ${interactionSummary.p50 === null ? '—' : Math.round(interactionSummary.p50)} ms · p95 ${interactionSummary.p95 === null ? '—' : Math.round(interactionSummary.p95)} ms`);
  console.log('');
  console.log('Evidence: ' + output);

  if (coldSummary.completed !== coldCount || warmSummary.completed !== warmCount || interaction.length !== interactionCount) {
    const failed = cold.filter(sample => sample.error).map(sample => sample.error);
    if (failed.length) console.error('Failed cold samples: ' + failed.join(' | '));
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
