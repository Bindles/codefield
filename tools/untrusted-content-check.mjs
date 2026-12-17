// SEC03: confirm untrusted filenames, Markdown, pasted code and book/HTML
// content cannot run scripts in previews.
//
// Run: node tools/untrusted-content-check.mjs [http://127.0.0.1:8765]
// Evidence: .cache/security/untrusted-content.json

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { openBrowser } from './lib/browser-session.mjs';

const BASE = (process.argv[2] || process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const OUT = '.cache/security/untrusted-content.json';
const checks = [];

function record(ok, label, detail = '') {
  checks.push({ ok: Boolean(ok), label, detail: String(detail ?? '') });
  console.log((ok ? '  ok   ' : '  FAIL ') + label + (detail ? ' · ' + detail : ''));
  return Boolean(ok);
}

async function pageSeed() {
  const lib = await import('/app/workspace-library.js');
  const name = '<img src=x onerror="window.__xss=(window.__xss||0)+1">.md';
  const code = [
    '# Hostile preview',
    '',
    '<script>window.__xss=(window.__xss||0)+1</script>',
    '',
    '<img src=x onerror="window.__xss=(window.__xss||0)+1">',
    '',
    '<iframe src="javascript:window.__xss=1"></iframe>',
    '',
    '<svg onload="window.__xss=1"></svg>',
    '',
    '[js link](javascript:window.__xss=1) [data link](data:text/html,x) [good](https://example.com/docs)',
    '',
    '`<img src=x onerror="window.__xss=(window.__xss||0)+1">`',
    '',
    '```html',
    '</code><script>window.__xss=1</script>',
    '```'
  ].join('\n');
  window.__xss = 0;
  localStorage.removeItem(lib.LIBRARY_KEY);
  const library = lib.emptyLibrary();
  const file = lib.createFile(library, { name, language: 'markdown', code });
  const normalized = lib.normalizeLibrary(library);
  localStorage.setItem(lib.LIBRARY_KEY, JSON.stringify(normalized));
  return { fileId: file.id, requestedName: name, storedName: normalized.entries.find(entry => entry.id === file.id)?.name || '' };
}

async function pageCheckFiles(fileId) {
  const out = { checks: [] };
  const check = (ok, label, detail = '') => {
    out.checks.push({ ok: Boolean(ok), label, detail: String(detail ?? '') });
    if (!ok) throw new Error('Check failed: ' + label + (detail ? ' · ' + detail : ''));
  };
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  try {
    check(!window.__xss, 'the seeded page has not run a script', String(window.__xss));
    const node = document.querySelector('.file-node[data-id="' + fileId + '"]');
    check(Boolean(node), 'the hostile-named file appears in the tree');
    const treeText = document.querySelector('.file-tree, #file-tree, .files-tree')?.textContent || document.body.textContent || '';
    check(treeText.includes('<img src=x onerror='), 'the hostile file name is shown as text', treeText.trim().slice(0, 70));
    check(document.querySelectorAll('.file-node img, .file-node script, .file-node iframe, .file-node svg').length === 0,
      'the file tree creates no img, script, iframe or svg from the name');

    document.querySelector('#quick-open').click();
    await sleep(180);
    const input = document.querySelector('#finder-input');
    input.value = 'img';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await sleep(320);
    const finder = document.querySelector('#finder');
    const finderText = finder?.textContent || '';
    check(finder?.open === true, 'Quick Open opens');
    check(finderText.includes('<img src=x onerror='), 'Quick Open shows the hostile name as text', finderText.trim().slice(0, 80));
    check((finder?.querySelectorAll('img, script, iframe, svg').length || 0) === 0,
      'Quick Open creates no active element from the hostile name');
    document.querySelector('#finder-close')?.click();
    await sleep(150);

    document.querySelector('.file-node[data-id="' + fileId + '"] .file-node-main')?.click();
    for (let i = 0; i < 50 && !document.querySelector('#file-preview:not([hidden])'); i += 1) await sleep(100);
    check(Boolean(document.querySelector('#file-editor textarea.code-input')), 'the hostile markdown file opens in the editor');
    const previewButton = document.querySelector('#file-preview');
    check(Boolean(previewButton) && previewButton.hidden === false, 'the markdown Preview control is offered');
    previewButton.click();
    await sleep(400);
    const pane = document.querySelector('#file-preview-pane');
    check(Boolean(pane) && pane.hidden === false && pane.childElementCount > 0, 'the preview pane renders');
    const elements = [...pane.querySelectorAll('*')];
    const active = elements.filter(el => ['script', 'iframe', 'img', 'svg', 'object', 'embed', 'style', 'form', 'math'].includes(el.localName)).map(el => el.localName);
    const handlers = elements.flatMap(el => [...el.attributes]
      .filter(attr => /^on/i.test(attr.name) || /^\s*(?:javascript|data):/i.test(attr.value))
      .map(attr => el.localName + '[' + attr.name + ']'));
    const links = elements.filter(el => el.localName === 'a').map(link => ({
      href: link.getAttribute('href'),
      target: link.getAttribute('target'),
      rel: link.getAttribute('rel')
    }));
    check(active.length === 0, 'the preview creates no script, iframe, img, svg or style element', active.join(','));
    check(handlers.length === 0, 'the preview has no event-handler or scripted URL attribute', handlers.join(','));
    check(links.every(link => !link.href || !/^\s*(?:javascript|data):/i.test(link.href)),
      'the preview has no javascript: or data: link', JSON.stringify(links));
    const good = links.find(link => link.href === 'https://example.com/docs');
    check(Boolean(good) && good.target === '_blank' && /noopener/.test(good.rel || ''),
      'an https link opens safely in a new tab', JSON.stringify(good));
    check(pane.textContent.includes('<script>'), 'raw script markup is shown as text');
    check(pane.innerHTML.includes('&lt;script&gt;'), 'the preview escapes raw markup');
    check(!window.__xss, 'no script ran in the Files preview', String(window.__xss));
  } catch (error) { out.error = error.message; }
  return out;
}

async function pageFixtures() {
  const out = { checks: [] };
  const check = (ok, label, detail = '') => {
    out.checks.push({ ok: Boolean(ok), label, detail: String(detail ?? '') });
    if (!ok) throw new Error('Check failed: ' + label + (detail ? ' · ' + detail : ''));
  };
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  try {
    window.__xss = 0;
    const { sanitizeHtml, textOf } = await import('/app/sanitize.js');
    const { renderMarkdown } = await import('/app/markdown.js');
    const host = document.createElement('div');
    host.id = 'sec03-probe';
    host.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;overflow:hidden';
    document.body.append(host);
    const hostile = [
      '<script>window.__xss=1</script><p>kept</p>',
      '<img src=x onerror="window.__xss=1">',
      '<svg onload="window.__xss=1"></svg>',
      '<iframe srcdoc="<script>parent.__xss=1</script>"></iframe>',
      '<a href="javascript:window.__xss=1">bad1</a>',
      '<a href="data:text/html,<script>window.__xss=1</script>">bad2</a>',
      '<a href="//evil.example/x">bad3</a>',
      '<a href="\\\\evil.example\\x">bad4</a>',
      '<a href="java&#115;cript:window.__xss=1">bad5</a>',
      '<p style="background:url(javascript:window.__xss=1)" onclick="window.__xss=1">text</p>',
      '<a href="https://example.com/x&quot; onmouseover=&quot;window.__xss=1">quoted</a>',
      '<scr<script>window.__xss=1</script>ipt>window.__xss=1</scr<script>ipt>',
      '<math><mtext><img src=x onerror="window.__xss=1"></mtext></math>',
      '<a href="https://example.com/ok" onclick="window.__xss=1">ok link</a>',
      '<a href="./learning-lab.html">local link</a>',
      '<p onmouseover="window.__xss=1"'
    ];
    const markdown = [
      '<script>window.__xss=1</script>',
      '<img src=x onerror="window.__xss=1">',
      '[x](javascript:window.__xss=1)',
      '[y](data:text/html,<script>window.__xss=1</script>)',
      '[ok](https://example.com/docs) and [rel](./index.html)',
      '`<img src=x onerror="window.__xss=1">`',
      '```html\n</code><script>window.__xss=1</script>\n```',
      '[q](https://example.com/" onmouseover="window.__xss=1)',
      '**bold** and *em* and `code`'
    ];
    for (const html of hostile) {
      const box = document.createElement('article');
      box.innerHTML = sanitizeHtml(html);
      host.append(box);
    }
    for (const md of markdown) {
      const box = document.createElement('article');
      box.innerHTML = renderMarkdown(md);
      host.append(box);
    }
    await sleep(300);
    const elements = [...host.querySelectorAll('*')];
    const dangerous = [...new Set(elements
      .filter(el => ['script', 'iframe', 'img', 'svg', 'object', 'embed', 'style', 'link', 'meta', 'form', 'math', 'video', 'audio'].includes(el.localName))
      .map(el => el.localName))];
    const badAttrs = elements.flatMap(el => [...el.attributes]
      .filter(attr => /^on/i.test(attr.name) || /^\s*(?:javascript|data):/i.test(attr.value))
      .map(attr => el.localName + '[' + attr.name + '=' + attr.value.slice(0, 24) + ']'));
    check(dangerous.length === 0, 'sanitized HTML and Markdown create no active elements', dangerous.join(','));
    check(badAttrs.length === 0, 'no event-handler or scripted URL attribute survives', badAttrs.slice(0, 3).join(','));
    const links = elements.filter(el => el.localName === 'a').map(link => ({
      href: link.getAttribute('href'),
      target: link.getAttribute('target'),
      rel: link.getAttribute('rel')
    }));
    check(links.every(link => !link.href || !/^\s*(?:javascript|data):/i.test(link.href)),
      'no javascript: or data: link survives', JSON.stringify(links.slice(0, 3)));
    const okLink = links.find(link => link.href === 'https://example.com/ok');
    check(Boolean(okLink) && okLink.target === '_blank' && /noopener/.test(okLink.rel || ''),
      'a sanitized https link keeps safe new-tab attributes', JSON.stringify(okLink));
    const relLink = links.find(link => link.href === './learning-lab.html');
    check(Boolean(relLink) && !relLink.target, 'a relative learning link stays local and in-tab', JSON.stringify(relLink));
    const plainAnchors = elements.filter(el => el.localName === 'a' && !el.getAttribute('href')).length;
    check(plainAnchors >= 5, 'rejected link targets become plain anchors', String(plainAnchors));
    check(host.textContent.includes('<script>') && host.textContent.includes('<img src=x'), 'hostile markup is displayed as text');
    const plain = textOf('<img src=x onerror="window.__xss=1">hello<script>window.__xss=1</script><b>world</b>');
    check(plain === 'helloworld' && !/onerror|script|img/i.test(plain), 'textOf returns only text', plain);
    check(window.__xss === 0, 'no fixture script ran', String(window.__xss));
    host.remove();

    const { parseBookFile } = await import('/app/book-parser.js');
    const hostileBook = '<!doctype html><html><head><title>Hostile Book</title><script>window.__xss=1</script></head>'
      + '<body><h1>Lesson one</h1><p onclick="window.__xss=1">Read <b>this</b><img src=x onerror="window.__xss=1"></p>'
      + '<pre><code>print(1)</code></pre><script>window.__xss=1</script><iframe src="javascript:window.__xss=1"></iframe></body></html>';
    const doc = await parseBookFile(new File([hostileBook], 'hostile.html', { type: 'text/html' }));
    const docJson = JSON.stringify(doc);
    check(Array.isArray(doc.blocks) && doc.blocks.length > 0, 'an imported HTML book parses into blocks', String(doc.blocks?.length));
    check(!/<script|onerror=|onclick=|javascript:|<iframe/i.test(docJson),
      'the imported HTML book keeps no scripts, handlers, iframe or javascript: markup');
    check(docJson.includes('Lesson one') && docJson.includes('print(1)'), 'the book text and code blocks are kept');
    await sleep(200);
    check(window.__xss === 0, 'no script ran during the HTML book import', String(window.__xss));
  } catch (error) { out.error = error.message; }
  return out;
}

const report = {
  card: 'SEC03',
  checkedAt: new Date().toISOString(),
  base: BASE,
  browser: '',
  checks,
  passed: 0,
  failed: 0,
  consoleErrors: []
};

let session = null;
try {
  session = await openBrowser({ url: BASE + '/app/projects.html', width: 1280, height: 900, settleMs: 700 });
  report.browser = session.browser;
  await session.waitFor('document.readyState === "complete"', { attempts: 200 });
  const seed = await session.evaluate(`(${pageSeed.toString()})()`);
  if (seed?.__error) throw new Error('Seed failed: ' + seed.__error);
  record(seed.storedName === seed.requestedName, 'the hostile file name is stored unchanged', seed.storedName);

  await session.goto(BASE + '/app/projects.html');
  await session.waitFor('!!document.querySelector(".file-node[data-id=\\"' + seed.fileId + '\\"]")', { attempts: 200 });
  const files = await session.evaluate(`(${pageCheckFiles.toString()})(${JSON.stringify(seed.fileId)})`);
  if (files?.__error) record(false, 'Files preview checks ran', files.__error);
  else {
    for (const item of files.checks) record(item.ok, item.label, item.detail);
    if (files.error) record(false, 'Files preview checks completed', files.error);
  }

  const fixtures = await session.evaluate(`(${pageFixtures.toString()})()`);
  if (fixtures?.__error) record(false, 'sanitizer and book fixtures ran', fixtures.__error);
  else {
    for (const item of fixtures.checks) record(item.ok, item.label, item.detail);
    if (fixtures.error) record(false, 'sanitizer and book fixtures completed', fixtures.error);
  }

  const learn = await readFile('app/learn.js', 'utf8');
  record(!/heading\.innerHTML\s*=\s*`[^`]*\$\{track\.title\}/.test(learn) && /headingTitle\.textContent = track\.title/.test(learn),
    'the Learn sidebar renders track titles as text');

  report.consoleErrors = [...new Set(session.consoleErrors())];
  record(report.consoleErrors.length === 0, 'no console error', report.consoleErrors[0] || '');
} catch (error) {
  record(false, 'browser check ran', error.message);
  if (session) report.consoleErrors = [...new Set(session.consoleErrors())];
} finally {
  await session?.close();
}

report.passed = checks.filter(item => item.ok).length;
report.failed = checks.length - report.passed;
await mkdir('.cache/security', { recursive: true });
await writeFile(OUT, JSON.stringify(report, null, 2) + '\n');
console.log('\nChecks: ' + report.passed + '/' + checks.length + ' passed');
console.log('Evidence: ' + OUT);
if (report.failed) process.exitCode = 1;
