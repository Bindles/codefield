import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_PAYLOAD_CHARS,
  SNAPSHOT_VERSION,
  cleanSnapshot,
  decodeSnapshot,
  embedSnippet,
  embedUrl,
  encodeSnapshot
} from '../app/share-snapshot.js';

const sample = {
  v: SNAPSHOT_VERSION,
  language: 'ruby',
  code: 'def total(nums)\n  nums.sum\nend\n\nputs total([1, 2, 3])\n',
  step: {index: 3, total: 12, line: 2},
  at: '2026-12-14T20:00:00.000Z'
};

test('a compressed snapshot round-trips', async () => {
  const payload = await encodeSnapshot(sample);
  assert.match(payload, /^d[A-Za-z0-9_-]+$/);
  assert.deepEqual(await decodeSnapshot(payload), sample);
});

test('a plain snapshot round-trips and starts with p', async () => {
  const payload = await encodeSnapshot(sample, {compress: false});
  assert.match(payload, /^p[A-Za-z0-9_-]+$/);
  assert.deepEqual(await decodeSnapshot('#' + payload), sample);
});

test('unicode and HTML text survive unchanged', async () => {
  const value = {...sample, code: 'puts "<b>你好</b>"\n# ❤ 3 < 4'};
  const payload = await encodeSnapshot(value);
  const back = await decodeSnapshot(payload);
  assert.equal(back.code, value.code);
  assert.equal(back.code.includes('<b>'), true);
});

test('an unknown version is rejected', async () => {
  const payload = await encodeSnapshot({...sample, v: 99}, {compress: false}).catch(() => null);
  assert.equal(payload, null);
  assert.throws(() => cleanSnapshot({...sample, v: 2}), /version/);
});

test('a missing language or code is rejected', async () => {
  await assert.rejects(encodeSnapshot({...sample, language: ''}), /language/);
  await assert.rejects(encodeSnapshot({...sample, code: 42}), /no code/);
});

test('an oversized snapshot is rejected', async () => {
  const code = 'x'.repeat(MAX_PAYLOAD_CHARS + 1);
  await assert.rejects(encodeSnapshot({...sample, code}), /too large/);
});

test('malformed payloads are rejected', async () => {
  await assert.rejects(decodeSnapshot(''), /empty/);
  await assert.rejects(decodeSnapshot('x123'), /not valid/);
  await assert.rejects(decodeSnapshot('p!!!!'), /not valid/);
  await assert.rejects(decodeSnapshot('dAAAA'), /could not be opened/);
  await assert.rejects(decodeSnapshot('p' + 'A'.repeat(MAX_PAYLOAD_CHARS)), /too large/);
});

test('an embed URL keeps the payload and turns on the read-only layout', () => {
  assert.equal(embedUrl('https://example.com/app/snapshot.html#abc'), 'https://example.com/app/snapshot.html?embed=1#abc');
  assert.equal(embedUrl('https://example.com/app/snapshot.html?embed=1#abc'), 'https://example.com/app/snapshot.html?embed=1#abc');
  assert.equal(embedUrl('https://example.com/app/snapshot.html?x=1#abc'), 'https://example.com/app/snapshot.html?x=1&embed=1#abc');
});

test('the iframe snippet is escaped, labelled and sized', () => {
  const html = embedSnippet('https://example.com/app/snapshot.html#abc', {title: 'A "quoted" <title>', height: 9999});
  assert.match(html, /^<iframe /);
  assert.match(html, /src="https:\/\/example\.com\/app\/snapshot\.html\?embed=1#abc"/);
  assert.match(html, /title="A &quot;quoted&quot; &lt;title&gt;"/);
  assert.match(html, /height="1200"/);
  assert.match(html, /loading="lazy"/);
  assert.match(embedSnippet('https://example.com/x#p', {height: 10}), /height="240"/);
  assert.match(embedUrl('https://example.com/x#p'), /\?embed=1#p$/);
});

test('a compressed payload that expands past the cap is rejected', async () => {
  const big = new Uint8Array(300 * 1024).fill(65);
  const stream = new Blob([big]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  const packed = new Uint8Array(await new Response(stream).arrayBuffer());
  const payload = 'd' + Buffer.from(packed).toString('base64url');
  await assert.rejects(decodeSnapshot(payload), /size limit/);
});

test('a step is normalised or dropped', () => {
  assert.deepEqual(cleanSnapshot({...sample, step: {index: -1}}).step, null);
  assert.deepEqual(cleanSnapshot({...sample, step: {index: 2, total: 0, line: 0}}).step, {index: 2, total: null, line: null});
  assert.deepEqual(cleanSnapshot({...sample, step: null}).step, null);
});
