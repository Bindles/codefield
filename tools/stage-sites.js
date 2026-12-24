#!/usr/bin/env node
// Copy the browser app into the Sites public folder.
//
// The canonical checkout is the only source. `sites/codefield/public/` is
// generated output: it is rebuilt from `app/`, `src/` and the route catalog on
// every run, so a deploy never carries a stale page or an old hashed bundle.
//
// Usage: node tools/stage-sites.js [--check]

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { routes } from './route-catalog.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(root, 'sites', 'codefield');
const publicDir = path.join(site, 'public');
const sources = ['app', 'src'];
const check = process.argv.includes('--check');
// Local runtimes are a git-ignored developer cache (tools/copy-runtimes.mjs).
// They include a 32 MiB Ruby WASM file, above the Sites 25 MiB per-file cap;
// hosted workers fall back to their CDN runtime when these files are absent.
const skip = ['app/vendor/runtimes'];
const MAX_FILE_BYTES = 25 * 1024 * 1024;
function excluded(rel) {
  const file = rel.split(path.sep).join('/');
  return skip.some((prefix) => file === prefix || file.startsWith(prefix + '/'));
}
function assertSiteSizes(dir) {
  for (const [rel, file] of listFiles(dir)) {
    const size = fs.statSync(file).size;
    if (size > MAX_FILE_BYTES) {
      fail('staged file exceeds the Sites 25 MiB per-file limit: ' + rel + ' (' + size + ' bytes)');
    }
  }
}

function fail(message) {
  console.error('stage-sites: ' + message);
  process.exit(1);
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(path.join(site, file), 'utf8'));
}

for (const dir of sources) {
  if (!fs.existsSync(path.join(root, dir))) fail('missing source folder: ' + dir + '/');
}
for (const file of ['worker.js', 'manifest.json', 'site.json']) {
  if (!fs.existsSync(path.join(site, file))) fail('missing site file: sites/codefield/' + file);
}

const siteInfo = readJson('site.json');
const origin = String(siteInfo.productionUrl || '').replace(/\/+$/, '');
if (!/^https:\/\/[^/]+$/.test(origin)) fail('site.json productionUrl is not an https origin: ' + siteInfo.productionUrl);

// The sitemap follows the route catalog, so a new route cannot be forgotten.
function buildSitemap() {
  const today = new Date().toISOString().slice(0, 10);
  const urls = [origin + '/app/', origin + '/app/blog', origin + '/app/how'];
  for (const route of Object.keys(routes)) {
    if (route === 'index' || route === 'how' || route === 'blog') continue;
    urls.push(origin + '/app/' + route);
  }
  const entries = urls.map((url, index) => {
    const priority = index === 0 ? '1.0' : index <= 2 ? '0.8' : '0.6';
    return '  <url><loc>' + url + '</loc><lastmod>' + today + '</lastmod><priority>' + priority + '</priority></url>';
  });
  return '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    entries.join('\n') + '\n</urlset>\n';
}

function listFiles(dir, base = dir, out = new Map()) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) listFiles(full, base, out);
    else out.set(path.relative(base, full).split(path.sep).join('/'), full);
  }
  return out;
}

function digest(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

if (check) {
  if (!fs.existsSync(publicDir)) fail('public/ is missing; run npm run sites:stage');
  assertSiteSizes(publicDir);

  const expected = new Map();
  for (const dir of sources) {
    for (const [rel, file] of listFiles(path.join(root, dir))) {
      const stagedPath = dir + '/' + rel;
      if (excluded(stagedPath)) continue;
      expected.set(stagedPath, digest(file));
    }
  }
  expected.set('sitemap.xml', crypto.createHash('sha256').update(buildSitemap()).digest('hex'));

  const staged = new Map();
  for (const [rel, file] of listFiles(publicDir)) staged.set(rel, digest(file));

  const missing = [...expected.keys()].filter((file) => !staged.has(file));
  const changed = [...expected.keys()].filter((file) => staged.has(file) && staged.get(file) !== expected.get(file));
  const extra = [...staged.keys()].filter((file) => !expected.has(file));

  if (missing.length || changed.length || extra.length) {
    if (missing.length) console.error('missing: ' + missing.slice(0, 5).join(', ') + (missing.length > 5 ? ' (+' + (missing.length - 5) + ')' : ''));
    if (changed.length) console.error('changed: ' + changed.slice(0, 5).join(', ') + (changed.length > 5 ? ' (+' + (changed.length - 5) + ')' : ''));
    if (extra.length) console.error('stale: ' + extra.slice(0, 5).join(', ') + (extra.length > 5 ? ' (+' + (extra.length - 5) + ')' : ''));
    fail('public/ does not match the checkout; run npm run sites:stage');
  }
  console.log('stage-sites: public/ matches the checkout byte for byte (' + staged.size + ' files)');
  process.exit(0);
}

fs.rmSync(publicDir, { recursive: true, force: true });
fs.mkdirSync(publicDir, { recursive: true });

const report = [];
for (const dir of sources) {
  const to = path.join(publicDir, dir);
  fs.cpSync(path.join(root, dir), to, {
    recursive: true,
    filter: (source) => !excluded(path.relative(root, source))
  });
  report.push(dir + '/ (' + listFiles(to).size + ' files)');
}
fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), buildSitemap());
assertSiteSizes(publicDir);

let bytes = 0;
const staged = listFiles(publicDir);
for (const file of staged.values()) bytes += fs.statSync(file).size;

console.log('stage-sites: rebuilt sites/codefield/public from ' + report.join(' and ') + ', plus sitemap.xml');
console.log('stage-sites: ' + (bytes / 1048576).toFixed(1) + ' MiB · ' + staged.size + ' files');
