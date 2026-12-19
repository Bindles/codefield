import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import { createServer as createNetServer } from 'node:net';
import { readdir, readFile } from 'node:fs/promises';
import { request as httpRequest } from 'node:http';
import { brotliDecompressSync, gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const appDirectory = join(root, 'app');
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function freePort() {
  return new Promise((resolve, reject) => {
    const socket = createNetServer();
    socket.once('error', reject);
    socket.listen(0, '127.0.0.1', () => {
      const { port } = socket.address();
      socket.close(error => error ? reject(error) : resolve(port));
    });
  });
}

function request(port, path, headers = {}) {
  return new Promise((resolve, reject) => {
    const outgoing = httpRequest({ host: '127.0.0.1', port, path, headers }, response => {
      const chunks = [];
      response.on('data', chunk => chunks.push(chunk));
      response.on('end', () => resolve({
        status: response.statusCode,
        headers: response.headers,
        body: Buffer.concat(chunks)
      }));
    });
    outgoing.on('error', reject);
    outgoing.end();
  });
}

async function waitForServer(port) {
  const started = Date.now();
  while (Date.now() - started < 8000) {
    try {
      const response = await request(port, '/app/');
      if (response.status === 200) return;
    } catch {}
    await sleep(80);
  }
  throw Error('Server did not start');
}

test('server reuses precompressed immutable bodies and revalidates them safely', { timeout: 20000 }, async () => {
  const candidates = (await readdir(appDirectory))
    .filter(name => /^route-(?:index|chunk-[A-Z0-9]+)\.[A-Z0-9]+\.(?:bundle\.)?(?:js|css)$/.test(name))
    .sort();
  assert.ok(candidates.length, 'need a built immutable route asset');
  const asset = candidates[0];
  const original = await readFile(join(appDirectory, asset));
  const port = await freePort();
  const child = spawn(process.execPath, ['server.js'], {
    cwd: root,
    env: { ...process.env, CODEFIELD_PORT: String(port), PORT: '' },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true
  });
  try {
    await waitForServer(port);
    const path = '/app/' + asset;

    const first = await request(port, path, { 'accept-encoding': 'br' });
    assert.equal(first.status, 200);
    assert.equal(first.headers['content-encoding'], 'br');
    assert.match(first.headers['cache-control'], /immutable/);
    assert.ok(first.headers.etag);
    assert.deepEqual(brotliDecompressSync(first.body), original);

    const second = await request(port, path, { 'accept-encoding': 'br' });
    assert.equal(second.status, 200);
    assert.deepEqual(brotliDecompressSync(second.body), original);

    const notModified = await request(port, path, { 'accept-encoding': 'br', 'if-none-match': first.headers.etag });
    assert.equal(notModified.status, 304);
    assert.equal(notModified.body.length, 0);

    const listForm = await request(port, path, { 'accept-encoding': 'br', 'if-none-match': `"stale", ${first.headers.etag}` });
    assert.equal(listForm.status, 304);

    const gzipped = await request(port, path, { 'accept-encoding': 'gzip' });
    assert.equal(gzipped.status, 200);
    assert.equal(gzipped.headers['content-encoding'], 'gzip');
    assert.deepEqual(gunzipSync(gzipped.body), original);

    const refused = await request(port, path, { 'accept-encoding': 'br;q=0, gzip' });
    assert.equal(refused.status, 200);
    assert.equal(refused.headers['content-encoding'], 'gzip');

    const icon = await request(port, '/favicon.ico');
    assert.equal(icon.status, 200);
    assert.ok(icon.headers.etag);
    const iconAgain = await request(port, '/favicon.ico', { 'if-none-match': icon.headers.etag });
    assert.equal(iconAgain.status, 304);
  } finally {
    if (process.platform === 'win32') {
      await new Promise(resolve => execFile('taskkill', ['/pid', String(child.pid), '/T', '/F'], () => resolve()));
    } else {
      child.kill();
    }
  }
});

test('server exposes no-store build version, revalidates HTML and marks missing chunks recoverable', { timeout: 20000 }, async () => {
  const port = await freePort();
  const child = spawn(process.execPath, ['server.js'], {
    cwd: root,
    env: { ...process.env, CODEFIELD_PORT: String(port), PORT: '' },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true
  });
  try {
    await waitForServer(port);

    const version = await request(port, '/api/build/version');
    assert.equal(version.status, 200);
    assert.match(version.headers['cache-control'], /no-store/);
    const manifest = JSON.parse(version.body.toString('utf8'));
    assert.equal(manifest.version, 1);
    assert.equal(typeof manifest.buildId, 'string');
    assert.ok(Array.isArray(manifest.assets));
    assert.ok(manifest.routeBundles && typeof manifest.routeBundles === 'object');

    const html = await request(port, '/app/');
    assert.equal(html.status, 200);
    assert.match(html.headers['cache-control'], /no-cache/);
    assert.match(html.headers['cache-control'], /must-revalidate/);

    const missing = await request(port, '/app/route-chunk-ZZZZZZZZZZ.js');
    assert.equal(missing.status, 404);
    assert.equal(missing.headers['x-codefield-asset-missing'], '1');
    assert.match(missing.headers['cache-control'], /no-store/);
    const payload = JSON.parse(missing.body.toString('utf8'));
    assert.equal(payload.error, 'asset-missing');
    assert.equal(payload.recoverable, true);
  } finally {
    if (process.platform === 'win32') {
      await new Promise(resolve => execFile('taskkill', ['/pid', String(child.pid), '/T', '/F'], () => resolve()));
    } else {
      child.kill();
    }
  }
});
