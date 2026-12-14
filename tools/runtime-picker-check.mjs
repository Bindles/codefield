// RUN05: the picker reads the runtime registry, and a chosen runtime survives
// a reload.
//
// The browser opens a Playground draft through the same `?runtime=<id>` link the
// picker uses, then loads the plain Playground again. The draft must keep the
// language. The picker rows must match the registry fields.
//
// Run: node tools/runtime-picker-check.mjs [http://127.0.0.1:8765]
// Evidence: .cache/qa/runtime-picker.json

import {mkdir, writeFile} from 'node:fs/promises';
import {openBrowser, sleep} from './lib/browser-session.mjs';
import {RUNTIMES} from '../app/runtime-registry.js';

const BASE = (process.argv[2] || process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const DRAFT_KEY = 'codefield.workspace.v2.draft';
const results = [];
// browser-session clears its event log on every goto, so collect errors after
// each page instead of only at the end.
const pageErrors = [];

function check(ok, label, detail = '') {
  results.push({ok, label, detail});
  console.log((ok ? '  ✓ ' : '  ✗ ') + label + (detail ? ' · ' + detail : ''));
  if (!ok) throw new Error(label);
}

function collect(session) {
  pageErrors.push(...session.consoleErrors());
}

async function chosen(session) {
  return session.evaluate('document.querySelector("#language")?.value || ""');
}

async function pick(session, id) {
  await session.goto(BASE + '/app/index.html?runtime=' + id);
  await session.waitFor('!!document.querySelector("#language")', {attempts: 200});
  await session.waitFor(`document.querySelector("#language").value === ${JSON.stringify(id)}`, {attempts: 200});
  await sleep(400);
  check((await chosen(session)) === id, '?runtime=' + id + ' selects ' + id);
  const draft = JSON.parse(await session.evaluate('localStorage.getItem(' + JSON.stringify(DRAFT_KEY) + ')') || '{}');
  check(draft.language === id, 'the choice is saved in the draft', String(draft.language));
  collect(session);
  // This is the reload: the app removes `runtime` from the URL, then a fresh
  // page load must restore the same language from the draft.
  await session.goto(BASE + '/app/index.html');
  await session.waitFor('!!document.querySelector("#language")', {attempts: 200});
  await sleep(250);
  check((await chosen(session)) === id, id + ' survives a reload');
  collect(session);
}

let session = null;
try {
  session = await openBrowser({url: BASE + '/app/index.html', width: 1280, height: 900});

  await pick(session, 'python');
  await pick(session, 'csharp');

  // The picker must show the registry, not a second hand-written list.
  await session.evaluate('document.querySelector("a[href=\'#runtimes\']").click(); true');
  await session.waitFor('!!document.querySelector("dialog.runtime-picker[open]")', {attempts: 120});
  const rows = await session.evaluate(`[...document.querySelectorAll('dialog.runtime-picker section')].map(row=>({
    id: row.dataset.runtime,
    availability: row.dataset.availability,
    title: row.title,
    text: row.querySelector('small')?.textContent || '',
    name: row.querySelector('a')?.textContent || '',
    play: row.querySelector('a')?.getAttribute('href') || '',
    docs: row.querySelector('a[target="_blank"]')?.href || '',
    reference: [...row.querySelectorAll('a')].find(link => link.textContent === 'Reference')?.getAttribute('href') || ''
  }))`);
  check(rows.length === 11, 'the picker lists 11 languages', rows.length + ' rows');
  for (const record of RUNTIMES) {
    const row = rows.find(item => item.id === record.id);
    check(Boolean(row), record.id + ': the row exists');
    check(row.availability === record.availability, record.id + ': availability comes from the registry', row.availability);
    check(row.docs === record.docsUrl, record.id + ': the docs link matches the registry', row.docs);
    check(row.play.endsWith('index.html?runtime=' + record.id), record.id + ': the row opens the Playground draft', row.play);
    check(row.title.includes(record.availabilityReason) && row.title.includes(record.recovery), record.id + ': the reason and recovery are attached');
    check(row.name === record.label, record.id + ': the label comes from the registry', row.name);
  }
  check(/this browser/.test(rows.find(row => row.id === 'ruby').text), 'Ruby says it runs in this browser');
  check(/^Export only/.test(rows.find(row => row.id === 'elixir').text), 'Elixir says it is export only');
  check(/^Remote/.test(rows.find(row => row.id === 'csharp').text), 'C# says its run is remote');
  check(!/^undefined/.test(rows.map(row => row.text).join(' ')), 'no row shows an undefined field');
  collect(session);

  // A phone must still let the reader see and scroll the dialog.
  await session.page('Emulation.setDeviceMetricsOverride', {width: 390, height: 844, deviceScaleFactor: 1, mobile: false});
  await sleep(400);
  const phone = await session.evaluate(`(()=>{
    const dialog = document.querySelector('dialog.runtime-picker');
    const rect = dialog.getBoundingClientRect();
    return {open: dialog.open, left: rect.left, right: rect.right, width: rect.width, innerWidth};
  })()`);
  check(phone.open, '@390: the picker stays open');
  check(phone.left >= -1 && phone.right <= phone.innerWidth + 1, '@390: the picker fits the screen', JSON.stringify(phone));
  collect(session);
  const errors = [...new Set(pageErrors)];
  check(errors.length === 0, 'no console error on any load', errors[0] || '');

  await mkdir('.cache/qa', {recursive: true});
  await writeFile('.cache/qa/runtime-picker.json', JSON.stringify({results, rows}, null, 2) + '\n');
  console.log('Checks: ' + results.length + '/' + results.length + ' passed');
  console.log('Evidence: .cache/qa/runtime-picker.json');
} catch (error) {
  await mkdir('.cache/qa', {recursive: true});
  await writeFile('.cache/qa/runtime-picker.json', JSON.stringify({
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
