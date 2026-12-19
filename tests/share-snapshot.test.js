import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {
  EMBED_THEMES,
  MAX_EMBED_HEIGHT,
  MAX_PAYLOAD_CHARS,
  MIN_EMBED_HEIGHT,
  SNAPSHOT_HEIGHT_MESSAGE,
  SNAPSHOT_VERSION,
  clampSnapshotHeight,
  cleanSnapshot,
  decodeSnapshot,
  embedSnippet,
  embedUrl,
  encodeSnapshot,
  normalizeEmbedTheme,
  readSnapshotHeightMessage,
  snapshotHeightMessage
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
  assert.match(html, /data-theme="dark"/);
  assert.match(html, /data-height="fixed"/);
  assert.match(html, /codefield:snapshot-height/);
  assert.match(html, /previousElementSibling/);
  assert.match(embedSnippet('https://example.com/x#p', {height: 10}), /height="240"/);
  assert.match(embedUrl('https://example.com/x#p'), /\?embed=1#p$/);
});

test('embed theme is validated and carried in the URL and iframe', () => {
  assert.deepEqual(EMBED_THEMES, ['dark', 'light', 'auto']);
  assert.equal(normalizeEmbedTheme('LIGHT'), 'light');
  assert.equal(normalizeEmbedTheme('auto'), 'auto');
  assert.equal(normalizeEmbedTheme('neon'), 'dark');
  assert.equal(normalizeEmbedTheme('', 'light'), 'light');

  const base = 'https://example.com/app/snapshot.html#abc';
  assert.equal(embedUrl(base), 'https://example.com/app/snapshot.html?embed=1#abc');
  assert.equal(embedUrl(base, {theme: 'light'}), 'https://example.com/app/snapshot.html?embed=1&theme=light#abc');
  assert.equal(embedUrl(base, {theme: 'auto'}), 'https://example.com/app/snapshot.html?embed=1&theme=auto#abc');
  assert.equal(embedUrl('https://example.com/app/snapshot.html?theme=light#abc', {theme: 'dark'}), 'https://example.com/app/snapshot.html?embed=1#abc');

  const light = embedSnippet(base, {theme: 'light'});
  assert.match(light, /src="https:\/\/example\.com\/app\/snapshot\.html\?embed=1&amp;theme=light#abc"/);
  assert.match(light, /data-theme="light"/);
  assert.match(light, /data-height="fixed"/);

  const auto = embedSnippet(base, {theme: 'auto', height: 'auto'});
  assert.match(auto, /theme=auto/);
  assert.match(auto, /data-theme="auto"/);
  assert.match(auto, /data-height="auto"/);
  assert.match(auto, /height="420"/);
  assert.match(auto, /height:420px/);
  assert.match(auto, /f\.style\.height=h\+"px"/);
});

test('the host listener resizes an auto-height iframe and ignores other messages', () => {
  const snippet = embedSnippet('https://example.com/x#p', {height: 'auto'});
  const script = snippet.match(/<script>([\s\S]*)<\/script>/)[1];
  const listeners = [];
  const frame = {tagName: 'IFRAME', dataset: {height: 'auto'}, style: {}, contentWindow: {}};
  const sandbox = {
    document: {currentScript: {previousElementSibling: frame}},
    window: {addEventListener: (type, fn) => { if (type === 'message') listeners.push(fn); }},
    isFinite,
    Math,
    Number
  };
  vm.runInNewContext(script, sandbox);
  assert.equal(listeners.length, 1);
  listeners[0]({source: {}, data: {type: SNAPSHOT_HEIGHT_MESSAGE, height: 640}});
  assert.equal(frame.style.height, undefined);
  listeners[0]({source: frame.contentWindow, data: {type: SNAPSHOT_HEIGHT_MESSAGE, height: 640.4}});
  assert.equal(frame.style.height, '640px');
  assert.equal(frame.dataset.reportedHeight, '640');
  listeners[0]({source: frame.contentWindow, data: {type: SNAPSHOT_HEIGHT_MESSAGE, height: 99999}});
  assert.equal(frame.style.height, '4000px');
  frame.dataset.height = 'fixed';
  listeners[0]({source: frame.contentWindow, data: {type: SNAPSHOT_HEIGHT_MESSAGE, height: 300}});
  assert.equal(frame.style.height, '4000px');
  assert.equal(frame.dataset.reportedHeight, '300');
});

test('height messages are typed, clamped and safe to read', () => {
  assert.equal(SNAPSHOT_HEIGHT_MESSAGE, 'codefield:snapshot-height');
  assert.equal(clampSnapshotHeight(333.4), 333);
  assert.equal(clampSnapshotHeight(10), MIN_EMBED_HEIGHT);
  assert.equal(clampSnapshotHeight(99999), MAX_EMBED_HEIGHT);
  assert.equal(clampSnapshotHeight('nope'), null);
  assert.equal(clampSnapshotHeight(0), null);
  assert.deepEqual(snapshotHeightMessage(512.2), {type: SNAPSHOT_HEIGHT_MESSAGE, height: 512});
  assert.equal(snapshotHeightMessage(-1), null);
  assert.equal(readSnapshotHeightMessage({type: SNAPSHOT_HEIGHT_MESSAGE, height: 640}), 640);
  assert.equal(readSnapshotHeightMessage({type: SNAPSHOT_HEIGHT_MESSAGE, height: 5}), MIN_EMBED_HEIGHT);
  assert.equal(readSnapshotHeightMessage({type: 'other', height: 640}), null);
  assert.equal(readSnapshotHeightMessage(null), null);
  assert.equal(readSnapshotHeightMessage({type: SNAPSHOT_HEIGHT_MESSAGE, height: 'bad'}), null);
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
