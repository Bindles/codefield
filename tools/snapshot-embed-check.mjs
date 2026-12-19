// HV03 + EC02: a read-only snapshot in an iframe from 320 to 1024 px.
//
// The check makes a real payload, puts the embed URL in a real iframe, and
// reads the frame document. It also checks the theme option, height reporting
// to the host, and the normal viewer's "Copy embed code" action.
//
// Run: node tools/snapshot-embed-check.mjs [http://127.0.0.1:8765]
// Evidence: .cache/qa/snapshot-embed.json

import {mkdir, writeFile} from 'node:fs/promises';
import {openBrowser, sleep} from './lib/browser-session.mjs';
import {encodeSnapshot} from '../app/share-snapshot.js';

const BASE = (process.argv[2] || process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const CODE = 'def total(nums)\n  nums.sum\nend\n\ntotal([1, 2, 3])\n';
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

let session = null;
try {
  const payload = await encodeSnapshot({
    v: 1,
    language: 'ruby',
    code: CODE,
    step: {index: 1, total: 3, line: 2},
    at: '2026-12-14T00:00:00.000Z'
  });
  // The query forces a full load; a hash-only change would not run the module again.
  const normal = BASE + '/app/snapshot.html?view=normal#' + payload;
  const embedded = BASE + '/app/snapshot.html?embed=1&theme=light#' + payload;

  session = await openBrowser({url: BASE + '/app/snapshot.html', width: 1280, height: 900});
  await session.evaluate(`(()=>{
    const frame=document.createElement('iframe');
    frame.id='snapshot-probe';
    frame.style.cssText='width:320px;height:480px;border:0';
    window.__snapshotHeightMessages=[];
    window.addEventListener('message', event => {
      const data=event.data;
      if (data && data.type==='codefield:snapshot-height') {
        window.__snapshotHeightMessages.push({height:data.height, fromFrame: event.source===frame.contentWindow});
      }
    });
    frame.src=${JSON.stringify(embedded)};
    document.body.append(frame);
    return true;
  })()`);
  await session.waitFor(`(()=>{
    const frame=document.querySelector('#snapshot-probe');
    const doc=frame?.contentDocument;
    const code=doc?.querySelector('#snapshot-code');
    return Boolean(frame) && Boolean(doc) && doc.readyState==='complete' && Boolean(code) && !code.hidden;
  })()`, {attempts: 200});
  await session.waitFor('window.__snapshotHeightMessages.length > 0', {attempts: 100});
  collect(session);

  const first = await session.evaluate(`(()=>{
    const frame=document.querySelector('#snapshot-probe');
    const doc=frame.contentDocument;
    return {
      code: doc.querySelector('#snapshot-code').textContent,
      meta: doc.querySelector('#snapshot-meta').textContent,
      actions: doc.querySelector('#snapshot-actions').hidden,
      header: doc.documentElement.dataset.embed,
      theme: doc.documentElement.dataset.theme,
      bg: getComputedStyle(doc.documentElement).getPropertyValue('--bg').trim(),
      heightMessages: window.__snapshotHeightMessages.slice(),
      fields: doc.querySelectorAll('input,textarea,select,form').length,
      bodyWidth: doc.documentElement.clientWidth,
      scrollWidth: doc.documentElement.scrollWidth
    };
  })()`);
  check(first.code === CODE, 'the iframe shows the same code');
  check(/Ruby/.test(first.meta) && /step 2 of 3/.test(first.meta) && /line 2/.test(first.meta), 'the iframe shows the language and step', first.meta);
  check(first.actions === true, 'the iframe has no action row');
  check(first.header === '1', 'the embed layout is on');
  check(first.theme === 'light', 'the embed applies the light theme', first.theme);
  check(first.bg === '#f6f8fa', 'the light theme changes the page colours', first.bg);
  check(first.heightMessages.length > 0 && first.heightMessages[0].fromFrame === true && first.heightMessages[0].height > 0, 'the embed reports its height to the host', JSON.stringify(first.heightMessages[0] || null));
  check(first.fields === 0, 'the iframe has no form or editable field');

  for (const width of [320, 480, 768, 1024]) {
    const before = await session.evaluate('window.__snapshotHeightMessages.length');
    const size = await session.evaluate(`(()=>{
      const frame=document.querySelector('#snapshot-probe');
      frame.style.width=${width}+'px';
      const doc=frame.contentDocument;
      const pre=doc.querySelector('#snapshot-code');
      return {
        width: frame.getBoundingClientRect().width,
        clientWidth: doc.documentElement.clientWidth,
        scrollWidth: doc.documentElement.scrollWidth,
        preWidth: pre.getBoundingClientRect().width,
        theme: doc.documentElement.dataset.theme
      };
    })()`);
    await sleep(120);
    if (width !== 320) {
      await session.waitFor(`window.__snapshotHeightMessages.length > ${before}`, {attempts: 50});
    }
    const heightState = await session.evaluate(`(()=>{const m=window.__snapshotHeightMessages;return {count:m.length,last:m[m.length-1]||null};})()`);
    check(Math.abs(size.width - width) < 1.5, '@' + width + ': the frame is ' + width + ' px', size.width.toFixed(1));
    check(size.scrollWidth <= size.clientWidth + 1, '@' + width + ': the page does not scroll sideways', size.scrollWidth + '/' + size.clientWidth);
    check(size.preWidth <= size.clientWidth, '@' + width + ': the code stays inside the frame');
    check(size.theme === 'light', '@' + width + ': the light theme stays on', size.theme);
    check(heightState.last && heightState.last.fromFrame === true && heightState.last.height > 0, '@' + width + ': the embed reports height after resize', JSON.stringify(heightState.last));
  }
  collect(session);

  await session.goto(normal);
  await session.waitFor('!document.querySelector("#snapshot-code").hidden', {attempts: 200});
  const normalView = await session.evaluate(`({
    actions: !document.querySelector('#snapshot-actions').hidden,
    embedButton: Boolean(document.querySelector('#snapshot-embed')),
    embedded: document.documentElement.dataset.embed || ''
  })`);
  check(normalView.actions, 'the normal viewer still shows its actions');
  check(normalView.embedButton, 'the normal viewer has a Copy embed code button');
  check(normalView.embedded === '', 'the normal viewer does not use the embed layout');

  await session.evaluate('document.querySelector("#snapshot-embed").click(); true');
  await session.waitFor('typeof window.__codefieldLastEmbed === "string"', {attempts: 100});
  const snippet = await session.evaluate('window.__codefieldLastEmbed');
  check(snippet.startsWith('<iframe '), 'the embed snippet is an iframe');
  check(snippet.includes('?embed=1#') || snippet.includes('&amp;embed=1#'), 'the snippet asks for the embed layout', snippet.slice(0, 90));
  check(/loading="lazy"/.test(snippet) && /title="Codefield snapshot"/.test(snippet), 'the snippet is lazy and labelled');
  check(/data-theme="dark"/.test(snippet) && /data-height="fixed"/.test(snippet), 'the default snippet is dark and fixed height');
  check(snippet.includes('codefield:snapshot-height') && snippet.includes('previousElementSibling'), 'the snippet includes the host height listener');
  const themeSnippet = await session.evaluate(`(async()=>{const m=await import('./share-snapshot.js');return m.embedSnippet(location.href,{theme:'light',height:'auto'});})()`);
  check(/theme=light/.test(themeSnippet) && /data-theme="light"/.test(themeSnippet), 'the snippet carries the light theme option');
  check(/data-height="auto"/.test(themeSnippet) && /height="420"/.test(themeSnippet) && /codefield:snapshot-height/.test(themeSnippet), 'the snippet supports auto height reporting');
  const embedState = await session.evaluate(`({
    value: document.querySelector('#snapshot-embed-code')?.value || '',
    readOnly: document.querySelector('#snapshot-embed-code')?.readOnly ?? false,
    status: document.querySelector('#snapshot-embed-status')?.textContent || '',
    background: getComputedStyle(document.querySelector('#snapshot-embed')).backgroundColor
  })`);
  check(embedState.value === snippet, 'the fallback field holds the snippet');
  check(embedState.readOnly, 'the fallback field is read-only');
  check(/copied|Copy failed|Ctrl\+C/.test(embedState.status), 'the copy action reports a result', embedState.status);
  check(embedState.background === 'rgba(0, 0, 0, 0)', 'the embed button has no native grey background', embedState.background);
  collect(session);

  const errors = [...new Set(pageErrors)];
  check(errors.length === 0, 'no console error', errors[0] || '');

  await mkdir('.cache/qa', {recursive: true});
  await writeFile('.cache/qa/snapshot-embed.json', JSON.stringify({results, payloadLength: payload.length}, null, 2) + '\n');
  console.log('Checks: ' + results.length + '/' + results.length + ' passed');
  console.log('Evidence: .cache/qa/snapshot-embed.json');
} catch (error) {
  await mkdir('.cache/qa', {recursive: true});
  await writeFile('.cache/qa/snapshot-embed.json', JSON.stringify({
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
