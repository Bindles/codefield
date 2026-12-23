import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sanitizeHtml } from '../app/sanitize.js';
import { markdownToText, renderMarkdown } from '../app/markdown.js';
import { toHtml } from '../app/content-sdk.js';
import { createFile, emptyLibrary, exportLibrary, LIBRARY_KEY, normalizeLibrary } from '../app/workspace-library.js';

test('sanitizeHtml removes scripts, frames, images, svg and style blocks', () => {
  assert.equal(sanitizeHtml('<script>alert(1)</script><p>ok</p>'), '<p>ok</p>');
  assert.equal(sanitizeHtml('<img src=x onerror="alert(1)">'), '');
  assert.equal(sanitizeHtml('<svg onload="alert(1)"><circle/></svg>'), '');
  assert.equal(sanitizeHtml('<iframe srcdoc="<script>alert(1)</script>"></iframe>'), '');
  assert.equal(sanitizeHtml('<style>body{background:url(javascript:alert(1))}</style><p>t</p>'), '<p>t</p>');
  assert.equal(sanitizeHtml('<math><mtext><img src=x onerror="alert(1)"></mtext></math>'), '');
  assert.equal(sanitizeHtml('<!-- comment --><p>t</p>'), '<p>t</p>');
  assert.equal(sanitizeHtml('<p>one</p><custom>two</custom>'), '<p>one</p>two');
  assert.equal(sanitizeHtml('a<b'), 'a&lt;b');
});

test('sanitizeHtml strips attributes and keeps only safe links', () => {
  assert.equal(sanitizeHtml('<p onclick="alert(1)" style="color:red">t</p>'), '<p>t</p>');
  assert.equal(
    sanitizeHtml('<a href="https://example.com/ok" onclick="alert(1)">ok</a>'),
    '<a href="https://example.com/ok" target="_blank" rel="noopener noreferrer">ok</a>'
  );
  assert.equal(sanitizeHtml('<a href="./learning-lab.html">local</a>'), '<a href="./learning-lab.html">local</a>');
  assert.equal(sanitizeHtml('<a href="#part">hash</a>'), '<a href="#part">hash</a>');
  for (const bad of [
    '<a href="javascript:alert(1)">x</a>',
    '<a href="JaVaScRiPt:alert(1)">x</a>',
    '<a href="data:text/html,<script>alert(1)</script>">x</a>',
    '<a href="//evil.example/x">x</a>',
    '<a href="\\\\evil.example\\x">x</a>',
    '<a href="java&#115;cript:alert(1)">x</a>',
    '<a href="vbscript:msgbox(1)">x</a>',
    '<a href=" https://example.com/x">x</a>'
  ]) {
    const clean = sanitizeHtml(bad);
    assert.equal(clean, '<a>x</a>', bad);
    assert.doesNotMatch(clean, /href|javascript|data:|evil|script|vbscript/i);
  }
  const quoted = sanitizeHtml('<a href="https://example.com/x&quot; onmouseover=&quot;alert(1)">q</a>');
  assert.equal(quoted, '<a href="https://example.com/x&quot; onmouseover=&quot;alert(1)" target="_blank" rel="noopener noreferrer">q</a>');
  assert.doesNotMatch(sanitizeHtml('<scr<script>alert(1)</script>ipt>alert(1)</script>'), /<script/i);
  assert.equal(sanitizeHtml('<p onmouseover="alert(1)"'), '&lt;p onmouseover="alert(1)"');
  // A later chunk cannot complete a tag that was shown as text.
  assert.equal(sanitizeHtml('<p onmouseover="alert(1)"') + sanitizeHtml('>'), '&lt;p onmouseover="alert(1)">');
  assert.equal(sanitizeHtml('<scr' + 'ipt src=x'), '&lt;script src=x');
  assert.equal(sanitizeHtml('<a href="https://example.com/x?q=1&amp;r=2">x</a>'), '<a href="https://example.com/x?q=1&amp;r=2" target="_blank" rel="noopener noreferrer">x</a>');
});

test('renderMarkdown escapes raw HTML and only links https or relative targets', () => {
  const raw = renderMarkdown('<script>alert(1)</script>');
  assert.equal(raw, '<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>');
  assert.doesNotMatch(raw, /<script/i);

  const image = renderMarkdown('look <img src=x onerror="alert(1)"> here');
  assert.match(image, /&lt;img src=x onerror=&quot;alert\(1\)&quot;&gt;/);
  assert.doesNotMatch(image, /<img/i);

  const badLinks = [
    '[x](javascript:alert(1))',
    '[x](data:text/html,<script>alert(1)</script>)',
    '[x](vbscript:msgbox(1))',
    '[x](//evil.example/x)'
  ];
  for (const markdown of badLinks) {
    assert.doesNotMatch(renderMarkdown(markdown), /<a\b/i, markdown);
  }

  const safe = renderMarkdown('[ok](https://example.com/docs) and [rel](./index.html)');
  assert.match(safe, /<a href="https:\/\/example\.com\/docs" target="_blank" rel="noopener noreferrer">ok<\/a>/);
  assert.match(safe, /<a href="\.\/index\.html">rel<\/a>/);
  assert.doesNotMatch(safe, /onclick|onmouseover|onerror/i);

  const spaced = renderMarkdown('[q](https://example.com/" onmouseover="alert(1))');
  assert.doesNotMatch(spaced, /<a\b/i);
  assert.match(spaced, /\[q\]\(/);
  const quoted = renderMarkdown('[q](https://example.com/"onmouseover="alert(1))');
  assert.match(quoted, /href="https:\/\/example\.com\/&quot;onmouseover=&quot;alert\(1"/);
  assert.doesNotMatch(quoted, /"\s+onmouseover=/i);

  const fenced = renderMarkdown('```html\n</code><script>alert(1)</script>\n```');
  assert.match(fenced, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.doesNotMatch(fenced, /<script/i);

  const inline = renderMarkdown('`<img src=x onerror="alert(1)">`');
  assert.match(inline, /<code>&lt;img src=x onerror=&quot;alert\(1\)&quot;&gt;<\/code>/);
  assert.doesNotMatch(inline, /<img/i);

  assert.equal(renderMarkdown('**bold** and *em* and `code`'), '<p><strong>bold</strong> and <em>em</em> and <code>code</code></p>');
  assert.equal(markdownToText('## Title [link](https://example.com)'), 'Title link');
  assert.equal(markdownToText('plain <text> stays plain'), 'plain <text stays plain');
});

test('content pack text escapes HTML unless normalized rich text is explicitly used', () => {
  const html = toHtml('<img src=x onerror="alert(1)"> and `code`');
  assert.match(html, /&lt;img src=x onerror=&quot;alert\(1\)&quot;&gt;/);
  assert.doesNotMatch(html, /<img/i);
  assert.match(html, /<code>code<\/code>/);
});

test('a hostile file name stays plain data in the library', () => {
  const library = emptyLibrary();
  const name = '<img src=x onerror="window.__xss=1">.md';
  const file = createFile(library, { name, language: 'markdown', code: '# Title\n\n`<img src=x onerror="window.__xss=1">`\n' });
  assert.equal(file.name, name);
  assert.equal(file.language, 'markdown');
  const normalized = normalizeLibrary(library);
  assert.equal(normalized.entries[0].name, name);
  const exported = JSON.parse(exportLibrary(library));
  assert.equal(exported.entries[0].name, name);
  assert.ok(localStorageKeyIsStable(LIBRARY_KEY));
});

function localStorageKeyIsStable(key) {
  return typeof key === 'string' && key.length > 0;
}

test('the Learn path picker renders track titles as text, never through innerHTML', () => {
  const source = readFileSync(new URL('../app/learn-path-picker.js', import.meta.url), 'utf8');
  const learn = readFileSync(new URL('../app/learn.js', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /heading\.innerHTML\s*=\s*`[^`]*\$\{track\.title\}/);
  assert.match(source, /const title = element\('span', '', track\.title\)/);
  assert.match(source, /heading\.append\(title, headingCount\)/);
  assert.match(learn, /import \{createLearnPathPicker\} from '\.\/learn-path-picker\.js'/);
});
