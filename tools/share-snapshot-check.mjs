// Share a Playground snapshot and open it in a fresh profile.
//
// Run: node tools/share-snapshot-check.mjs [http://127.0.0.1:8765]
// Evidence: .cache/qa/share-snapshot.json

import {mkdir, writeFile} from 'node:fs/promises';
import {openBrowser, sleep} from './lib/browser-session.mjs';

const BASE = (process.argv[2] || process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const CODE = 'def total(nums)\n  nums.sum\nend\n\nputs total([1, 2, 3])\n';
const results = [];

function check(ok, label, detail = '') {
  results.push({ok, label, detail});
  console.log((ok ? '  ✓ ' : '  ✗ ') + label + (detail ? ' · ' + detail : ''));
  if (!ok) throw new Error(label);
}

async function setCode(session, text) {
  const applied = await session.evaluate(`(()=>{const input=document.querySelector('#editor textarea.code-input');if(!input)return false;const setter=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set;setter.call(input,${JSON.stringify(text)});input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));return true})()`);
  if (!applied) throw new Error('The Playground editor is missing.');
  await sleep(600);
}

async function openViewer(url, width, height) {
  const viewer = await openBrowser({url, width, height, settleMs: 300});
  await viewer.waitFor('document.readyState === "complete"', {attempts: 120});
  await viewer.waitFor('!document.querySelector("#snapshot-code").hidden || !document.querySelector("#snapshot-error").hidden', {attempts: 120});
  return viewer;
}

let share = null;
try {
  share = await openBrowser({url: BASE + '/app/', width: 1280, height: 800});
  await share.waitFor('!!document.querySelector("#editor textarea.code-input")', {attempts: 200});
  await setCode(share, CODE);
  await share.evaluate('document.querySelector("#run").click();true');
  await share.waitFor('!/RUNNING|STARTING/.test(document.querySelector("#output-status").textContent)', {attempts: 300});
  await share.waitFor('Boolean(document.querySelector("#editor").exploreTrace)', {attempts: 240});
  await sleep(300);
  await share.evaluate('window.__codefieldLastShare=undefined;true');
  await share.evaluate('document.querySelector("#share-snapshot").click();true');
  await share.waitFor('typeof window.__codefieldLastShare === "string"', {attempts: 120});
  const url = await share.evaluate('window.__codefieldLastShare');
  check(url.startsWith(BASE + '/app/snapshot.html#'), 'the share button builds a viewer link', url.slice(0, 80));
  const payload = url.split('#')[1] || '';
  check(payload.length > 20, 'the payload is not empty', payload.length + ' chars');
  check(share.consoleErrors().length === 0, 'the Playground share produced no console error');

  for (const [width, height] of [[1280, 800], [390, 844]]) {
    const viewer = await openViewer(url, width, height);
    try {
      const shown = await viewer.evaluate('document.querySelector("#snapshot-code").textContent');
      const meta = await viewer.evaluate('document.querySelector("#snapshot-meta").textContent');
      const textareas = await viewer.evaluate('document.querySelectorAll("textarea").length');
      const actions = await viewer.evaluate('!document.querySelector("#snapshot-actions").hidden');
      check(shown === CODE, '@' + width + ': the code is identical');
      check(/Ruby/.test(meta), '@' + width + ': the language is visible', meta);
      check(/step \d+/.test(meta), '@' + width + ': the step is visible', meta);
      check(textareas === 0, '@' + width + ': the viewer has no editable field');
      check(actions, '@' + width + ': the copy action is offered');
      check(viewer.consoleErrors().length === 0, '@' + width + ': no console error');

      if (width === 390) {
        await viewer.evaluate('document.querySelector("#snapshot-open").click();true');
        await viewer.waitFor('!!document.querySelector("#editor textarea.code-input")', {attempts: 200});
        await sleep(700);
        const copied = await viewer.evaluate('document.querySelector("#editor textarea.code-input").value');
        const status = await viewer.evaluate('document.querySelector("#save-status").textContent');
        check(copied === CODE, '@390: opening a copy loads the code');
        check(/Snapshot opened as a copy/.test(status), '@390: the copy is labelled', status);
      }
    } finally {
      await viewer.close();
    }
  }
} finally {
  if (share) await share.close();
}

const report = {checkedAt: new Date().toISOString(), base: BASE, codeChars: CODE.length, checks: results};
await mkdir('.cache/qa', {recursive: true});
await writeFile('.cache/qa/share-snapshot.json', JSON.stringify(report, null, 2) + '\n');
console.log('\nChecks: ' + results.length + '/' + results.length + ' passed');
console.log('Evidence: .cache/qa/share-snapshot.json');
