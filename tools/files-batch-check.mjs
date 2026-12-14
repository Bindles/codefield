// FS11: select a range, move a mixed set, and undo the move.
//
// The check seeds a real library with two root files, a target folder that
// already holds `a.txt`, and a folder with one child. It selects with the
// keyboard, moves, reads the collision, and undoes. Then it selects a folder
// and its child and proves the child travels with the folder.
//
// Run: node tools/files-batch-check.mjs [http://127.0.0.1:8765]
// Evidence: .cache/qa/files-batch.json

import {mkdir, writeFile} from 'node:fs/promises';
import {openBrowser, sleep} from './lib/browser-session.mjs';
import {
  LIBRARY_KEY,
  createFile,
  createFolder,
  emptyLibrary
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

const library = emptyLibrary();
const a = createFile(library, {name: 'a.txt', parentId: 'root', language: 'text', code: 'A'});
const b = createFile(library, {name: 'b.txt', parentId: 'root', language: 'text', code: 'B'});
const target = createFolder(library, {name: 'Target'});
createFile(library, {name: 'a.txt', parentId: target.id, language: 'text', code: 'old A'});
const group = createFolder(library, {name: 'Group'});
const child = createFile(library, {name: 'inside.txt', parentId: group.id, language: 'text', code: 'inside'});

let session = null;
try {
  session = await openBrowser({url: BASE + '/app/projects.html', width: 1280, height: 900});
  await session.evaluate('localStorage.setItem(' + JSON.stringify(LIBRARY_KEY) + ', ' + JSON.stringify(JSON.stringify(library)) + '); true');
  await session.goto(BASE + '/app/projects.html');
  await session.waitFor(`!!document.querySelector('.file-node[data-id="${a.id}"]')`, {attempts: 200});

  const selected = () => session.evaluate('document.querySelectorAll(".file-node.is-selected").length');
  const stored = async () => JSON.parse(await session.evaluate('localStorage.getItem(' + JSON.stringify(LIBRARY_KEY) + ')') || '{}');
  const find = (data, name, parentId) => (data.entries || []).find(entry => entry.name === name && entry.parentId === parentId);

  // Open two files, then close the active tab. The tree must follow the file
  // that becomes active, not the closed one.
  await session.evaluate(`document.querySelector('.file-node[data-id="${a.id}"] .file-node-main').click(); true`);
  await session.evaluate(`document.querySelector('.file-node[data-id="${b.id}"] .file-node-main').click(); true`);
  await sleep(200);
  await session.evaluate(`(()=>{
    const tab=[...document.querySelectorAll('.file-tab')].find(item=>item.textContent.includes('b.txt'));
    tab.querySelector('.file-tab-close').click();
    return true;
  })()`);
  await sleep(300);
  const afterClose = await session.evaluate(`({
    active: document.querySelector('.file-tab.is-active .file-tab-open')?.textContent || '',
    selected: document.querySelector('.file-node.is-selected .file-node-name')?.textContent || ''
  })`);
  check(afterClose.active === 'a.txt' && afterClose.selected === 'a.txt', 'closing a tab moves the selection to the active file', JSON.stringify(afterClose));
  collect(session);

  await session.evaluate(`document.querySelector('.file-node[data-id="${a.id}"] .file-node-main').click(); true`);
  check(await selected() === 1, 'a plain click selects one file');
  await session.evaluate(`document.querySelector('.file-node[data-id="${a.id}"] .file-node-main').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',shiftKey:true,bubbles:true})); true`);
  await sleep(250);
  check(await selected() === 2, 'Shift+ArrowDown extends the range to the next row', String(await selected()));
  const toolbar = await session.evaluate('({move: document.querySelector("#file-move").textContent, disabled: document.querySelector("#file-move").disabled})');
  check(toolbar.move === 'Move (2)' && toolbar.disabled === false, 'the Move action counts the selected items', toolbar.move);
  collect(session);

  await session.evaluate('document.querySelector("#file-move").click(); true');
  await session.waitFor('document.querySelector("#file-dialog")?.open === true', {attempts: 100});
  await session.evaluate(`(()=>{
    const dialog=document.querySelector('#file-dialog');
    dialog.querySelector('select[name="parentId"]').value=${JSON.stringify(target.id)};
    dialog.querySelector('form').requestSubmit();
    return true;
  })()`);
  await session.waitFor('document.querySelector("#file-status").textContent.includes("Moved 2 items")', {attempts: 100});
  collect(session);
  const status = await session.evaluate('document.querySelector("#file-status").textContent');
  check(status.includes('1 renamed to avoid a collision'), 'the collision is reported', status);
  await sleep(400);
  let data = await stored();
  const movedA = (data.entries || []).find(entry => entry.parentId === target.id && entry.name.startsWith('a'));
  const movedB = find(data, 'b.txt', target.id);
  check(Boolean(movedA) && Boolean(movedB), 'both files moved into Target');
  check(Boolean(movedA) && movedA.name !== 'a.txt', 'the name collision got a new name', movedA?.name || '');
  const undoVisible = await session.evaluate('!document.querySelector("#file-undo-move").hidden');
  check(undoVisible, 'Undo move is offered after the batch move');

  await session.evaluate('document.querySelector("#file-undo-move").click(); true');
  await session.waitFor('document.querySelector("#file-status").textContent.includes("Restored 2 items")', {attempts: 100});
  data = await stored();
  check(Boolean(find(data, 'a.txt', 'root')) && Boolean(find(data, 'b.txt', 'root')), 'Undo restores both parents and names');
  check(Boolean(find(data, 'a.txt', target.id)), 'the file that was already in Target is untouched');
  check(await session.evaluate('document.querySelector("#file-undo-move").hidden'), 'Undo move is cleared after use');
  collect(session);

  // A mixed set: the folder and its child. The folder carries the child.
  await session.evaluate(`document.querySelector('.file-node[data-id="${group.id}"] .file-node-main').click(); true`);
  await sleep(250);
  if (!(await session.evaluate(`!!document.querySelector('.file-node[data-id="${child.id}"]')`))) {
    await session.evaluate(`document.querySelector('.file-node[data-id="${group.id}"] .file-node-toggle').click(); true`);
    await sleep(250);
  }
  check(await session.evaluate(`!!document.querySelector('.file-node[data-id="${child.id}"]')`), 'the folder child is visible');
  await session.evaluate(`document.querySelector('.file-node[data-id="${child.id}"] .file-node-main').dispatchEvent(new MouseEvent('click',{bubbles:true,ctrlKey:true})); true`);
  await sleep(200);
  check(await selected() === 2, 'Ctrl+click adds a folder child to the selection', String(await selected()));
  await session.evaluate('document.querySelector("#file-move").click(); true');
  await session.waitFor('document.querySelector("#file-dialog")?.open === true', {attempts: 100});
  await session.evaluate(`(()=>{
    const dialog=document.querySelector('#file-dialog');
    dialog.querySelector('select[name="parentId"]').value=${JSON.stringify(target.id)};
    dialog.querySelector('form').requestSubmit();
    return true;
  })()`);
  await session.waitFor('document.querySelector("#file-status").textContent.includes("Moved 1 item")', {attempts: 100});
  data = await stored();
  const movedGroup = find(data, 'Group', target.id);
  const inside = data.entries.find(entry => entry.name === 'inside.txt');
  check(Boolean(movedGroup), 'the folder moved');
  check(inside?.parentId === group.id, 'the child was carried, not moved twice', inside?.parentId || '');
  check((await session.evaluate('document.querySelector("#file-status").textContent')).includes('1 skipped'), 'the child is reported as skipped');
  collect(session);

  const errors = [...new Set(pageErrors)];
  check(errors.length === 0, 'no console error', errors[0] || '');

  await mkdir('.cache/qa', {recursive: true});
  await writeFile('.cache/qa/files-batch.json', JSON.stringify({results, status}, null, 2) + '\n');
  console.log('Checks: ' + results.length + '/' + results.length + ' passed');
  console.log('Evidence: .cache/qa/files-batch.json');
} catch (error) {
  await mkdir('.cache/qa', {recursive: true});
  await writeFile('.cache/qa/files-batch.json', JSON.stringify({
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
