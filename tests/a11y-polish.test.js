import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { syncSelectVisibility } from '../app/workspace-editor.js';

test('select visibility follows option availability', () => {
  const select = { options: { length: 0 }, hidden: false };
  assert.equal(syncSelectVisibility(select), true);
  assert.equal(select.hidden, true);
  select.options.length = 2;
  assert.equal(syncSelectVisibility(select), false);
  assert.equal(select.hidden, false);
  assert.equal(syncSelectVisibility(null), true);
  assert.equal(syncSelectVisibility(undefined), true);
});

test('floating and snapshot pages each expose one level-one heading', async () => {
  const pages = [
    ['floating.html', /Codefield second display/i],
    ['snapshot.html', /Codefield snapshot/i]
  ];
  for (const [file, expected] of pages) {
    const html = await readFile(new URL('../app/' + file, import.meta.url), 'utf8');
    const headings = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];
    assert.equal(headings.length, 1, file + ' has one h1');
    assert.match(headings[0][0], /\bclass=["'][^"']*cf-sr-only[^"']*["']/i, file + ' h1 is visually hidden');
    assert.match(headings[0][1].replace(/<[^>]+>/g, '').trim(), expected);
    assert.match(html, /\.cf-sr-only\s*\{[^}]*position:\s*absolute[^}]*clip:\s*rect\(0 0 0 0\)/is, file + ' defines the visually hidden class');
    const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
    assert.ok(main && /<h1\b/i.test(main[1]), file + ' places the h1 inside main');
  }
});

test('workspace editor keeps both value selects in sync with their options', async () => {
  const source = await readFile(new URL('../app/workspace-editor.js', import.meta.url), 'utf8');
  assert.match(source, /setAttribute\('aria-label','Inspect variable'\)/);
  assert.match(source, /setAttribute\('aria-label','Browse operations for this value'\)/);
  assert.ok((source.match(/syncSelectVisibility\(valueName\)/g) || []).length >= 2, 'valueName syncs on init and option updates');
  assert.ok((source.match(/syncSelectVisibility\(methodList\)/g) || []).length >= 5, 'methodList syncs on init and every option update');
  const valueLine = source.split('\n').find(line => /valueName\.replaceChildren/.test(line));
  assert.ok(valueLine && /syncSelectVisibility\(valueName\)/.test(valueLine), 'valueName visibility updates with its option list');
  for (const line of source.split('\n').filter(line => /methodList\.replaceChildren/.test(line))) {
    assert.match(line, /syncSelectVisibility\(methodList\)/, 'methodList visibility updates with its option list');
  }
});
