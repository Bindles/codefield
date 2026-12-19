// Validate the 25 high-use operations per runtime (DOC03).
//
// Run: node tools/method-validation.mjs [--write]
// It checks the reference URL host, version, checked date and example shape,
// then executes the JavaScript and Python examples in this environment.

import fs from 'node:fs';
import vm from 'node:vm';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {
  METHOD_VALIDATION_CHECKED_AT,
  REFERENCE_VERSIONS,
  TOP_OPERATIONS,
  validateTopOperations
} from '../app/method-validation.js';

function pythonCommand() {
  for (const command of ['python', 'python3']) {
    try {
      const probe = spawnSync(command, ['--version'], {encoding: 'utf8', timeout: 5000});
      if (!probe.error && probe.status === 0) return command;
    } catch {}
  }
  return '';
}

export function executeExamples() {
  const problems = [];
  const executed = {javascript: 0, python: 0};
  let python = pythonCommand();
  for (const entry of TOP_OPERATIONS) {
    if (entry.exampleRuntime === 'node-vm') {
      try {
        vm.runInNewContext(entry.example, Object.create(null), {timeout: 500});
        executed.javascript += 1;
      } catch (error) {
        problems.push(`${entry.id}: JavaScript example failed: ${error.message}`);
      }
    } else if (entry.exampleRuntime === 'python-c') {
      if (!python) continue;
      const run = spawnSync(python, ['-c', entry.example], {encoding: 'utf8', timeout: 5000});
      if (run.error || run.status !== 0) {
        problems.push(`${entry.id}: Python example failed: ${(run.stderr || run.error?.message || 'exit ' + run.status).trim().slice(0, 160)}`);
      } else {
        executed.python += 1;
      }
    }
  }
  return {executed, pythonAvailable: Boolean(python), problems};
}

function inlineCode(text) {
  return '`' + String(text ?? '').replace(/`/g, "'").replace(/\|/g, '\\|').replace(/\r?\n/g, ' ') + '`';
}

export function renderMarkdown(report = validateTopOperations()) {
  const lines = [];
  lines.push('# Method description validation');
  lines.push('');
  lines.push(`Checked on ${METHOD_VALIDATION_CHECKED_AT}. Every runtime in \`app/runtime-registry.js\` has ${25} high-use operations. Each entry records a primary reference URL, the reference version, the checked date and a short example. JavaScript and Python examples also run in \`node tools/method-validation.mjs\`.`);
  lines.push('');
  lines.push('| Language | Version | Operations | Example runner | Primary hosts |');
  lines.push('|---|---|---:|---|---|');
  for (const summary of report.languages) {
    lines.push(`| ${summary.language} | ${summary.version} | ${summary.count} | ${summary.exampleRuntime} | ${summary.primaryHosts.join(', ')} |`);
  }
  lines.push('');
  lines.push(`Totals: ${report.totals.languages} languages, ${report.totals.operations} operations, ${report.totals.withPrimaryUrl} with a primary URL, ${report.totals.withVersion} with a matching version, ${report.totals.withExample} with an example.`);
  lines.push('');
  for (const language of Object.keys(REFERENCE_VERSIONS)) {
    const entries = TOP_OPERATIONS.filter(entry => entry.language === language);
    if (!entries.length) continue;
    lines.push(`## ${language} · ${REFERENCE_VERSIONS[language]}`);
    lines.push('');
    lines.push('| Operation | Primary reference | Example |');
    lines.push('|---|---|---|');
    for (const entry of entries) {
      lines.push(`| \`${entry.type}.${entry.name}\` | [${entry.primaryUrl}](${entry.primaryUrl}) | ${inlineCode(entry.example)} |`);
    }
    lines.push('');
  }
  lines.push('Run `node tools/method-validation.mjs` to check metadata and execute the JavaScript and Python examples. Compiled-language examples are checked for shape only in this offline tool.');
  lines.push('');
  return lines.join('\n');
}

async function main() {
  const metadata = validateTopOperations();
  const examples = executeExamples();
  const problems = [...metadata.problems, ...examples.problems];
  const report = {
    ok: problems.length === 0,
    totals: metadata.totals,
    executed: examples.executed,
    pythonAvailable: examples.pythonAvailable,
    problems
  };
  if (process.argv.includes('--write')) {
    fs.writeFileSync('docs/method-descriptions.md', renderMarkdown(metadata));
    console.log('Wrote docs/method-descriptions.md');
  }
  console.log(JSON.stringify(report, null, 2));
  if (!report.ok) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  await main();
}
