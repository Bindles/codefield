// FS12: compare a version with the current code, then restore and undo.
//
// The check seeds a real library with one Unicode-named file and two versions,
// opens the Files page, compares the older version, restores it, and undoes the
// restore.
//
// Run: node tools/version-compare-check.mjs [http://127.0.0.1:8765]
// Evidence: .cache/qa/version-compare.json

import {mkdir, writeFile} from 'node:fs/promises';
import {openBrowser, sleep} from './lib/browser-session.mjs';
import {
  LIBRARY_KEY,
  createFile,
  emptyLibrary,
  renameEntry,
  saveVersion,
  writeFile as writeFileEntry
} from '../app/workspace-library.js';

const BASE = (process.argv[2] || process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const results = [];
const pageErrors = [];

function check(ok, label, detail = '') {
  results.push({ok, label, detail});
  console.log((ok ? '  ✓ ' : '  ✗ ') + label + (detail ? ' · ' + detail : ''));
  if (!ok) throw new Error(label);
}

function collect(session) {
  pageErrors.push(...session.consoleErrors());
}

const OLD_CODE = 'def total(nums):\n  return sum(nums)\n\nprint("café 🧪")\n';
const NEW_CODE = OLD_CODE.replace('return sum(nums)', 'return sum(nums) + 1');

const library = emptyLibrary();
const file = createFile(library, {name: 'résumé.py', parentId: 'root', language: 'python', code: OLD_CODE});
saveVersion(library, file.id, 'First save');
renameEntry(library, file.id, 'résumé-🧪.py');
writeFileEntry(library, file.id, NEW_CODE, {version: true, label: 'Before current'});

let session = null;
try {
  session = await openBrowser({url: BASE + '/app/projects.html', width: 1280, height: 900});
  await session.evaluate('localStorage.setItem(' + JSON.stringify(LIBRARY_KEY) + ', ' + JSON.stringify(JSON.stringify(library)) + '); true');
  await session.goto(BASE + '/app/projects.html');
  await session.waitFor(`!!document.querySelector('.file-node[data-id="${file.id}"]')`, {attempts: 200});
  await session.evaluate(`document.querySelector('.file-node[data-id="${file.id}"] .file-node-main').click(); true`);
  await session.waitFor('!!document.querySelector("#file-history")', {attempts: 100});
  await session.evaluate('document.querySelector("#file-history").open = true; true');
  await session.waitFor('document.querySelectorAll(".file-version").length >= 2', {attempts: 100});
  collect(session);

  const tree = await session.evaluate(`({
    name: document.querySelector('.file-node[data-id="${file.id}"] .file-node-name')?.textContent || '',
    versions: [...document.querySelectorAll('.file-version')].map(row => row.textContent)
  })`);
  check(tree.name === 'résumé-🧪.py', 'the Unicode file name is intact', tree.name);
  check(tree.versions.some(text => text.includes('First save')), 'the saved version is listed');

  await session.evaluate(`(()=>{
    const row=[...document.querySelectorAll('.file-version')].find(item=>item.textContent.includes('First save'));
    [...row.querySelectorAll('button')].find(button=>button.textContent==='Compare').click();
    return true;
  })()`);
  await session.waitFor('!!document.querySelector("dialog.version-compare[open]")', {attempts: 100});
  await sleep(250);
  const compared = await session.evaluate(`(()=>{
    const dialog=document.querySelector('dialog.version-compare');
    const lines=type=>[...dialog.querySelectorAll('.diff-'+type+' .version-diff-code')].map(node=>node.textContent);
    const rect=dialog.getBoundingClientRect();
    return {
      text: dialog.textContent,
      summary: dialog.querySelector('.version-compare-summary')?.textContent || '',
      added: lines('add'),
      removed: lines('remove'),
      same: lines('same'),
      width: rect.width,
      right: rect.right,
      innerWidth
    };
  })()`);
  check(compared.text.includes('Renamed from “résumé.py”'), 'the rename is named with the old Unicode name');
  check(/1 added · 1 removed/.test(compared.summary), 'the summary counts the change', compared.summary);
  check(compared.added.some(line => line.includes('return sum(nums) + 1')), 'the added line is shown');
  check(compared.removed.some(line => line === '  return sum(nums)'), 'the removed line is shown');
  check(compared.same.some(line => line.includes('café 🧪')), 'an unchanged Unicode line is shown intact');
  collect(session);

  await session.page('Emulation.setDeviceMetricsOverride', {width: 390, height: 844, deviceScaleFactor: 1, mobile: false});
  await sleep(350);
  const phone = await session.evaluate(`(()=>{
    const dialog=document.querySelector('dialog.version-compare');
    const rect=dialog.getBoundingClientRect();
    return {open: dialog.open, left: rect.left, right: rect.right, innerWidth};
  })()`);
  check(phone.open && phone.left >= -1 && phone.right <= phone.innerWidth + 1, '@390: the compare dialog fits', JSON.stringify(phone));
  await session.page('Emulation.setDeviceMetricsOverride', {width: 1280, height: 900, deviceScaleFactor: 1, mobile: false});

  await session.evaluate('document.querySelector("dialog.version-compare").close(); true');
  await session.evaluate('window.confirm = () => true; true');
  await session.evaluate(`(()=>{
    const row=[...document.querySelectorAll('.file-version')].find(item=>item.textContent.includes('First save'));
    [...row.querySelectorAll('button')].find(button=>button.textContent==='Restore').click();
    return true;
  })()`);
  await session.waitFor(`document.querySelector('#file-editor textarea.code-input')?.value === ${JSON.stringify(OLD_CODE)}`, {attempts: 120});
  check(true, 'the old version is restored into the editor');
  const undo = await session.evaluate(`(()=>{
    const row=[...document.querySelectorAll('.file-version')].find(item=>item.textContent.includes('A version was restored'));
    return {present: Boolean(row), label: row?.querySelector('button')?.textContent || ''};
  })()`);
  check(undo.present && undo.label === 'Undo restore', 'an Undo restore action is shown', undo.label);
  collect(session);

  await session.evaluate(`(()=>{
    const row=[...document.querySelectorAll('.file-version')].find(item=>item.textContent.includes('A version was restored'));
    row.querySelector('button').click();
    return true;
  })()`);
  await session.waitFor(`document.querySelector('#file-editor textarea.code-input')?.value === ${JSON.stringify(NEW_CODE)}`, {attempts: 120});
  check(true, 'Undo restore puts the newer code back');
  collect(session);

  // Restore, then restore the same version again while its code is current.
  // The second restore changes nothing and must not offer a false undo.
  const restoreFirst = `(()=>{
    const row=[...document.querySelectorAll('.file-version')].find(item=>item.textContent.includes('First save'));
    [...row.querySelectorAll('button')].find(button=>button.textContent==='Restore').click();
    return true;
  })()`;
  await session.evaluate(restoreFirst);
  await session.waitFor(`document.querySelector('#file-editor textarea.code-input')?.value === ${JSON.stringify(OLD_CODE)}`, {attempts: 120});
  await session.evaluate(restoreFirst);
  await sleep(350);
  const repeat = await session.evaluate(`({
    status: document.querySelector('#file-status')?.textContent || '',
    undo: [...document.querySelectorAll('.file-version')].some(row => row.textContent.includes('A version was restored'))
  })`);
  check(/already current/.test(repeat.status), 'a repeated restore says the code is current', repeat.status);
  check(!repeat.undo, 'a repeated restore offers no false undo');
  collect(session);

  const errors = [...new Set(pageErrors)];
  check(errors.length === 0, 'no console error', errors[0] || '');

  await mkdir('.cache/qa', {recursive: true});
  await writeFile('.cache/qa/version-compare.json', JSON.stringify({results, versions: tree.versions.length}, null, 2) + '\n');
  console.log('Checks: ' + results.length + '/' + results.length + ' passed');
  console.log('Evidence: .cache/qa/version-compare.json');
} catch (error) {
  await mkdir('.cache/qa', {recursive: true});
  await writeFile('.cache/qa/version-compare.json', JSON.stringify({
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
