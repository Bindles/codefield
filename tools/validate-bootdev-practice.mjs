// Validate one Boot.dev practice overlay module:
//   node tools/validate-bootdev-practice.mjs app/content/bootdev/practice-python-a.js
// Checks item shape, lesson/concept ownership, unique ids, and runs every
// debug/extend item in Python: the solution passes all tests and the starter
// fails at least one test.
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { pythonContracts } from '../app/content/bootdev/contract-python.js';
import { trackContracts } from '../app/content/bootdev/contract-tracks.js';

const file = process.argv[2];
if (!file) {
  console.error('Usage: node tools/validate-bootdev-practice.mjs <overlay-file.js>');
  process.exit(2);
}
const contracts = { ...pythonContracts, ...trackContracts };
const existingIds = new Set(Object.values(contracts).flatMap(entry => (entry.practice || []).map(item => item.id)));
const allowedKinds = new Set(['predict', 'trace', 'debug', 'explain', 'extend']);
const slug = /^[a-z][a-z0-9-]*$/;
const errors = [];

function pythonCommand() {
  const candidates = process.platform === 'win32' ? ['python', 'py', 'python3'] : ['python3', 'python'];
  for (const candidate of candidates) {
    const probe = spawnSync(candidate, ['--version'], { encoding: 'utf8' });
    if (!probe.error && probe.status === 0) return candidate;
  }
  return '';
}
const python = pythonCommand();

function runCases(solution, tests) {
  const match = /^def[ \t]+([A-Za-z_][A-Za-z0-9_]*)[ \t]*\(/m.exec(solution);
  if (!match) return { passedAll: false, reason: 'no top-level def in solution' };
  const script = [
    solution,
    'import json, sys',
    'cases = json.load(sys.stdin)',
    `_fn = globals()[${JSON.stringify(match[1])}]`,
    'try:',
    '    print(json.dumps([_fn(*case) for case in cases]))',
    'except Exception:',
    '    print("__ERROR__")'
  ].join('\n');
  const result = spawnSync(python, ['-c', script], {
    encoding: 'utf8',
    timeout: 15000,
    input: JSON.stringify(tests.map(test => test.args))
  });
  let values = null;
  try { values = JSON.parse(result.stdout.trim()); } catch { values = null; }
  const passedAll = result.status === 0 && Array.isArray(values) && values.length === tests.length
    && values.every((value, index) => JSON.stringify(value) === JSON.stringify(tests[index].expected));
  return { passedAll, reason: passedAll ? '' : `status=${result.status} stdout=${String(result.stdout).slice(0, 120)} stderr=${String(result.stderr).slice(0, 160)}` };
}

let module;
try {
  module = await import(pathToFileURL(resolve(file)).href);
} catch (error) {
  console.error(`FAIL ${file}: cannot import: ${error.message}`);
  process.exit(1);
}
const exportNames = Object.keys(module);
if (exportNames.length !== 1) {
  console.error(`FAIL ${file}: expected one object export, found ${exportNames.length}`);
  process.exit(1);
}
const overlay = module[exportNames[0]];
if (!overlay || typeof overlay !== 'object' || Array.isArray(overlay)) {
  console.error(`FAIL ${file}: export ${exportNames[0]} must be an object keyed by lessonId`);
  process.exit(1);
}

const ids = new Set();
const lessonIds = Object.keys(overlay);
let itemCount = 0;
const kindCounts = {};
for (const lessonId of lessonIds) {
  const contract = contracts[lessonId];
  if (!contract) {
    errors.push(`${lessonId}: unknown lessonId`);
    continue;
  }
  const items = overlay[lessonId];
  if (!Array.isArray(items) || !items.length) {
    errors.push(`${lessonId}: value must be a non-empty array`);
    continue;
  }
  for (const item of items) {
    const where = `${lessonId}/${item?.id || '(no id)'}`;
    itemCount += 1;
    if (!item || typeof item !== 'object') { errors.push(`${where}: item is not an object`); continue; }
    if (typeof item.id !== 'string' || !slug.test(item.id)) errors.push(`${where}: id must be a lower-case slug`);
    if (!String(item.id || '').startsWith(`${lessonId}-practice-`)) errors.push(`${where}: id must start with ${lessonId}-practice-`);
    if (existingIds.has(item.id) || ids.has(item.id)) errors.push(`${where}: duplicate practice id`);
    ids.add(item.id);
    if (!allowedKinds.has(item.kind)) errors.push(`${where}: kind must be predict, trace, debug, explain, or extend`);
    kindCounts[item.kind] = (kindCounts[item.kind] || 0) + 1;
    if (item.conceptId !== contract.conceptId) errors.push(`${where}: conceptId must be ${contract.conceptId}`);
    if (typeof item.language !== 'string' || !item.language.trim()) errors.push(`${where}: language is required`);
    if (typeof item.prompt !== 'string' || item.prompt.trim().length <= 5) errors.push(`${where}: prompt is required`);
    if (!Array.isArray(item.hints) || !item.hints.length || !item.hints.every(hint => typeof hint === 'string' && hint.trim())) {
      errors.push(`${where}: hints must be a non-empty array of strings`);
    }
    if (typeof item.starter !== 'string') errors.push(`${where}: starter must be a string`);
    if (typeof item.solution !== 'string') errors.push(`${where}: solution must be a string`);
    if (item.kind === 'predict') {
      const options = item.options;
      const okOptions = Array.isArray(options) && options.length >= 2
        && new Set(options).size === options.length
        && options.every(option => typeof option === 'string' && option.trim());
      if (!okOptions) errors.push(`${where}: predict needs 2+ unique string options`);
      if (!Number.isInteger(item.answer) || item.answer < 0 || item.answer >= (options?.length || 0)) errors.push(`${where}: predict answer must be a valid option index`);
    } else if (item.kind === 'trace' || item.kind === 'explain') {
      if (typeof item.answer !== 'string' || !item.answer.trim()) errors.push(`${where}: ${item.kind} needs answer text`);
      if (item.kind === 'explain') {
        if (!Array.isArray(item.rubric) || !item.rubric.length || !item.rubric.every(line => typeof line === 'string' && line.trim())) {
          errors.push(`${where}: explain needs a non-empty rubric array`);
        }
      }
    } else if (item.kind === 'debug' || item.kind === 'extend') {
      if (item.language !== 'python') errors.push(`${where}: ${item.kind} must use language python`);
      if (typeof item.starter !== 'string' || !item.starter.trim()) errors.push(`${where}: ${item.kind} needs a starter string`);
      if (typeof item.solution !== 'string' || !item.solution.trim()) errors.push(`${where}: ${item.kind} needs a solution string`);
      if (item.starter === item.solution) errors.push(`${where}: starter and solution must differ`);
      if (!Array.isArray(item.tests) || item.tests.length < 1 || item.tests.length > 3) errors.push(`${where}: tests must contain 1-3 cases`);
      else {
        for (const [index, testCase] of item.tests.entries()) {
          if (!Array.isArray(testCase?.args)) errors.push(`${where}: test ${index + 1} args must be an array`);
          if (!Object.hasOwn(testCase || {}, 'expected')) errors.push(`${where}: test ${index + 1} needs expected`);
        }
        if (!python) {
          errors.push(`${where}: no Python runtime found to run tests`);
        } else {
          const solution = runCases(item.solution, item.tests);
          if (!solution.passedAll) errors.push(`${where}: solution failed tests (${solution.reason})`);
          const starter = runCases(item.starter, item.tests);
          if (starter.passedAll) errors.push(`${where}: starter passed all tests and must fail`);
        }
      }
    }
  }
}

if (errors.length) {
  console.error(`FAIL ${file}: ${errors.length} error(s)`);
  for (const error of errors) console.error('- ' + error);
  process.exit(1);
}
const kinds = Object.entries(kindCounts).map(([kind, count]) => `${kind}:${count}`).join(', ');
console.log(`OK ${file}: ${itemCount} items across ${lessonIds.length} lessons (${kinds || 'empty'})`);
