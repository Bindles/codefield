/**
 * Fail the build when a cold load gets heavier than the recorded budget.
 *
 * Usage:
 *   node tools/perf-budget.mjs                     # check .cache/perf/cold-load.json
 *   node tools/perf-budget.mjs --run               # measure first, then check
 *   node tools/perf-budget.mjs --input some.json
 *
 * The budget is `docs/perf-budget.json`: the numbers the current build is
 * expected to stay under, plus the measurement they came from. A check reads
 * medians, so one slow sample does not fail the run.
 */
import { execFile } from 'node:child_process';
import { mkdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const argv = process.argv.slice(2);
const flag = name => argv.includes(`--${name}`);
const value = name => {
  const entry = argv.find(item => item.startsWith(`--${name}=`));
  return entry ? entry.slice(name.length + 3) : '';
};

const input = value('input') || join(root, '.cache', 'perf', 'cold-load.json');
const budgetPath = join(root, 'docs', 'perf-budget.json');
const samples = value('samples') || '5';

if (flag('run')) {
  await mkdir(dirname(input), { recursive: true });
  console.log(`Measuring ${samples} cold samples...`);
  await run(process.execPath, [join(root, 'tools', 'cold-load-benchmark.mjs'), '--samples', samples, '--out', input], {
    cwd: root,
    maxBuffer: 8 * 1024 * 1024
  });
}

let report;
try {
  report = JSON.parse(await readFile(input, 'utf8'));
} catch {
  console.error(`No cold-load report at ${input}. Run npm run perf:cold, or add --run.`);
  process.exit(2);
}
const budget = JSON.parse(await readFile(budgetPath, 'utf8'));
const limits = budget.limits || {};

const measured = {
  loadMs: report.results?.loadMs?.median ?? 0,
  lcpMs: report.results?.lcpMs?.median ?? 0,
  heapUsedMB: report.results?.heapUsedMB?.median ?? 0,
  transferKiB: report.results?.transferKiB?.median ?? 0,
  resources: Math.max(...(report.runs || []).map(sample => sample.resources || 0), 0),
  longTaskMs: Math.max(...(report.runs || []).map(sample => sample.longTaskMs || 0), 0)
};

const rows = Object.keys(measured).filter(key => typeof limits[key] === 'number');
let failed = 0;
console.log(`Budget check · build ${report.build || 'unknown'} · ${report.viewport || ''} · ${report.samples || 0} sample(s)`);
console.log('| Measure | Median | Limit | Result |');
console.log('| --- | ---: | ---: | --- |');
for (const key of rows) {
  const actual = Math.round(Number(measured[key]) * 10) / 10;
  const limit = limits[key];
  const ok = actual <= limit;
  if (!ok) failed += 1;
  console.log(`| ${key} | ${actual} | ${limit} | ${ok ? 'pass' : 'FAIL'} |`);
}
if (!rows.length) {
  console.error('docs/perf-budget.json has no numeric limits.');
  process.exit(2);
}
if (failed) {
  console.error(`${failed} measure(s) over budget. Fix the cause or record a new budget with evidence.`);
  process.exit(1);
}
console.log(`All ${rows.length} measures are inside the budget.`);
