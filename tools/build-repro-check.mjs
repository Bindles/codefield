// OPS01: two clean builds must produce the same route assets, every hashed
// reference must resolve on disk, and no stale bundle may stay behind.
//
//   node tools/build-repro-check.mjs
//   node tools/build-repro-check.mjs --base http://127.0.0.1:8765
//
// With --base the check also fetches every route and asset and compares the
// served bytes with the file on disk. Evidence goes to .cache/qa/build-repro.json.

import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync} from 'node:fs';
import {dirname, join, relative} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const app = join(root, 'app');
const baseIndex = process.argv.indexOf('--base');
const base = baseIndex > -1 ? String(process.argv[baseIndex + 1] || '') : '';
const problems = [];
const seen = new Set();

function problem(entry) {
  const key = JSON.stringify(entry);
  if (seen.has(key)) return;
  seen.add(key);
  problems.push(entry);
}

const sha = file => createHash('sha256').update(readFileSync(file)).digest('hex');
const refPattern = /\b(?:src|href)="([^"]+)"/g;

function localRefs(htmlPath) {
  const html = readFileSync(htmlPath, 'utf8');
  const refs = new Set();
  for (const match of html.matchAll(refPattern)) {
    const raw = match[1];
    if (/^(?:[a-z]+:|\/\/|#|data:)/i.test(raw)) continue;
    const clean = raw.split('#')[0].split('?')[0].replace(/^\.\//, '');
    if (clean) refs.add(clean);
  }
  // The responsive split writes its desktop/full stylesheet links from an
  // inline script, so those hashed files are not static href attributes.
  const split = html.match(/data-style-split[\s\S]*?const c=(\{.*?\}),m=matchMedia/);
  if (split) {
    try {
      const config = JSON.parse(split[1]);
      for (const value of [config.desktop, config.full]) {
        const clean = String(value || '').replace(/^\.\//, '');
        if (clean) refs.add(clean);
      }
    } catch {}
  }
  return refs;
}

function routes() {
  return readdirSync(app).filter(name => name.endsWith('.html')).sort();
}

function snapshot() {
  const map = {};
  for (const name of routes()) {
    const page = join(app, name);
    map['app/' + name] = sha(page);
    for (const ref of localRefs(page)) {
      const target = join(app, ref);
      if (!existsSync(target)) {
        // Extensionless links are routes, not files. The server resolves them.
        if (/\.[a-z0-9]{2,5}$/i.test(ref)) problem({kind: 'missing-ref', page: 'app/' + name, ref});
        continue;
      }
      // A link to a folder is navigation, not an asset.
      if (!statSync(target).isFile()) continue;
      map[relative(root, target).replaceAll('\\', '/')] = sha(target);
    }
  }
  return map;
}

function build() {
  execFileSync(process.execPath, [join(root, 'tools', 'build-routes.js')], {cwd: root, stdio: 'pipe'});
}

build();
const first = snapshot();
build();
const second = snapshot();

const keys = new Set([...Object.keys(first), ...Object.keys(second)]);
let stable = true;
for (const key of keys) {
  if (first[key] !== second[key]) {
    stable = false;
    problem({kind: 'unstable-asset', file: key, first: first[key] || 'absent', second: second[key] || 'absent'});
  }
}

const referenced = new Set(Object.keys(second).map(path => path.replace(/^app\//, '')));
for (const name of readdirSync(app)) {
  if (/^route-.*\.(?:bundle\.js|css)$/.test(name) && !referenced.has(name)) {
    problem({kind: 'stale-asset', file: 'app/' + name});
  }
}

let served = 0;
if (base) {
  const origin = base.replace(/\/$/, '');
  for (const [path, expected] of Object.entries(second)) {
    const url = origin + '/' + path;
    let response;
    try {
      response = await fetch(url);
    } catch (error) {
      problem({kind: 'serve-failed', url, message: error.message});
      continue;
    }
    if (!response.ok) {
      problem({kind: 'serve-status', url, status: response.status});
      continue;
    }
    const body = Buffer.from(await response.arrayBuffer());
    if (createHash('sha256').update(body).digest('hex') !== expected) {
      problem({kind: 'serve-bytes', url});
      continue;
    }
    served += 1;
  }
}

const routeCount = routes().length;
const assetCount = Object.keys(second).length;
mkdirSync(join(root, '.cache', 'qa'), {recursive: true});
writeFileSync(join(root, '.cache', 'qa', 'build-repro.json'), JSON.stringify({
  routes: routeCount,
  files: assetCount,
  stable,
  served,
  base: base || null,
  problems
}, null, 2) + '\n');

console.log(`${routeCount} routes, ${assetCount} files, two builds ${stable ? 'identical' : 'differ'}`);
if (base) console.log(`Served ${served}/${assetCount} files from ${base}`);
if (problems.length) {
  console.error('Problems:');
  for (const entry of problems) console.error('  ' + JSON.stringify(entry));
  process.exit(1);
}
console.log('Build is reproducible: two clean builds match, every hashed asset resolves, and no stale bundle remains.');
