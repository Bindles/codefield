// Exercise damaged Files exports through the real import button.
//
// Each case seeds a known library on the same origin, opens Files, uploads a
// JSON file through #file-import-input and reads the stored library again. The
// check passes when every existing entry survives unchanged. New entries are
// allowed; a changed or missing existing entry is a failure.
//
// Run: node tools/damaged-exports-check.mjs [http://127.0.0.1:8765]
// Evidence: .cache/qa/damaged-exports.json

import {createHash} from 'node:crypto';
import {mkdir, writeFile, rm} from 'node:fs/promises';
import {resolve} from 'node:path';
import {openBrowser, sleep} from './lib/browser-session.mjs';
import {
  LIBRARY_KEY,
  LIBRARY_VERSION,
  createFile,
  emptyLibrary,
  exportLibrary
} from '../app/workspace-library.js';

const BASE = (process.argv[2] || process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const OUT = '.cache/qa/damaged-exports.json';
const FILE_DIR = '.cache/qa/damaged-exports';
const STATUS = '#file-status';
const INPUT = '#file-import-input';

function hash(text) {
  return createHash('sha256').update(String(text)).digest('hex').slice(0, 16);
}

/** The seed is built by the same module the app uses. */
function buildSeed() {
  const library = emptyLibrary();
  const keep = createFile(library, {name: 'keep.py', language: 'python', code: 'print("keep")'});
  const notes = createFile(library, {name: 'notes.md', language: 'markdown', code: '# Notes'});
  return {raw: exportLibrary(library), ids: [keep.id, notes.id], library};
}

/** Existing data only: version plus the seeded entries, with no timestamps. */
function existingSignature(raw, ids) {
  const parsed = JSON.parse(raw);
  const entries = ids.map(id => parsed.entries.find(entry => entry.id === id)).filter(Boolean);
  return hash(JSON.stringify({version: parsed.version, entries}));
}

function summarise(raw, ids) {
  const parsed = JSON.parse(raw);
  const entries = parsed?.entries || [];
  return {
    version: parsed?.version,
    total: entries.length,
    kept: ids.filter(id => entries.some(entry => entry.id === id)).length,
    added: entries.filter(entry => !ids.includes(entry.id)).map(entry => entry.name),
    existing: existingSignature(raw, ids)
  };
}

const seed = buildSeed();
const future = JSON.stringify({
  version: LIBRARY_VERSION + 1,
  entries: [{id: 'future-file', type: 'file', parentId: 'root', name: 'future.txt', code: 'future'}]
});
const cyclic = JSON.stringify({
  version: LIBRARY_VERSION,
  entries: [
    {id: 'loop-file', type: 'file', parentId: 'loop-folder', name: 'loop.txt', code: 'loop'},
    {id: 'loop-folder', type: 'folder', parentId: 'loop-file', name: 'Loop'}
  ]
});
const collisionLibrary = emptyLibrary();
createFile(collisionLibrary, {name: 'keep.py', language: 'python', code: 'print("changed")'});
const collision = exportLibrary(collisionLibrary);
const controlLibrary = emptyLibrary();
createFile(controlLibrary, {name: 'roundtrip.py', language: 'python', code: 'print("round trip")'});
const control = exportLibrary(controlLibrary);
const oldKeepCode = seed.library.entries.find(entry => entry.name === 'keep.py')?.code || '';

const cases = [
  {name: 'control round trip', kind: 'control', body: control},
  {name: 'truncated JSON', kind: 'damaged', body: '{"version":2,"entries":['},
  {name: 'future schema version', kind: 'damaged', body: future},
  {name: 'wrong entry type', kind: 'damaged', body: JSON.stringify({version: LIBRARY_VERSION, entries: 'not-an-array'})},
  {name: 'cyclic parent loop', kind: 'damaged', body: cyclic},
  {name: 'name collision', kind: 'collision', body: collision}
];

const results = [];
const session = await openBrowser({url: BASE + '/app/projects.html', width: 1280, height: 900, settleMs: 1200});

async function seedPage() {
  await session.goto(BASE + '/healthz');
  await session.evaluate('localStorage.setItem(' + JSON.stringify(LIBRARY_KEY) + ',' + JSON.stringify(seed.raw) + ')');
  await session.goto(BASE + '/app/projects.html');
  await session.waitFor('!!document.querySelector(' + JSON.stringify(INPUT) + ')', {attempts: 120});
  // Let the boot autosave settle first; its status text can overwrite the import message.
  await sleep(1400);
  await session.evaluate('window.prompt=()=>"merge";window.confirm=()=>true;true');
}

async function upload(path) {
  await session.page('DOM.enable');
  const {root} = await session.page('DOM.getDocument', {depth: 1});
  const {nodeId} = await session.page('DOM.querySelector', {nodeId: root.nodeId, selector: INPUT});
  if (!nodeId) throw new Error('The import input is missing.');
  await session.page('DOM.setFileInputFiles', {files: [path], nodeId});
}

try {
  await mkdir(FILE_DIR, {recursive: true});
  for (const item of cases) {
    const safeName = item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.json';
    const path = resolve(FILE_DIR, safeName);
    await writeFile(path, item.body + '\n');

    await seedPage();
    const beforeRaw = await session.evaluate('localStorage.getItem(' + JSON.stringify(LIBRARY_KEY) + ')');
    const before = summarise(beforeRaw, seed.ids);
    const statusBefore = await session.evaluate('document.querySelector(' + JSON.stringify(STATUS) + ')?.textContent || ""');

    const pageUrl = await session.evaluate('location.href');
    const statusHtml = await session.evaluate('document.querySelector(' + JSON.stringify(STATUS) + ')?.outerHTML || "missing"');
    await session.evaluate(`(()=>{window.__statusLog=[];const node=document.querySelector(${JSON.stringify(STATUS)});if(!node)return false;const push=()=>{const text=node.textContent;if(window.__statusLog[window.__statusLog.length-1]!==text)window.__statusLog.push(text)};push();new MutationObserver(push).observe(node,{subtree:true,childList:true,characterData:true});return true})()`);
    await upload(path);
    let status = statusBefore;
    const samples = [];
    let statusLog = [];
    for (let attempt = 0; attempt < 60; attempt++) {
      status = await session.evaluate('document.querySelector(' + JSON.stringify(STATUS) + ')?.textContent || ""');
      if (!samples.includes(status)) samples.push(status);
      statusLog = await session.evaluate('window.__statusLog || []');
      if (statusLog.some(value => /Imported \d+ item|not valid JSON|uses files format|damaged files export/i.test(value))) break;
      if (status && status !== statusBefore) break;
      await sleep(100);
    }
    const observed = statusLog.find(value => /not valid JSON|Imported \d+ item|uses files format|damaged files export/i.test(value)) || samples.find(value => value && value !== statusBefore) || status;
    await sleep(300);
    const afterRaw = await session.evaluate('localStorage.getItem(' + JSON.stringify(LIBRARY_KEY) + ')');
    const after = summarise(afterRaw, seed.ids);

    const existingIntact = after.existing === before.existing && after.kept === seed.ids.length;
    const parsedAfter = JSON.parse(afterRaw);
    const keptEntry = parsedAfter.entries.find(entry => entry.name === 'keep.py');
    const oldCodeKept = Boolean(keptEntry && (keptEntry.code === oldKeepCode || (keptEntry.versions || []).some(version => version.code === oldKeepCode)));
    const controlAdded = item.kind === 'control' ? after.added.includes('roundtrip.py') : null;
    const pass = item.kind === 'collision' ? oldCodeKept : item.kind === 'control' ? existingIntact && controlAdded : existingIntact;
    results.push({
      name: item.name,
      kind: item.kind,
      file: safeName,
      status: observed.slice(0, 160),
      statusSamples: samples.slice(0, 6),
      statusLog: statusLog.slice(0, 8),
      pageUrl,
      statusHtml: statusHtml.slice(0, 160),
      accepted: /Imported \d+ item/.test(observed),
      rejected: /not valid JSON|uses files format|damaged files export/i.test(observed),
      existingIntact,
      oldCodeKept: item.kind === 'collision' ? oldCodeKept : null,
      controlAdded: item.kind === 'control' ? controlAdded : null,
      pass,
      before,
      after,
      rawChanged: beforeRaw !== afterRaw
    });
    console.log(
      (pass ? '  ✓ ' : '  ✗ ') + item.name +
      ' | ' + (results.at(-1).accepted ? 'imported' : results.at(-1).rejected ? 'rejected' : 'no status text') +
      ' | existing data ' + (existingIntact ? 'identical' : 'CHANGED') +
      (item.kind === 'collision' ? ' | old code kept: ' + oldCodeKept : '') +
      (after.added.length ? ' | added: ' + after.added.join(', ') : '')
    );
  }
} finally {
  await session.close();
  await rm(FILE_DIR, {recursive: true, force: true}).catch(() => {});
}

const failed = results.filter(item => !item.pass);
const report = {
  checkedAt: new Date().toISOString(),
  base: BASE,
  browser: session.browser,
  libraryKey: LIBRARY_KEY,
  seedEntries: seed.ids.length,
  cases: results,
  failed: failed.map(item => item.name)
};

await mkdir('.cache/qa', {recursive: true});
await writeFile(OUT, JSON.stringify(report, null, 2) + '\n');

console.log('\nCases: ' + results.length + ' | pass: ' + (results.length - failed.length) + '/' + results.length);
console.log('Damaged files that changed existing data: ' + results.filter(item => item.kind === 'damaged' && !item.existingIntact).length);
console.log('Failed cases: ' + failed.length);
console.log('Console errors: ' + session.consoleErrors().length);
console.log('Evidence: ' + OUT);
if (failed.length) process.exitCode = 1;
