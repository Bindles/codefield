#!/usr/bin/env node
// Run sites/codefield/worker.js against the staged public folder.
//
// This is a local stand-in for the Workers runtime. It checks the parts the
// Worker adds on top of static assets: redirects, crawl files, headers and
// cache rules. It also checks the one thing static hosting will not tell you:
// that no asset shadows a Worker route. Run it after `npm run sites:stage`.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { routes } from './route-catalog.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(root, 'sites', 'codefield');
const publicDir = path.join(site, 'public');

const siteInfo = JSON.parse(fs.readFileSync(path.join(site, 'site.json'), 'utf8'));
const origin = String(siteInfo.productionUrl).replace(/\/+$/, '');
const preview = String(siteInfo.previewUrl).replace(/\/+$/, '');

const { default: worker } = await import(pathToFileURL(path.join(site, 'worker.js')).href);

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2'
};

function assetFetch(request) {
  const url = new URL(request.url);
  let rel = decodeURIComponent(url.pathname).replace(/^\//, '');
  if (rel === '' || rel.endsWith('/')) rel += 'index.html';
  const file = path.join(publicDir, rel);
  if (!file.startsWith(publicDir) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    return new Response('Not found', { status: 404 });
  }
  const type = TYPES[path.extname(file)] || 'application/octet-stream';
  return new Response(fs.readFileSync(file), { headers: { 'Content-Type': type } });
}

const failures = [];
let checks = 0;

async function call(url, host = origin) {
  const request = new Request(new URL(url, host));
  return worker.fetch(request, { ASSETS: { fetch: assetFetch } });
}

function expect(label, actual, wanted) {
  checks += 1;
  if (actual !== wanted) failures.push(label + ': got ' + actual + ', want ' + wanted);
}

async function status(url, wanted, host) {
  const response = await call(url, host);
  expect(url + ' status', response.status, wanted);
  return response;
}

// Static assets are served before the Worker. A root index.html would answer
// `/` itself and hide the Worker's redirect, so it must never be staged.
expect('root index.html is not staged', fs.existsSync(path.join(publicDir, 'index.html')), false);

// Redirects.
for (const from of ['/', '/app', '/app/index.html']) {
  const response = await status(from, 308);
  expect(from + ' location', response.headers.get('location'), origin + '/app/');
}
for (const from of ['/app/book-studio.html', '/app/ui-history.html']) {
  const response = await status(from, 308);
  expect(from + ' location', response.headers.get('location'), origin + from.replace(/\.html$/, ''));
}

// Home page and headers.
const home = await status('/app/', 200);
expect('/app/ nosniff', home.headers.get('x-content-type-options'), 'nosniff');
expect('/app/ frame', home.headers.get('x-frame-options'), 'SAMEORIGIN');
expect('/app/ hsts', home.headers.get('strict-transport-security'), 'max-age=31536000');
expect('/app/ robots', home.headers.get('x-robots-tag'), 'index, follow');
expect('/app/ cache', home.headers.get('cache-control'), 'public, max-age=0, must-revalidate');
const html = await home.text();
expect('/app/ has app shell', /<title>Codefield/.test(html), true);
expect('/app/ canonical host', html.includes(origin + '/app/'), true);

// Hashed bundles are immutable.
const bundle = html.match(/route-index\.[A-Z0-9]+\.bundle\.js/);
if (!bundle) failures.push('no hashed bundle in /app/ HTML');
else {
  checks += 1;
  const response = await call('/app/' + bundle[0]);
  expect('bundle status', response.status, 200);
  expect('bundle cache', response.headers.get('cache-control'), 'public, max-age=31536000, immutable');
}

// Screenshots get a day. Use the newest capture that is actually staged.
const captureRoot = path.join(publicDir, 'app', 'ui-history');
const days = fs.existsSync(captureRoot) ? fs.readdirSync(captureRoot).filter((day) => /^\d{4}-\d{2}-\d{2}$/.test(day)).sort() : [];
if (!days.length) failures.push('no UI history captures are staged');
else {
  checks += 1;
  const day = days[days.length - 1];
  const shot = fs.readdirSync(path.join(captureRoot, day)).find((file) => file.endsWith('.png'));
  if (!shot) failures.push('no screenshot in ui-history/' + day);
  else {
    const response = await call('/app/ui-history/' + day + '/' + shot);
    expect('screenshot status', response.status, 200);
    expect('screenshot cache', response.headers.get('cache-control'), 'public, max-age=86400, stale-while-revalidate=604800');
  }
}

// Crawl files. robots comes from the Worker; sitemap is a staged asset.
const robots = await status('/robots.txt', 200);
const robotsBody = await robots.text();
expect('robots allows', robotsBody.includes('Allow: /'), true);
expect('robots sitemap', robotsBody.includes(origin + '/sitemap.xml'), true);

const sitemapPath = path.join(publicDir, 'sitemap.xml');
checks += 1;
if (!fs.existsSync(sitemapPath)) failures.push('sitemap.xml is not staged');
else {
  checks += 1;
  const sitemap = fs.readFileSync(sitemapPath, 'utf8');
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  const expected = [origin + '/app/', origin + '/app/blog', origin + '/app/how'].concat(
    Object.keys(routes).filter((route) => route !== 'index' && route !== 'how' && route !== 'blog').map((route) => origin + '/app/' + route)
  );
  expect('sitemap entries', locs.length, expected.length);
  expect('sitemap routes', locs.sort().join('\n'), expected.sort().join('\n'));
}

const health = await status('/healthz', 200);
expect('health body', (await health.json()).ok, true);

// Preview host: no indexing, but the app still serves.
const previewRobots = await call('/robots.txt', preview);
expect('preview robots', (await previewRobots.text()).includes('Disallow: /'), true);
const previewHome = await call('/app/', preview);
expect('preview noindex', previewHome.headers.get('x-robots-tag'), 'noindex, nofollow');
const previewRedirect = await call('/', preview);
expect('preview redirect', previewRedirect.headers.get('location'), preview + '/app/');

if (failures.length) {
  console.error('worker-check: ' + failures.length + ' of ' + checks + ' checks failed');
  for (const failure of failures) console.error('  - ' + failure);
  process.exit(1);
}

console.log('worker-check: ' + checks + ' checks passed against sites/codefield/public');
