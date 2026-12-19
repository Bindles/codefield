import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_MAX_TEXT_CHARS,
  REFERENCE_CACHE_KEY,
  REFERENCE_CACHE_VERSION,
  STALE_AFTER_MS,
  createReferenceCache,
  freshnessFor,
  normalizeReferenceUrl,
  readableTextFromDocument,
  snapshotDocumentHtml,
  textBytes
} from '../app/reference-cache.js';

function memoryStorage() {
  const map = new Map();
  return {
    map,
    getItem(key) { return map.has(key) ? map.get(key) : null; },
    setItem(key, value) { map.set(key, String(value)); },
    removeItem(key) { map.delete(key); }
  };
}

function fakeElement(text, selectors = '') {
  return {
    textContent: text,
    innerText: text,
    closest(query) {
      if (!query) return null;
      return query.split(',').some(part => part.trim() === selectors) ? {tagName: selectors} : null;
    }
  };
}

function fakeDocument(nodes, bodyText = '') {
  return {
    body: {
      textContent: bodyText,
      innerText: bodyText,
      querySelectorAll() { return nodes; }
    }
  };
}

test('normalizeReferenceUrl removes hashes and resolves relative paths', () => {
  assert.equal(normalizeReferenceUrl(' https://docs.python.org/3/library/stdtypes.html#str.strip '), 'https://docs.python.org/3/library/stdtypes.html');
  assert.equal(normalizeReferenceUrl(''), '');
  assert.equal(normalizeReferenceUrl('/app/language-reference.html#method'), new URL('/app/language-reference.html', globalThis.location?.href || 'https://codefield.local/').href);
  assert.equal(normalizeReferenceUrl(null), '');
});

test('reference cache saves metadata and bounds stored text', () => {
  const storage = memoryStorage();
  let clock = Date.parse('2026-12-17T12:00:00Z');
  const cache = createReferenceCache({storage, now: () => clock, maxTextChars: 200});
  const long = 'x'.repeat(500);
  const saved = cache.save({
    url: 'https://docs.ruby-lang.org/en/master/String.html#top',
    language: 'ruby',
    title: 'class String',
    text: long,
    version: 'Ruby 4.0'
  });
  assert.ok(saved);
  assert.equal(saved.url, 'https://docs.ruby-lang.org/en/master/String.html');
  assert.equal(saved.referenceVersion, 'Ruby 4.0');
  assert.equal(saved.text.length, 200);
  assert.ok(saved.text.endsWith('…'));
  assert.equal(saved.bytes, textBytes(saved.text));
  assert.equal(saved.viewedAt, '2026-12-17T12:00:00.000Z');
  assert.equal(saved.freshness.label, 'viewed just now');
  const stored = JSON.parse(storage.getItem(REFERENCE_CACHE_KEY));
  assert.equal(stored.version, REFERENCE_CACHE_VERSION);
  assert.ok(stored.entries[saved.url]);
  const loaded = cache.load('https://docs.ruby-lang.org/en/master/String.html');
  assert.equal(loaded.title, 'class String');
  assert.equal(loaded.text.length, 200);
  assert.equal(loaded.language, 'ruby');
  assert.equal(loaded.referenceVersion, 'Ruby 4.0');
  assert.equal(cache.size, 1);
});

test('reference cache evicts the oldest entries and accepts newer views', () => {
  const storage = memoryStorage();
  let clock = 1000;
  const cache = createReferenceCache({storage, now: () => clock, maxEntries: 2});
  cache.save({url: 'https://example.test/a', title: 'A', text: 'Alpha', version: 'v1'});
  clock = 2000;
  cache.save({url: 'https://example.test/b', title: 'B', text: 'Beta', version: 'v1'});
  clock = 3000;
  cache.save({url: 'https://example.test/c', title: 'C', text: 'Gamma', version: 'v1'});
  assert.equal(cache.load('https://example.test/a'), null);
  assert.equal(cache.load('https://example.test/b').title, 'B');
  assert.equal(cache.load('https://example.test/c').title, 'C');
  clock = 4000;
  cache.save({url: 'https://example.test/b', title: 'B updated', text: 'Beta 2', version: 'v2'});
  assert.equal(cache.list()[0].title, 'B updated');
  assert.equal(cache.size, 2);
  assert.equal(cache.remove('https://example.test/b'), true);
  assert.equal(cache.remove('https://example.test/b'), false);
  assert.equal(cache.size, 1);
  cache.clear();
  assert.equal(cache.size, 0);
  assert.equal(storage.getItem(REFERENCE_CACHE_KEY), null);
});

test('reference cache survives damaged storage and quota errors', () => {
  const damaged = memoryStorage();
  damaged.setItem(REFERENCE_CACHE_KEY, '{not json');
  const cache = createReferenceCache({storage: damaged});
  assert.equal(cache.load('https://example.test/a'), null);

  const failing = {
    getItem() { return null; },
    setItem() { throw new Error('QuotaExceededError'); },
    removeItem() {}
  };
  const memoryOnly = createReferenceCache({storage: failing});
  const saved = memoryOnly.save({url: 'https://example.test/a', title: 'A', text: 'Alpha'});
  assert.equal(saved.title, 'A');
  assert.equal(memoryOnly.load('https://example.test/a').text, 'Alpha');
  assert.equal(memoryOnly.list().length, 1);
});

test('freshnessFor describes age and marks stale snapshots', () => {
  const now = Date.parse('2026-12-17T12:00:00Z');
  const base = {viewedAt: new Date(now - 30 * 1000).toISOString()};
  assert.equal(freshnessFor(base, {now}).label, 'viewed just now');
  assert.equal(freshnessFor({viewedAt: new Date(now - 5 * 60000).toISOString()}, {now}).label, 'viewed 5 minutes ago');
  assert.equal(freshnessFor({viewedAt: new Date(now - 3 * 3600000).toISOString()}, {now}).label, 'viewed 3 hours ago');
  assert.equal(freshnessFor({viewedAt: new Date(now - 2 * 86400000).toISOString()}, {now}).label, 'viewed 2 days ago');
  const stale = freshnessFor({viewedAt: new Date(now - STALE_AFTER_MS - 86400000).toISOString()}, {now});
  assert.equal(stale.stale, true);
  assert.match(stale.staleLabel, /^stale · viewed 8 days ago$/);
  const future = freshnessFor({viewedAt: new Date(now + 999999).toISOString()}, {now});
  assert.equal(future.ageMs, 0);
  assert.equal(future.label, 'viewed just now');
});

test('readableTextFromDocument skips scripts, navigation and duplicate text', () => {
  const nodes = [
    fakeElement('String'),
    fakeElement('hidden script text', 'script'),
    fakeElement('String'),
    fakeElement('Returns a new string.', 'p'),
    fakeElement('Open original', 'footer')
  ];
  const text = readableTextFromDocument(fakeDocument(nodes), {maxChars: 200});
  assert.equal(text, 'String\nReturns a new string.');
  assert.equal(readableTextFromDocument(fakeDocument([], 'Fallback body text')), 'Fallback body text');
  assert.equal(readableTextFromDocument(null), '');
  const long = readableTextFromDocument(fakeDocument([fakeElement('a'.repeat(500))]), {maxChars: 220});
  assert.equal(long.length, 220);
  assert.ok(long.endsWith('…'));
  assert.ok(DEFAULT_MAX_TEXT_CHARS >= 200);
});

test('snapshotDocumentHtml escapes content and marks the saved version and freshness', () => {
  const entry = {
    url: 'https://example.test/page?a=1&b=2',
    title: '<img src=x onerror=alert(1)>',
    text: '<script>alert(1)</script> & "quoted"',
    referenceVersion: 'Ruby 4.0'
  };
  const html = snapshotDocumentHtml(entry, {freshness: {label: 'viewed 2 hours ago', staleLabel: 'stale · viewed 8 days ago', stale: true}});
  assert.match(html, /data-offline-snapshot="1"/);
  assert.match(html, /Ruby 4\.0/);
  assert.match(html, /stale · viewed 8 days ago/);
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt; &amp; &quot;quoted&quot;/);
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /Open the original/);
  assert.match(html, /https:\/\/example\.test\/page\?a=1&amp;b=2/);
});
