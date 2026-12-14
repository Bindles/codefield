// Reproducible QA browser profiles — QA01.
//
// Three fixtures are defined once and seeded into a fresh browser profile
// through the keys the app itself reads:
//
//   clean        a first visit with no stored work
//   returning    a saved Playground draft, a practice attempt, a saved
//                version and one file in the workspace library
//   quota-bound  the returning data with origin storage filled to the real
//                browser limit, so the next write fails
//
// Every profile runs twice in two separate profiles. The outcome signature
// (visible text, editor text, stored values, console errors, failed requests)
// must be identical. The runner writes .cache/qa/profiles.json.
//
// Run `node tools/seed-profiles.mjs`. Import this module in tests only; it
// opens no browser until runAll() is called.

import {createHash} from 'node:crypto';
import {mkdir, writeFile} from 'node:fs/promises';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {openBrowser} from './lib/browser-session.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
export const ROOT = join(HERE, '..');
export const BASE_URL = (process.env.CODEFIELD_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
export const APP_URL = BASE_URL + '/app/';
// A same-origin page without the app. Seeding there cannot trigger the app's
// pagehide save, which would overwrite the fixture with the starter state.
export const SEED_URL = BASE_URL + '/healthz';

export const WORKSPACE_KEY = 'codefield.workspace.v2';
export const DRAFT_KEY = 'codefield.workspace.v2.draft';
export const PRACTICE_KEY = 'codefield.practice.v1';
export const LIBRARY_KEY = 'codefield.workspace.library.v2';
export const PADDING_KEY = 'codefield.qa.padding';
export const PROBE_KEY = 'codefield.qa.probe';

// Fill sizes from large to small. The last step is 4 characters, so the
// remaining room after the fill is under 4 characters and a normal write
// fails. The steps are fixed data, so a test can check them without a browser.
export const QUOTA_STEPS = Object.freeze([262144, 65536, 16384, 4096, 1024, 256, 64, 16, 4]);

export const RETURNING_CODE = [
  'nums = [2, 7, 11, 15]',
  'target = 9',
  'for i in range(len(nums)):',
  '    for j in range(i + 1, len(nums)):',
  '        if nums[i] + nums[j] == target:',
  '            print([i, j])',
  '            raise SystemExit',
  'print("no pair")'
].join('\n');

export const RETURNING_RUBY = [
  'values = [2, 7, 11, 15]',
  'target = 9',
  'p values',
  'puts "looking for #{target}"'
].join('\n');

export const RETURNING_WORKSPACE = Object.freeze({
  language: 'python',
  code: Object.freeze({python: RETURNING_CODE, ruby: RETURNING_RUBY}),
  history: Object.freeze([
    Object.freeze({
      language: 'python',
      code: RETURNING_CODE,
      at: '2026-12-01T09:00:00.000Z',
      // A stored history entry always carries the result that produced it. The
      // app reads result.value while it restores the last run card.
      result: Object.freeze({
        ok: true,
        output: '[0, 1]\n',
        stderr: '',
        value: '[0,1]',
        type: 'list',
        methods: Object.freeze([]),
        language: 'python'
      })
    })
  ]),
  notes: 'Returning profile fixture: finish the two-sum loop.',
  versions: Object.freeze([
    Object.freeze({
      id: 'qa-version-1',
      language: 'python',
      code: 'print("baseline")\n',
      name: 'Baseline',
      createdAt: '2026-12-01T09:05:00.000Z'
    })
  ])
});

export const RETURNING_PRACTICE = Object.freeze({
  drafts: Object.freeze({'two-sum:python': RETURNING_CODE}),
  attempts: Object.freeze({
    'two-sum': Object.freeze({passed: true, at: '2026-12-01T09:10:00.000Z', language: 'python'})
  }),
  solutions: Object.freeze([])
});

export const RETURNING_LIBRARY_FILE = Object.freeze({
  name: 'solve.py',
  language: 'python',
  code: RETURNING_CODE
});

function returningKeys() {
  return {
    [WORKSPACE_KEY]: JSON.stringify(RETURNING_WORKSPACE),
    [DRAFT_KEY]: JSON.stringify({language: 'python', code: RETURNING_CODE}),
    [PRACTICE_KEY]: JSON.stringify(RETURNING_PRACTICE)
  };
}

// The seed plan is plain data. Tests compare two builds of it; the browser
// receives the same JSON through buildSeedScript().
export const PROFILE_SPECS = Object.freeze({
  clean: Object.freeze({
    id: 'clean',
    description: 'Fresh origin: no stored draft, attempt, version or library file.',
    clear: true,
    keys: Object.freeze({}),
    library: null,
    quota: false,
    expect: Object.freeze({language: 'ruby', storedDraft: false, quotaBound: false})
  }),
  returning: Object.freeze({
    id: 'returning',
    description: 'Saved Playground draft, practice attempt, version and one library file.',
    clear: true,
    keys: Object.freeze(returningKeys()),
    library: RETURNING_LIBRARY_FILE,
    quota: false,
    expect: Object.freeze({language: 'python', storedDraft: true, quotaBound: false})
  }),
  'quota-bound': Object.freeze({
    id: 'quota-bound',
    description: 'Returning data with origin storage filled to the browser limit.',
    clear: true,
    keys: Object.freeze(returningKeys()),
    library: RETURNING_LIBRARY_FILE,
    quota: true,
    expect: Object.freeze({language: 'python', storedDraft: true, quotaBound: true})
  })
});

export const PROFILE_NAMES = Object.freeze(Object.keys(PROFILE_SPECS));

// Runs inside the page. It is converted to a string, so it must not use any
// outer variables. It clears the origin, writes the fixture keys, adds a
// library file through the real module, and fills the quota when asked.
function seedInPage(payload) {
  const fillQuota = (paddingKey, probeKey, steps) => {
    let padding = '';
    try { localStorage.removeItem(paddingKey); } catch {}
    for (const step of steps) {
      const unit = 'x'.repeat(step);
      for (;;) {
        const next = padding + unit;
        try {
          localStorage.setItem(paddingKey, next);
          padding = next;
        } catch {
          break;
        }
      }
    }
    try { localStorage.setItem(probeKey, 'x'); }
    catch (error) {
      return {bytes: padding.length, bound: true, error: String(error && error.name || 'Error')};
    }
    try { localStorage.removeItem(probeKey); } catch {}
    return {bytes: padding.length, bound: false, error: ''};
  };
  return (async () => {
    try { localStorage.clear(); } catch {}
    try { sessionStorage.clear(); } catch {}
    for (const [key, value] of Object.entries(payload.keys || {})) {
      localStorage.setItem(key, value);
    }
    if (payload.library) {
      const moduleUrl = location.origin + '/app/workspace-library.js';
      const library = await import(moduleUrl);
      library.loadLibrary(localStorage);
      library.saveNamedFile(payload.library.name, payload.library.language, payload.library.code, localStorage);
    }
    const quota = payload.quota ? fillQuota(payload.paddingKey, payload.probeKey, payload.steps) : null;
    const keys = [];
    for (let index = 0; index < localStorage.length; index++) {
      const key = localStorage.key(index);
      if (key) keys.push(key);
    }
    return {keys: keys.sort(), quota};
  })();
}

// Runs inside the page after a reload with the fixture loaded.
function captureInPage() {
  const text = node => (node && node.textContent ? node.textContent.trim() : '');
  const storage = [];
  const keys = [];
  for (let index = 0; index < localStorage.length; index++) {
    const key = localStorage.key(index);
    if (key) keys.push(key);
  }
  keys.sort();
  for (const key of keys) {
    const value = localStorage.getItem(key) || '';
    storage.push([key, key === 'codefield.qa.padding' ? {bytes: value.length} : value]);
  }
  const editor = document.querySelector('#editor');
  const options = Array.from(document.querySelectorAll('#version-select option')).map(option => option.textContent.trim());
  return {
    title: document.title,
    heading: text(document.querySelector('h1')),
    language: (document.querySelector('#language') || {}).value || '',
    fileName: text(document.querySelector('#file-name')),
    saveStatus: text(document.querySelector('#save-status')),
    bodyText: document.body ? document.body.innerText : '',
    editorText: editor ? editor.innerText : '',
    versionOptions: options,
    storage
  };
}

export function buildSeedPlan(profileName) {
  const spec = PROFILE_SPECS[profileName];
  if (!spec) throw new Error('Unknown profile ' + profileName);
  return {
    keys: spec.keys,
    library: spec.library,
    quota: spec.quota,
    paddingKey: PADDING_KEY,
    probeKey: PROBE_KEY,
    steps: QUOTA_STEPS,
    clear: spec.clear
  };
}

export function buildSeedScript(profileName) {
  const payload = buildSeedPlan(profileName);
  return '(' + seedInPage.toString() + ')(' + JSON.stringify(payload) + ')';
}

export function captureScript() {
  return '(' + captureInPage.toString() + ')()';
}

const ISO = /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z/g;
const LOCALE_TIME = /\b\d{1,2}\/\d{1,2}\/\d{4},?\s+\d{1,2}:\d{2}:\d{2}\s*(?:AM|PM)?/gi;
// The workspace library mints a random UUID for every folder and file when
// Practice drafts migrate into it. Two clean profiles produce different ids
// with the same behavior, so the signature treats ids as volatile.
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;

export function normalizeText(value) {
  return String(value ?? '')
    .replace(UUID, '<id>')
    .replace(ISO, '<iso>')
    .replace(LOCALE_TIME, '<time>')
    .replace(/\s+/g, ' ')
    .trim();
}

export function hashText(value) {
  return createHash('sha256').update(normalizeText(value)).digest('hex').slice(0, 16);
}

function normalizeStorage(storage) {
  return storage.map(([key, value]) => {
    if (value && typeof value === 'object') return [key, '<' + (value.bytes || 0) + ' bytes>'];
    return [key, normalizeText(value)];
  });
}

export function signatureOf(captured, {consoleErrors = [], failedRequests = []} = {}) {
  if (!captured || captured.__error) {
    return {error: String(captured && captured.__error || 'No capture')};
  }
  const storage = normalizeStorage(Array.isArray(captured.storage) ? captured.storage : []);
  const body = normalizeText(captured.bodyText);
  return {
    title: normalizeText(captured.title),
    heading: normalizeText(captured.heading),
    language: String(captured.language || ''),
    fileName: normalizeText(captured.fileName),
    saveStatus: normalizeText(captured.saveStatus),
    versionOptions: (captured.versionOptions || []).map(normalizeText),
    bodyHash: hashText(body),
    bodyLength: body.length,
    editorHash: hashText(captured.editorText),
    editorLength: normalizeText(captured.editorText).length,
    storageKeys: storage.map(([key]) => key),
    storageHash: hashText(JSON.stringify(storage)),
    storageBytes: storage.length,
    consoleErrors: consoleErrors.map(normalizeText),
    failedRequests: failedRequests.map(item => normalizeText(item.error || item)).sort()
  };
}

export function compareSignatures(left, right) {
  const diffs = [];
  const keys = new Set([...Object.keys(left || {}), ...Object.keys(right || {})]);
  for (const key of keys) {
    const a = JSON.stringify(left ? left[key] : null);
    const b = JSON.stringify(right ? right[key] : null);
    if (a !== b) diffs.push({field: key, first: a, second: b});
  }
  return {identical: diffs.length === 0, diffs};
}

export function checkExpectations(profileName, signature, seeded) {
  const spec = PROFILE_SPECS[profileName];
  const checks = [];
  checks.push({
    name: 'language',
    ok: signature.language === spec.expect.language,
    detail: 'expected ' + spec.expect.language + ', got ' + signature.language
  });
  const hasDraft = Boolean(seeded && seeded.keys && seeded.keys.includes(DRAFT_KEY));
  checks.push({
    name: 'stored draft',
    ok: hasDraft === spec.expect.storedDraft,
    detail: 'expected ' + spec.expect.storedDraft + ', got ' + hasDraft
  });
  if (spec.expect.quotaBound) {
    const bound = Boolean(seeded && seeded.quota && seeded.quota.bound);
    checks.push({name: 'quota bound', ok: bound, detail: 'probe write ' + (bound ? 'threw' : 'succeeded')});
  }
  return checks;
}

async function runOnce(profileName, attempt) {
  const session = await openBrowser({url: SEED_URL, width: 1280, height: 900});
  try {
    await session.waitFor('document.readyState === "complete"');
    const seeded = await session.evaluate(buildSeedScript(profileName));
    if (!seeded || seeded.__error) throw new Error('Seeding failed: ' + String(seeded && seeded.__error || 'no result'));
    await session.goto(APP_URL);
    await session.waitFor('document.querySelector("#editor") && document.querySelector("#editor").innerText.length > 0', {attempts: 120});
    const captured = await session.evaluate(captureScript());
    const signature = signatureOf(captured, {
      consoleErrors: session.consoleErrors(),
      failedRequests: session.failedRequests()
    });
    return {attempt, seeded, signature};
  } finally {
    await session.close();
  }
}

export async function runProfile(profileName) {
  const first = await runOnce(profileName, 1);
  const second = await runOnce(profileName, 2);
  const {identical, diffs} = compareSignatures(first.signature, second.signature);
  const expectations = checkExpectations(profileName, first.signature, first.seeded);
  return {
    profile: profileName,
    description: PROFILE_SPECS[profileName].description,
    identical,
    diffs,
    expectations,
    expectationsMet: expectations.every(check => check.ok),
    runs: [first, second]
  };
}

export async function runAll() {
  const results = [];
  for (const name of PROFILE_NAMES) {
    results.push(await runProfile(name));
  }
  const ok = results.every(result => result.identical && result.expectationsMet);
  const evidence = {
    appUrl: APP_URL,
    seedUrl: SEED_URL,
    browser: process.env.LAB_BROWSER_PATH || 'auto-detected',
    node: process.version,
    generatedAt: new Date().toISOString(),
    quotaSteps: QUOTA_STEPS,
    ok,
    results: results.map(result => ({
      profile: result.profile,
      description: result.description,
      identical: result.identical,
      expectationsMet: result.expectationsMet,
      expectations: result.expectations,
      diffs: result.diffs,
      runs: result.runs.map(run => ({
        attempt: run.attempt,
        seeded: run.seeded,
        signature: run.signature
      }))
    }))
  };
  const outDir = join(ROOT, '.cache', 'qa');
  await mkdir(outDir, {recursive: true});
  const outFile = join(outDir, 'profiles.json');
  await writeFile(outFile, JSON.stringify(evidence, null, 2) + '\n');
  return {ok, results, outFile};
}

export function formatTable(results) {
  const rows = [['profile', 'runs', 'identical', 'fixture', 'language', 'keys', 'bytes', 'errors']];
  for (const result of results) {
    const first = result.runs[0];
    const signature = first.signature;
    rows.push([
      result.profile,
      String(result.runs.length),
      result.identical ? 'yes' : 'no',
      result.expectationsMet ? 'valid' : 'invalid',
      signature.language || '?',
      String((signature.storageKeys || []).length),
      String(first.seeded?.quota?.bytes ?? (signature.storageBytes || 0)),
      String((signature.consoleErrors || []).length)
    ]);
  }
  const widths = rows[0].map((_, index) => Math.max(...rows.map(row => row[index].length)));
  return rows.map(row => row.map((cell, index) => cell.padEnd(widths[index])).join('  ')).join('\n');
}
