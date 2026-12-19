import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { maskEmail, redactHomePaths, redactSensitiveText } from '../app/redact.js';
import { buildBackup, parseBackup } from '../app/backup.js';
import { cleanSnapshot } from '../app/share-snapshot.js';
import { scrubExecutionText } from '../server/execution.js';

const FAKE_KEY = 'AIzaSyA1234567890abcdefghijklmnop';
const FAKE_OPENAI = 'sk-proj-abcdefghijklmnopqrstuvwxyz123456';
const FAKE_EMAIL = 'ada.lovelace@example.com';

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

test('redactSensitiveText masks keys, tokens and private keys but keeps ordinary text', () => {
  const text = [
    'error[E0308]: mismatched types at main.rs:3:5',
    'key ' + FAKE_KEY + ' and ' + FAKE_OPENAI,
    'token ghp_abcdefghijklmnopqrstuvwxyz0123',
    'Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.abcdef',
    'GEMINI_API_KEY=' + FAKE_KEY,
    'GET https://example.com/api?token=abc123&key=XYZ987',
    '-----BEGIN RSA PRIVATE KEY-----\nMIIB\n-----END RSA PRIVATE KEY-----'
  ].join('\n');
  const clean = redactSensitiveText(text);
  assert.doesNotMatch(clean, /AIzaSy|sk-proj-|ghp_|eyJhbGci|abc123|XYZ987|MIIB/);
  assert.match(clean, /<key>/);
  assert.match(clean, /<token>/);
  assert.match(clean, /<redacted>/);
  assert.match(clean, /<private key>/);
  assert.match(clean, /error\[E0308\]: mismatched types at main\.rs:3:5/);
  assert.equal(redactSensitiveText('plain compiler message\n'), 'plain compiler message\n');
});

test('redactSensitiveText masks emails and home paths, and paths:false keeps paths', () => {
  assert.equal(redactSensitiveText('write to ' + FAKE_EMAIL + ' now'), 'write to <email> now');
  assert.equal(maskEmail('Ada@Example.com'), 'A***@Example.com');
  assert.equal(maskEmail('not-an-email'), '<email>');

  const win = redactSensitiveText('open C:\\Users\\Ada\\OneDrive\\notes.py failed');
  assert.equal(win, 'open <home>\\OneDrive\\notes.py failed');
  const forward = redactSensitiveText('C:/Users/Ada/project/main.py:2:1');
  assert.equal(forward, '<home>/project/main.py:2:1');
  const mac = redactSensitiveText('/Users/ada/project/main.py');
  assert.equal(mac, '<home>/project/main.py');
  const linux = redactHomePaths('/home/ada/work/a.txt');
  assert.equal(linux, '<home>/work/a.txt');

  assert.equal(redactSensitiveText('src/home/app.js and /app/home.html', { paths: true }), 'src/home/app.js and /app/home.html');
  assert.equal(redactSensitiveText('C:\\Users\\Ada\\notes.py', { paths: false }), 'C:\\Users\\Ada\\notes.py');
  assert.equal(redactSensitiveText('key ' + FAKE_KEY, { paths: false }), 'key <key>');
});

test('scrubExecutionText removes cache, temp and home paths from compiler output', () => {
  const cacheRoot = fileURLToPath(new URL('../.cache/execution/', import.meta.url)).replace(/[\\/]+$/, '');
  const forwardCache = cacheRoot.replaceAll('\\', '/');
  const goPanic = 'panic: boom\n\ngoroutine 1 [running]:\nmain.main()\n\t' + forwardCache + '/build-UDdJXK/main.go:3 +0x25\n';
  const scrubbed = scrubExecutionText(goPanic);
  assert.match(scrubbed, /<work>\/main\.go:3/);
  assert.doesNotMatch(scrubbed, /Users|\.cache|build-UDdJXK|Codefield/);
  assert.match(scrubbed, /panic: boom/);

  const native = scrubExecutionText(cacheRoot + '\\build-abc\\main.c:4:2: error: expected');
  assert.equal(native, '<work>\\main.c:4:2: error: expected');

  const tempDir = tmpdir();
  const tempText = scrubExecutionText(tempDir + (tempDir.includes('\\') ? '\\' : '/') + 'codefield-exec-abc123' + (tempDir.includes('\\') ? '\\' : '/') + 'out.txt');
  assert.equal(tempText.includes('codefield-exec'), false);
  assert.match(tempText, /^<tmp>/);

  const mixed = scrubExecutionText('C:\\Users\\Ada\\notes.py failed with ' + FAKE_KEY + ' at main.rs:3:5');
  assert.equal(mixed, '<home>\\notes.py failed with <key> at main.rs:3:5');
});

test('backup export omits keys, sessions and unrelated keys but keeps the learner work', () => {
  const storage = memoryStorage({
    'codefield.workspace.library.v2': JSON.stringify({ version: 2, entries: [], updatedAt: '2026-12-17T00:00:00.000Z' }),
    'codefield.ai.settings.v1': JSON.stringify({ provider: 'gemini', model: 'flash', apiKey: FAKE_KEY }),
    'codefield.ai.connection': JSON.stringify({ baseUrl: 'http://127.0.0.1:11434/v1', apiKey: FAKE_OPENAI }),
    'codefield.session.token': 'session-secret',
    'codefield.account.password': 'hunter2',
    'codefield.display.remote': 'remote-secret',
    'codefield.ai.chat.v2': JSON.stringify([{ role: 'user', text: 'how do loops work?' }]),
    'other.app.setting': 'should-not-export'
  });
  const backup = buildBackup(storage, { now: new Date('2026-12-17T00:00:00.000Z') });
  const text = JSON.stringify(backup);
  assert.doesNotMatch(text, /AIzaSy|sk-proj-|session-secret|hunter2|remote-secret|should-not-export/);
  assert.equal(Object.hasOwn(backup.entries, 'codefield.ai.connection'), false);
  assert.equal(Object.hasOwn(backup.entries, 'codefield.session.token'), false);
  assert.equal(Object.hasOwn(backup.entries, 'codefield.account.password'), false);
  assert.equal(Object.hasOwn(backup.entries, 'codefield.display.remote'), false);
  assert.equal(Object.hasOwn(backup.entries, 'other.app.setting'), false);
  assert.equal(Object.hasOwn(backup.entries, 'codefield.workspace.library.v2'), true);
  const settings = JSON.parse(backup.entries['codefield.ai.settings.v1']);
  assert.equal(settings.provider, 'gemini');
  assert.equal(Object.hasOwn(settings, 'apiKey'), false);
  assert.ok(backup.excluded.some(line => /Sign-in sessions/i.test(line)));
  assert.ok(backup.excluded.some(line => /IndexedDB/.test(line)));
  const parsed = parseBackup(text);
  assert.equal(parsed.entries['codefield.ai.chat.v2'] !== undefined, true);
  assert.equal(Object.hasOwn(parsed.entries, 'codefield.ai.connection'), false);
});

test('a share snapshot keeps only the chosen snapshot fields', () => {
  const clean = cleanSnapshot({
    v: 1,
    language: 'python',
    code: 'print(1)\n',
    step: { index: 2, total: 5, line: 1 },
    at: '2026-12-17T00:00:00.000Z',
    apiKey: FAKE_KEY,
    email: FAKE_EMAIL,
    path: 'C:\\Users\\Ada\\private.py'
  });
  assert.deepEqual(Object.keys(clean).sort(), ['at', 'code', 'language', 'step', 'v']);
  assert.doesNotMatch(JSON.stringify(clean), /AIzaSy|example\.com|Users/);
});

test('server log call sites use the shared redactor', () => {
  const root = new URL('../', import.meta.url);
  const server = readFileSync(new URL('server.js', root), 'utf8');
  const api = readFileSync(new URL('server/api.js', root), 'utf8');
  const account = readFileSync(new URL('server/account.js', root), 'utf8');
  const execution = readFileSync(new URL('server/execution.js', root), 'utf8');
  assert.doesNotMatch(server, /console\.error\(error\)/);
  assert.doesNotMatch(api, /console\.error\(error\)/);
  assert.match(server, /redactSensitiveText/);
  assert.match(api, /redactSensitiveText/);
  assert.match(api, /console\.error\(redactSensitiveText\(/);
  assert.match(account, /redactSensitiveText\(error\.message\)/);
  assert.match(account, /redactSensitiveText\(error\?\.message \|\| String\(error\)\)/);
  assert.match(account, /maskEmail\(email\)/);
  assert.match(execution, /scrubExecutionText/);
  assert.match(execution, /redactSensitiveText/);
});
