// SEC04: confirm exports, diagnostic bundles, logs and opt-in measurements
// omit keys, source and personal paths by default.
//
// Run: node tools/sensitive-data-check.mjs [http://127.0.0.1:8765]
// Evidence: .cache/security/sensitive-data.json

import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { buildDiagnosticBundle, formatDiagnosticText } from '../app/diagnostics.js';
import { redactSensitiveText } from '../app/redact.js';
import { buildBackup } from '../app/backup.js';

const BASE = (process.argv[2] || process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const OUT = '.cache/security/sensitive-data.json';
const FAKE_KEY = 'AIzaSyA1234567890abcdefghijklmnop';
const FAKE_OPENAI = 'sk-proj-abcdefghijklmnopqrstuvwxyz123456';
const checks = [];

function check(ok, label, detail = '') {
  checks.push({ ok: Boolean(ok), label, detail: String(detail ?? '') });
  console.log((ok ? '  ok   ' : '  FAIL ') + label + (detail ? ' · ' + detail : ''));
  return Boolean(ok);
}

function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: key => data.delete(key),
    get length() { return data.size; },
    key: index => [...data.keys()][index] ?? null
  };
}

async function shippedFiles(folder, pattern) {
  const out = [];
  async function walk(dir) {
    let entries = [];
    try { entries = await readdir(dir, { withFileTypes: true }); } catch { return; }
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (['vendor', 'ui-history', 'images', 'roadmap'].includes(entry.name)) continue;
        await walk(full);
      } else if (pattern.test(entry.name)) out.push(full.replaceAll('\\', '/'));
    }
  }
  await walk(folder);
  return out;
}

// 1. Redaction basics.
{
  const text = 'key ' + FAKE_KEY + ' token ' + FAKE_OPENAI + ' user ada.lovelace@example.com at C:\\Users\\Ada\\work\\main.py';
  const clean = redactSensitiveText(text);
  check(!/AIzaSy|sk-proj-|example\.com|Users|Ada/.test(clean), 'redactSensitiveText masks keys, email and home path', clean);
  check(redactSensitiveText('main.rs:3:5: error: boom') === 'main.rs:3:5: error: boom', 'ordinary compiler text is unchanged');
}

// 2. Diagnostic bundle defaults.
{
  const bundle = buildDiagnosticBundle({
    app: { version: '0.6.2-alpha', route: '/app/projects.html?token=query-secret', language: 'python' },
    error: { name: 'Error', message: 'Save failed for ada.lovelace@example.com at C:\\Users\\Ada\\notes.py with ' + FAKE_KEY, stack: 'Error\n    at run (C:\\Users\\Ada\\app\\projects.js:10:5)' },
    storage: { files: 2, folders: 1, bytes: 100, names: ['private.py'], code: 'print(1)' },
    source: 'SECRET_SOURCE_MARKER',
    steps: ['Opened C:\\Users\\Ada\\notes.py'],
    apiKey: FAKE_KEY
  }, { now: new Date('2026-12-17T00:00:00.000Z') });
  const text = formatDiagnosticText(bundle);
  check(!/AIzaSy|Ada|private\.py|SECRET_SOURCE_MARKER|query-secret|example\.com/.test(text),
    'diagnostic bundle omits source listings, keys, email and home paths by default');
  check(/<home>\\notes\.py/.test(bundle.error.message), 'the home path in an error is masked', bundle.error.message);
  check(bundle.app.route === '/app/projects.html', 'route drops query values', bundle.app.route);
  check(bundle.source === undefined && bundle.apiKey === undefined, 'unknown fields and source are not copied');
  check(JSON.stringify(bundle.storage) === JSON.stringify({ files: 2, folders: 1, bytes: 100 }), 'storage keeps counts only', JSON.stringify(bundle.storage));
  const withSource = buildDiagnosticBundle({ app: { language: 'python' }, source: 'key = "' + FAKE_KEY + '"' }, { includeSource: true });
  check(withSource.source && /<key>/.test(withSource.source.text) && !/AIzaSy/.test(withSource.source.text),
    'opt-in source is included only when asked and stays redacted');
}

// 3. Backup export omits keys and sessions.
{
  const storage = memoryStorage({
    'codefield.workspace.library.v2': JSON.stringify({ version: 2, entries: [], updatedAt: '2026-12-17T00:00:00.000Z' }),
    'codefield.ai.settings.v1': JSON.stringify({ provider: 'gemini', apiKey: FAKE_KEY }),
    'codefield.ai.connection': JSON.stringify({ apiKey: FAKE_OPENAI }),
    'codefield.session.token': 'session-secret',
    'codefield.account.password': 'hunter2',
    'codefield.display.remote': 'remote-secret',
    'other.app.setting': 'unrelated'
  });
  const backup = buildBackup(storage);
  const text = JSON.stringify(backup);
  check(!/AIzaSy|sk-proj-|session-secret|hunter2|remote-secret|unrelated/.test(text), 'backup export omits keys, sessions and unrelated keys');
  check(Object.hasOwn(backup.entries, 'codefield.workspace.library.v2'), 'backup export keeps the learner library');
  check(backup.excluded.some(line => /IndexedDB/.test(line)), 'backup export lists excluded IndexedDB data');
}

// 4. Live server: execution output and error messages carry no personal path.
{
  let capabilities = null;
  try {
    const response = await fetch(BASE + '/api/execution/capabilities');
    capabilities = response.ok ? await response.json() : null;
  } catch {}
  if (!capabilities) {
    check(false, 'local server answers /api/execution/capabilities', BASE);
  } else {
    const languages = (capabilities.providers || []).map(item => item.language);
    if (languages.includes('go')) {
      const response = await fetch(BASE + '/api/execution/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language: 'go', code: 'package main\nfunc main(){ panic("boom") }' })
      });
      const result = await response.json();
      const text = JSON.stringify(result);
      check(response.status === 200 && /<work>\/main\.go/.test(result.stderr || ''),
        'a Go panic through the API shows <work>/main.go, not the cache path', (result.stderr || '').split('\n').slice(0, 4).join(' | '));
      check(!/Users|AppData|\.cache|codefield-exec|build-[A-Za-z0-9]+/i.test(text),
        'the execution response carries no home, project cache or temp path');
    } else {
      check(true, 'Go is not offered on this machine; execution path scrub covered by unit tests (skipped live run)');
    }
    const bad = await fetch(BASE + '/api/execution/run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ language: 'not-a-language', code: 'x' })
    });
    const badText = await bad.text();
    check(bad.status === 400 && !/Users|AppData|\.cache/i.test(badText), 'an invalid execution request returns a clean error', badText.slice(0, 80));
  }
}

// 5. Static checks: no raw error logs; no analytics or beacon in shipped app code.
{
  const root = process.cwd();
  const serverFiles = (await readdir(path.join(root, 'server')))
    .filter(name => name.endsWith('.js')).map(name => 'server/' + name);
  serverFiles.push('server.js');
  const rawLogs = [];
  const missingRedact = [];
  for (const file of serverFiles) {
    const text = await readFile(path.join(root, file), 'utf8');
    const lines = text.split(/\r?\n/);
    lines.forEach((line, index) => {
      if (/console\.(log|warn|error|info)\(/.test(line) && /\berror\b/.test(line) && !/redactSensitiveText|maskEmail|error\?\.code|errorCode/.test(line)) {
        rawLogs.push(file + ':' + (index + 1));
      }
    });
    if ((file === 'server.js' || file === 'server/api.js' || file === 'server/account.js' || file === 'server/execution.js') && !text.includes('redactSensitiveText')) {
      missingRedact.push(file);
    }
  }
  check(rawLogs.length === 0, 'no server console call logs a raw error value', rawLogs.join(', '));
  check(missingRedact.length === 0, 'server.js, api.js, account.js and execution.js import the redactor', missingRedact.join(', '));

  const appFiles = (await shippedFiles(path.join(root, 'app'), /\.(?:html|js)$/)).filter(file => !/app\/(?:ui-history-data|offline-recall-index|catalog-difficulty|route-)/.test(file));
  const tracking = /cloudflareinsights|google-analytics|googletagmanager|plausible\.io|navigator\.sendBeacon|mixpanel|segment\.io|posthog|hotjar/i;
  const hits = [];
  for (const file of appFiles) {
    const text = await readFile(file, 'utf8');
    if (tracking.test(text)) hits.push(file.replaceAll('\\', '/'));
  }
  check(hits.length === 0, 'no analytics, beacon or tracking code in shipped app files', hits.slice(0, 5).join(', '));
  check(appFiles.length > 20, 'tracking scan covered the shipped app files', appFiles.length + ' files');
}

const passed = checks.filter(item => item.ok).length;
const failed = checks.length - passed;
const report = {
  card: 'SEC04',
  checkedAt: new Date().toISOString(),
  base: BASE,
  node: process.version,
  checks,
  passed,
  failed
};
await mkdir('.cache/security', { recursive: true });
await writeFile(OUT, JSON.stringify(report, null, 2) + '\n');
console.log('\nChecks: ' + passed + '/' + checks.length + ' passed');
console.log('Evidence: ' + OUT);
if (failed) process.exitCode = 1;
