// Race two real tabs on the same Files library.
//
// Both tabs load the library, change the same file and save at a barrier. The
// check passes when every iteration keeps both texts: one as current code and
// one as a version. It runs the atomic path (Web Locks + merge) for 100
// iterations and the plain merge path for a smaller sample, so the difference
// between them is visible.
//
// Run: node tools/concurrent-saves-check.mjs [http://127.0.0.1:8765]
// Evidence: .cache/qa/concurrent-saves.json

import {mkdir, writeFile} from 'node:fs/promises';
import {openBrowser, sleep} from './lib/browser-session.mjs';

const BASE = (process.argv[2] || process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const URL = BASE + '/app/projects.html';
const OUT = '.cache/qa/concurrent-saves.json';
const KEY = 'codefield.workspace.library.v2';
const ATOMIC_RUNS = Number(process.env.RACE_ITERATIONS || 100);
const MERGE_RUNS = Number(process.env.RACE_MERGE_ITERATIONS || 100);

const session = await openBrowser({url: URL, width: 1280, height: 900, settleMs: 600});

async function openSecondTab() {
  const target = await session.send('Target.createTarget', {url: URL});
  const attached = await session.send('Target.attachToTarget', {targetId: target.targetId, flatten: true});
  const sessionId = attached.sessionId;
  const page = (method, params = {}) => session.send(method, params, sessionId);
  await page('Page.enable');
  await page('Runtime.enable');
  const evaluate = async expression => {
    const result = await page('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true});
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result?.value;
  };
  return {page, evaluate};
}

async function waitIn(evaluate, expression, attempts = 200) {
  for (let index = 0; index < attempts; index++) {
    if (await evaluate(expression) === true) return;
    await sleep(50);
  }
  throw new Error('Timed out waiting for ' + expression);
}

await session.waitFor('document.readyState === "complete"', {attempts: 200});
await sleep(800);
const tabB = await openSecondTab();
await waitIn(tabB.evaluate, 'document.readyState === "complete"');
await sleep(500);

const baseJson = await session.evaluate(`(async()=>{
  const m = await import('/app/workspace-library.js');
  const lib = m.emptyLibrary();
  m.createFile(lib, {name: 'race.py', language: 'python', code: 'base'});
  localStorage.setItem(m.LIBRARY_KEY, JSON.stringify(lib));
  return localStorage.getItem(m.LIBRARY_KEY);
})()`);

const prepare = (marker, saveCall) => `(async()=>{
  window.__armed = false;
  window.__result = undefined;
  const m = await import('/app/workspace-library.js');
  const lib = m.loadLibrary();
  const file = lib.entries.find(entry => entry.name === 'race.py');
  file.code = ${JSON.stringify(marker)};
  window.__armed = true;
  const channel = new BroadcastChannel('codefield-race');
  await new Promise(resolve => {
    channel.onmessage = event => { if (event.data === 'go') { channel.close(); resolve(); } };
  });
  window.__result = await ${saveCall};
})()`;

async function runIteration(index, mode) {
  await session.evaluate('localStorage.setItem(' + JSON.stringify(KEY) + ',' + JSON.stringify(baseJson) + ');true');
  const markerA = 'window-a-' + index;
  const markerB = 'window-b-' + index;
  const callA = mode === 'atomic'
    ? 'm.saveLibraryAtomic(lib, localStorage)'
    : '(async()=>{const base=m.libraryRevision(lib);const ok=m.saveLibraryWithMerge(lib,localStorage);if(ok&&base)await m.saveLibraryAtomic(structuredClone(lib),localStorage,{baseSource:base,repair:true});return ok})()';
  const callB = callA;
  await session.evaluate('window.__armed=false;window.__result=undefined;true');
  await tabB.evaluate('window.__armed=false;window.__result=undefined;true');
  await session.page('Runtime.evaluate', {expression: prepare(markerA, callA), awaitPromise: false});
  await tabB.page('Runtime.evaluate', {expression: prepare(markerB, callB), awaitPromise: false});
  await waitIn(session.evaluate, 'window.__armed === true');
  await waitIn(tabB.evaluate, 'window.__armed === true');
  await session.evaluate('new BroadcastChannel("codefield-race").postMessage("go");true');
  await waitIn(session.evaluate, 'window.__result !== undefined');
  await waitIn(tabB.evaluate, 'window.__result !== undefined');
  const savedA = await session.evaluate('window.__result');
  const savedB = await tabB.evaluate('window.__result');
  const raw = await session.evaluate('localStorage.getItem(' + JSON.stringify(KEY) + ')');
  const library = JSON.parse(raw);
  const file = library.entries.find(entry => entry.name === 'race.py');
  const texts = [file?.code, ...(file?.versions || []).map(version => version.code)];
  const keptBoth = texts.includes(markerA) && texts.includes(markerB);
  return {
    index,
    mode,
    savedA,
    savedB,
    current: file?.code || '',
    versions: (file?.versions || []).map(version => version.code),
    keptBoth
  };
}

try {
  const atomic = [];
  for (let index = 0; index < ATOMIC_RUNS; index++) {
    atomic.push(await runIteration(index, 'atomic'));
    if ((index + 1) % 20 === 0) console.log('  atomic ' + (index + 1) + '/' + ATOMIC_RUNS);
  }
  const merge = [];
  for (let index = 0; index < MERGE_RUNS; index++) {
    merge.push(await runIteration(index, 'merge'));
    if ((index + 1) % 20 === 0) console.log('  app ' + (index + 1) + '/' + MERGE_RUNS);
  }

  const atomicKept = atomic.filter(item => item.keptBoth).length;
  const mergeKept = merge.filter(item => item.keptBoth).length;
  const report = {
    checkedAt: new Date().toISOString(),
    base: BASE,
    browser: session.browser,
    libraryKey: KEY,
    atomic: {runs: atomic.length, keptBoth: atomicKept, failures: atomic.filter(item => !item.keptBoth)},
    merge: {runs: merge.length, keptBoth: mergeKept, failures: merge.filter(item => !item.keptBoth)},
    consoleErrors: session.consoleErrors()
  };
  await mkdir('.cache/qa', {recursive: true});
  await writeFile(OUT, JSON.stringify(report, null, 2) + '\n');

  console.log('\nAtomic saves: ' + atomicKept + '/' + atomic.length + ' kept both revisions');
  console.log('App save path (merge + atomic repair): ' + mergeKept + '/' + merge.length + ' kept both revisions');
  console.log('Console errors: ' + report.consoleErrors.length);
  console.log('Evidence: ' + OUT);
  if (atomicKept !== atomic.length) process.exitCode = 1;
} finally {
  await session.close();
}
