// FS07: compare both drafts after a divergent edit, keep either or save both,
// and reopen after refresh to confirm the choice stuck.
//
// Run: node tools/conflict-resolve-check.mjs [http://127.0.0.1:8765]
// Evidence: .cache/qa/conflict-resolve.json

import {mkdir, writeFile} from 'node:fs/promises';
import {openBrowser, sleep} from './lib/browser-session.mjs';
import {
  CONFLICT_LABEL,
  LIBRARY_KEY,
  createFile,
  emptyLibrary,
  findEntry,
  loadLibrary,
  saveLibrary,
  saveLibraryWithMerge
} from '../app/workspace-library.js';

const BASE = (process.argv[2] || process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const results = [];
const pageErrors = [];

function check(ok, label, detail = '') {
  results.push({ok, label, detail});
  console.log((ok ? '  ✓ ' : '  ✗ ') + label + (detail ? ' · ' + detail : ''));
  if (!ok) throw new Error(label);
}

class MemoryStorage {
  constructor() { this.map = new Map(); }
  getItem(key) { return this.map.has(key) ? this.map.get(key) : null; }
  setItem(key, value) { this.map.set(key, String(value)); }
}

function seedConflict() {
  const storage = new MemoryStorage();
  const base = emptyLibrary();
  const file = createFile(base, {name: 'race.py', language: 'python', code: 'print("base")\n'});
  saveLibrary(base, storage);
  const first = loadLibrary(storage);
  const second = loadLibrary(storage);
  findEntry(first, file.id).code = 'print("from first")\n';
  findEntry(second, file.id).code = 'print("from second")\n';
  saveLibrary(first, storage);
  saveLibraryWithMerge(second, storage);
  return {fileId: file.id, source: storage.getItem(LIBRARY_KEY)};
}

function withExtraConflict(source, code) {
  const library = JSON.parse(source);
  const file = library.entries.find(entry => entry.type === 'file');
  file.versions = file.versions.filter(version => !version.conflict && version.label !== CONFLICT_LABEL);
  file.versions.unshift({id: 'draft-' + Math.random().toString(36).slice(2, 8), code, label: CONFLICT_LABEL, conflict: true, createdAt: new Date().toISOString()});
  return JSON.stringify(library);
}

let session = null;
try {
  const {fileId, source} = seedConflict();
  session = await openBrowser({url: BASE + '/app/projects.html', width: 1280, height: 900});
  await session.evaluate('localStorage.setItem(' + JSON.stringify(LIBRARY_KEY) + ', ' + JSON.stringify(source) + '); true');
  await session.goto(BASE + '/app/projects.html');
  await session.waitFor(`!!document.querySelector('.file-node[data-id="${fileId}"]')`, {attempts: 200});
  await session.evaluate(`document.querySelector('.file-node[data-id="${fileId}"] .file-node-main').click(); true`);
  await session.waitFor('!!document.querySelector("#file-history")', {attempts: 100});
  await session.evaluate('document.querySelector("#file-history").open = true; true');
  await session.waitFor('!!document.querySelector(".file-conflict")', {attempts: 100});
  await sleep(250);

  const initial = await session.evaluate(`(()=>{
    const box = document.querySelector('.file-conflict');
    return {
      text: box?.textContent || '',
      buttons: [...(box?.querySelectorAll('button') || [])].map(button => button.textContent),
      editor: document.querySelector('#file-editor textarea.code-input')?.value || '',
      count: document.querySelector('#version-count')?.textContent || ''
    };
  })()`);
  check(initial.text.includes('Another window changed this file'), 'the conflict panel appears for the changed file', initial.text.slice(0, 80));
  for (const label of ['Compare', 'Keep current', 'Keep this draft', 'Save both']) {
    check(initial.buttons.includes(label), 'the resolver offers “' + label + '”');
  }
  check(initial.editor === 'print("from first")\n', 'the stored draft is current first', JSON.stringify(initial.editor));
  check(initial.count === '1 version', 'the history count includes the other draft', initial.count);

  await session.evaluate(`(()=>{
    [...document.querySelectorAll('.file-conflict button')].find(button => button.textContent === 'Compare').click();
    return true;
  })()`);
  await session.waitFor('!!document.querySelector("dialog.version-compare[open]")', {attempts: 100});
  await sleep(200);
  const compared = await session.evaluate(`(()=>{
    const dialog = document.querySelector('dialog.version-compare');
    return {
      text: dialog.textContent,
      summary: dialog.querySelector('.version-compare-summary')?.textContent || '',
      added: [...dialog.querySelectorAll('.diff-add .version-diff-code')].map(node => node.textContent),
      removed: [...dialog.querySelectorAll('.diff-remove .version-diff-code')].map(node => node.textContent),
      width: dialog.getBoundingClientRect().width,
      outer: document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1
    };
  })()`);
  check(compared.summary.includes('current is on the right'), 'Compare shows both drafts', compared.summary);
  check(compared.added.some(line => line.includes('from first')), 'Compare shows the current draft line');
  check(compared.removed.some(line => line.includes('from second')), 'Compare shows the other draft line');
  check(compared.outer, 'Compare adds no page scroll');

  await session.page('Emulation.setDeviceMetricsOverride', {width: 390, height: 844, deviceScaleFactor: 1, mobile: false});
  await sleep(300);
  const phone = await session.evaluate(`(()=>{
    const dialog = document.querySelector('dialog.version-compare');
    const rect = dialog.getBoundingClientRect();
    return {open: dialog.open, left: rect.left, right: rect.right, innerWidth, text: dialog.textContent};
  })()`);
  check(phone.open && phone.left >= -1 && phone.right <= phone.innerWidth + 1, '@390: the compare dialog fits', JSON.stringify({left: phone.left, right: phone.right, innerWidth: phone.innerWidth}));
  await session.evaluate('document.querySelector("dialog.version-compare").close(); true');
  await sleep(150);
  const phonePanel = await session.evaluate(`(()=>{
    const box = document.querySelector('.file-conflict');
    const rect = box.getBoundingClientRect();
    return {left: rect.left, right: rect.right, innerWidth, outer: document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1};
  })()`);
  check(phonePanel.outer && phonePanel.left >= -1 && phonePanel.right <= phonePanel.innerWidth + 1, '@390: the conflict panel fits without overflow', JSON.stringify(phonePanel));
  await session.page('Emulation.setDeviceMetricsOverride', {width: 1280, height: 900, deviceScaleFactor: 1, mobile: false});
  await sleep(250);

  // Keep this draft: the other text becomes current, the old current stays in history.
  await session.evaluate(`(()=>{
    [...document.querySelectorAll('.file-conflict button')].find(button => button.textContent === 'Keep this draft').click();
    return true;
  })()`);
  await session.waitFor(`document.querySelector('#file-editor textarea.code-input')?.value === 'print("from second")\\n'`, {attempts: 120});
  await sleep(250);
  const keptDraft = await session.evaluate(`(()=>{
    const stored = JSON.parse(localStorage.getItem(${JSON.stringify(LIBRARY_KEY)}));
    const file = stored.entries.find(entry => entry.type === 'file');
    return {
      conflictShown: Boolean(document.querySelector('.file-conflict')),
      code: file.code,
      conflictVersions: file.versions.filter(version => version.conflict === true || version.label === ${JSON.stringify(CONFLICT_LABEL)}).length,
      labels: file.versions.map(version => version.label),
      rows: [...document.querySelectorAll('.file-version')].map(row => row.textContent),
      status: document.querySelector('#file-status')?.textContent || ''
    };
  })()`);
  check(keptDraft.code === 'print("from second")\n', 'Keep this draft stores the draft as current', JSON.stringify(keptDraft.code));
  check(!keptDraft.conflictShown && keptDraft.conflictVersions === 0, 'the conflict panel is cleared after resolving');
  check(keptDraft.rows.some(text => text.includes('Before resolving conflict')), 'the previous current text is kept in history', keptDraft.labels.join(', '));
  check(/Kept the other draft/.test(keptDraft.status), 'the status line says which choice was kept', keptDraft.status);

  await session.goto(BASE + '/app/projects.html');
  await session.waitFor(`!!document.querySelector('.file-node[data-id="${fileId}"]')`, {attempts: 200});
  await session.evaluate(`document.querySelector('.file-node[data-id="${fileId}"] .file-node-main').click(); true`);
  await session.waitFor(`document.querySelector('#file-editor textarea.code-input')?.value === 'print("from second")\\n'`, {attempts: 120});
  await session.evaluate('document.querySelector("#file-history").open = true; true');
  await sleep(200);
  const reopened = await session.evaluate(`({
    conflict: Boolean(document.querySelector('.file-conflict')),
    rows: [...document.querySelectorAll('.file-version')].map(row => row.textContent)
  })`);
  check(!reopened.conflict, 'after refresh the resolved conflict does not return');
  check(reopened.rows.some(text => text.includes('Before resolving conflict')), 'after refresh the kept history row is still there');

  // Keep current: the stored draft stays and the other draft is removed.
  const conflictOne = withExtraConflict(source, 'print("third take")\n');
  await session.evaluate('localStorage.setItem(' + JSON.stringify(LIBRARY_KEY) + ', ' + JSON.stringify(conflictOne) + '); true');
  await session.goto(BASE + '/app/projects.html');
  await session.waitFor(`!!document.querySelector('.file-node[data-id="${fileId}"]')`, {attempts: 200});
  await session.evaluate(`document.querySelector('.file-node[data-id="${fileId}"] .file-node-main').click(); true`);
  await session.waitFor('!!document.querySelector(".file-conflict")', {attempts: 100});
  await session.evaluate('document.querySelector("#file-history").open = true; true');
  await session.evaluate(`(()=>{
    [...document.querySelectorAll('.file-conflict button')].find(button => button.textContent === 'Keep current').click();
    return true;
  })()`);
  await sleep(300);
  const keptCurrent = await session.evaluate(`(()=>{
    const stored = JSON.parse(localStorage.getItem(${JSON.stringify(LIBRARY_KEY)}));
    const file = stored.entries.find(entry => entry.type === 'file');
    return {
      editor: document.querySelector('#file-editor textarea.code-input')?.value || '',
      conflictShown: Boolean(document.querySelector('.file-conflict')),
      code: file.code,
      versions: file.versions.length
    };
  })()`);
  check(keptCurrent.editor === 'print("from first")\n' && keptCurrent.code === 'print("from first")\n', 'Keep current keeps the current text');
  check(!keptCurrent.conflictShown && keptCurrent.versions === 0, 'Keep current removes the other draft');
  await session.goto(BASE + '/app/projects.html');
  await session.waitFor(`!!document.querySelector('.file-node[data-id="${fileId}"]')`, {attempts: 200});
  await session.evaluate(`document.querySelector('.file-node[data-id="${fileId}"] .file-node-main').click(); true`);
  await session.waitFor(`document.querySelector('#file-editor textarea.code-input')?.value === 'print("from first")\\n'`, {attempts: 120});
  check(!(await session.evaluate('Boolean(document.querySelector(".file-conflict"))')), 'Keep current stays resolved after refresh');

  // Save both: the current text stays and the other draft remains as a normal version.
  const conflictTwo = withExtraConflict(source, 'print("fourth take")\n');
  await session.evaluate('localStorage.setItem(' + JSON.stringify(LIBRARY_KEY) + ', ' + JSON.stringify(conflictTwo) + '); true');
  await session.goto(BASE + '/app/projects.html');
  await session.waitFor(`!!document.querySelector('.file-node[data-id="${fileId}"]')`, {attempts: 200});
  await session.evaluate(`document.querySelector('.file-node[data-id="${fileId}"] .file-node-main').click(); true`);
  await session.waitFor('!!document.querySelector(".file-conflict")', {attempts: 100});
  await session.evaluate('document.querySelector("#file-history").open = true; true');
  await session.evaluate(`(()=>{
    [...document.querySelectorAll('.file-conflict button')].find(button => button.textContent === 'Save both').click();
    return true;
  })()`);
  await sleep(300);
  const both = await session.evaluate(`(()=>{
    const stored = JSON.parse(localStorage.getItem(${JSON.stringify(LIBRARY_KEY)}));
    const file = stored.entries.find(entry => entry.type === 'file');
    return {
      editor: document.querySelector('#file-editor textarea.code-input')?.value || '',
      conflictShown: Boolean(document.querySelector('.file-conflict')),
      code: file.code,
      versions: file.versions.map(version => ({label: version.label, code: version.code, conflict: version.conflict === true}))
    };
  })()`);
  check(both.editor === 'print("from first")\n' && both.code === 'print("from first")\n', 'Save both keeps the current text as current');
  check(!both.conflictShown, 'Save both clears the conflict panel');
  check(both.versions.length === 1 && both.versions[0].code === 'print("fourth take")\n' && !both.versions[0].conflict, 'Save both keeps the other draft as a normal version', JSON.stringify(both.versions));

  await session.goto(BASE + '/app/projects.html');
  await session.waitFor(`!!document.querySelector('.file-node[data-id="${fileId}"]')`, {attempts: 200});
  await session.evaluate(`document.querySelector('.file-node[data-id="${fileId}"] .file-node-main').click(); true`);
  await session.waitFor(`document.querySelector('#file-editor textarea.code-input')?.value === 'print("from first")\\n'`, {attempts: 120});
  await session.evaluate('document.querySelector("#file-history").open = true; true');
  await sleep(200);
  const bothReopened = await session.evaluate(`({
    conflict: Boolean(document.querySelector('.file-conflict')),
    rows: [...document.querySelectorAll('.file-version')].map(row => row.textContent)
  })`);
  check(!bothReopened.conflict, 'Save both stays resolved after refresh');
  check(bothReopened.rows.some(text => text.includes('Other draft (kept)')), 'Save both keeps the other draft visible after refresh', bothReopened.rows.join(' | '));

  pageErrors.push(...session.consoleErrors());
  const errors = [...new Set(pageErrors)];
  check(errors.length === 0, 'no console error', errors[0] || '');

  await mkdir('.cache/qa', {recursive: true});
  await writeFile('.cache/qa/conflict-resolve.json', JSON.stringify({results}, null, 2) + '\n');
  console.log('Checks: ' + results.length + '/' + results.length + ' passed');
  console.log('Evidence: .cache/qa/conflict-resolve.json');
} catch (error) {
  await mkdir('.cache/qa', {recursive: true});
  await writeFile('.cache/qa/conflict-resolve.json', JSON.stringify({
    results,
    error: error.message,
    console: session?.consoleErrors?.() || []
  }, null, 2) + '\n');
  console.error('Failed: ' + error.message);
  if (session) for (const line of session.consoleErrors()) console.error('  console: ' + line);
  process.exitCode = 1;
} finally {
  await session?.close();
}
