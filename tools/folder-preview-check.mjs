// Check the Files folder preview in a real browser.
//
// The OS directory picker cannot be automated, so the check creates real File
// objects in the page, gives them a webkitRelativePath and calls the same
// onchange handler the picker calls. Everything after that is the real preview,
// deselection, import, merge save and storage.
//
// Run: node tools/folder-preview-check.mjs [http://127.0.0.1:8765]
// Evidence: .cache/qa/folder-preview.json

import {mkdir, writeFile} from 'node:fs/promises';
import {openBrowser, sleep} from './lib/browser-session.mjs';

const BASE = (process.argv[2] || process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const OUT = '.cache/qa/folder-preview.json';
const LIBRARY_KEY = 'codefield.workspace.library.v2';

const CREATE_FILES = `(()=>{
  const make=(path,text)=>{
    const file=new File([text],path.split('/').at(-1),{type:'text/plain'});
    Object.defineProperty(file,'webkitRelativePath',{value:path});
    return file;
  };
  window.__folderFiles=[
    make('sample/README.md','# Read me'),
    make('sample/src/a.py','print(1)'),
    make('sample/.env','KEY=1'),
    make('sample/node_modules/x.js','x'),
    make('sample/photo.png','x'),
    make('sample/notes.txt','notes')
  ];
  const input=document.querySelector('#folder-input');
  input.onchange({target:{files:window.__folderFiles,value:''}});
  return window.__folderFiles.length;
})()`;

async function state(session) {
  return session.evaluate(`(()=>{
    const dialog=document.querySelector('#folder-preview');
    const rows=[...document.querySelectorAll('#folder-preview-list .folder-preview-row')].map(row=>({
      path:row.querySelector('.folder-preview-path')?.textContent||'',
      size:row.querySelector('.folder-preview-size')?.textContent||'',
      why:row.querySelector('.folder-preview-why')?.textContent||'',
      hasBox:Boolean(row.querySelector('input[type="checkbox"]')),
      checked:row.querySelector('input[type="checkbox"]')?.checked??null
    }));
    const rect=dialog?.getBoundingClientRect();
    return {
      open:Boolean(dialog?.open),
      root:document.querySelector('#folder-preview-root')?.textContent||'',
      summary:document.querySelector('#folder-preview-summary')?.textContent||'',
      confirm:document.querySelector('#folder-preview-confirm')?.textContent||'',
      disabled:document.querySelector('#folder-preview-confirm')?.disabled??null,
      rows,
      geometry:rect?{left:rect.left,right:rect.right,width:rect.width,height:rect.height,innerWidth,innerHeight,scrollWidth:document.documentElement.scrollWidth}:null,
      status:document.querySelector('#file-status')?.textContent||''
    };
  })()`);
}

function check(problems, ok, message) {
  if (!ok) problems.push(message);
}

async function desktopRun(problems) {
  const session = await openBrowser({url: BASE + '/app/projects.html', width: 1280, height: 900});
  try {
    await session.waitFor('!!document.querySelector("#folder-input")', {attempts: 150});
    await session.evaluate('localStorage.removeItem(' + JSON.stringify(LIBRARY_KEY) + ');true');
    await session.goto(BASE + '/app/projects.html');
    await session.waitFor('!!document.querySelector("#folder-input")', {attempts: 150});
    const before = await session.evaluate(`(()=>{const raw=localStorage.getItem(${JSON.stringify(LIBRARY_KEY)});if(!raw)return [];return JSON.parse(raw).entries.filter(entry=>entry.type==='file').map(entry=>entry.name)})()`);
    await session.evaluate(CREATE_FILES);
    await session.waitFor('document.querySelector("#folder-preview")?.open === true', {attempts: 100});
    const first = await state(session);
    check(problems, first.root.includes('sample'), 'The preview did not name the folder root.');
    check(problems, first.rows.length === 6, 'Expected 6 preview rows, saw ' + first.rows.length + '.');
    const env = first.rows.find(row => row.path === '.env');
    check(problems, Boolean(env) && env.hasBox && env.checked === false, 'The .env file should be selectable and off by default.');
    check(problems, Boolean(env) && /Sensitive/i.test(env.why), 'The .env row should say it is sensitive.');
    const hidden = first.rows.find(row => row.path.includes('node_modules'));
    check(problems, Boolean(hidden) && hidden.hasBox === false && /Excluded folder/.test(hidden.why), 'node_modules should be listed as an excluded folder with no checkbox.');
    const photo = first.rows.find(row => row.path === 'photo.png');
    check(problems, Boolean(photo) && photo.hasBox === false && /Unsupported type/.test(photo.why), 'photo.png should be listed as unsupported.');
    check(problems, /3 of 4 files selected/.test(first.summary), 'Expected 3 of 4 files selected, saw "' + first.summary + '".');
    check(problems, /Import 3 selected/.test(first.confirm) && first.disabled === false, 'The confirm button should offer 3 selected files.');
    check(problems, /No file content is read/i.test(await session.evaluate('document.querySelector(".folder-preview-note")?.textContent||""')), 'The privacy note is missing.');

    await session.evaluate(`(()=>{const box=[...document.querySelectorAll('#folder-preview-list input[type="checkbox"]')].find(item=>item.getAttribute('aria-label')==='Include README.md');if(!box)return false;box.click();return true})()`);
    await sleep(120);
    const second = await state(session);
    check(problems, /2 of 4 files selected/.test(second.summary), 'Deselecting README.md did not update the summary: ' + second.summary);
    check(problems, /Import 2 selected/.test(second.confirm), 'The confirm button did not update after deselection.');
    check(problems, second.geometry && second.geometry.scrollWidth <= second.geometry.innerWidth + 1, 'The page scrolled sideways at 1280 px.');

    await session.evaluate('document.querySelector("#folder-preview-confirm").click();true');
    await session.waitFor('document.querySelector("#folder-preview")?.open === false', {attempts: 100});
    await session.waitFor('/Imported/.test(document.querySelector("#file-status")?.textContent||"")', {attempts: 100});
    const after = await session.evaluate(`(()=>{const raw=localStorage.getItem(${JSON.stringify(LIBRARY_KEY)});if(!raw)return [];return JSON.parse(raw).entries.filter(entry=>entry.type==='file').map(entry=>entry.name)})()`);
    const added = after.filter(name => !before.includes(name));
    check(problems, added.includes('a.py') && added.includes('notes.txt'), 'The selected files were not stored: ' + added.join(', '));
    check(problems, !added.includes('.env'), 'The sensitive file was stored without being ticked.');
    check(problems, !added.includes('x.js') && !added.includes('photo.png'), 'An excluded file was stored.');
    check(problems, !added.includes('README.md'), 'The deselected file was stored.');
    const errors = session.consoleErrors();
    check(problems, errors.length === 0, 'Console errors: ' + errors.join(' | '));
    return {first, second, added, errors};
  } finally {
    await session.close();
  }
}

async function phoneRun(problems) {
  const session = await openBrowser({url: BASE + '/app/projects.html', width: 390, height: 844});
  try {
    await session.waitFor('!!document.querySelector("#folder-input")', {attempts: 150});
    await session.evaluate(CREATE_FILES);
    await session.waitFor('document.querySelector("#folder-preview")?.open === true', {attempts: 100});
    const view = await state(session);
    const geometry = view.geometry || {};
    check(problems, geometry.left >= -1 && geometry.right <= geometry.innerWidth + 1, 'The dialog does not fit the phone width.');
    check(problems, geometry.height <= geometry.innerHeight + 1, 'The dialog is taller than the phone viewport.');
    check(problems, geometry.scrollWidth <= geometry.innerWidth + 1, 'The page scrolled sideways at 390 px.');
    await session.evaluate('document.querySelector("#folder-preview-cancel").click();true');
    await session.waitFor('document.querySelector("#folder-preview")?.open === false', {attempts: 100});
    return {view, errors: session.consoleErrors()};
  } finally {
    await session.close();
  }
}

const problems = [];
let desktop, phone;
try {
  desktop = await desktopRun(problems);
  phone = await phoneRun(problems);
} catch (error) {
  problems.push('Run failed: ' + error.message);
}

const report = {
  checkedAt: new Date().toISOString(),
  base: BASE,
  problems,
  desktop,
  phone
};
await mkdir('.cache/qa', {recursive: true});
await writeFile(OUT, JSON.stringify(report, null, 2) + '\n');

console.log('Problems: ' + problems.length);
for (const problem of problems) console.log('  ✗ ' + problem);
if (!problems.length) console.log('  ✓ preview, deselection, import and phone fit all pass');
console.log('Evidence: ' + OUT);
if (problems.length) process.exitCode = 1;
