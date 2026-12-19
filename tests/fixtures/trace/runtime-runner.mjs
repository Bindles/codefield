// Runs the six core trace fixtures through the real adapters and runtimes.
// A missing runtime reports `available: false`; no runner invents observations.

import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { instrumentPracticeJavaScript, instrumentPythonStructured, instrumentRubyStructured } from '../../../app/trace.js';
import { parseRuntimeOutput } from '../../../app/record-trace.js';
import { applyInferredConditions } from '../../../app/practice-trace.js';
import { buildTrace } from '../../../src/trace-normalize.js';
import { validateTrace } from '../../../src/trace-contract.js';

const HERE = dirname(fileURLToPath(import.meta.url));
export const FIXTURE_DIRECTORY = HERE;
export const GOLDEN_DIRECTORY = join(HERE, 'goldens');

export async function loadCoreCases() {
  const payload = JSON.parse(await readFile(join(HERE, 'core-cases.json'), 'utf8'));
  if (!payload || payload.version !== 1 || !Array.isArray(payload.cases)) {
    throw new Error('core-cases.json is missing its version 1 case list');
  }
  return payload.cases;
}

function finishTrace({ language, source, logs, output, error, applyInference = false }) {
  const parsed = parseRuntimeOutput(logs, language);
  if (applyInference) applyInferredConditions(source, parsed.steps);
  const traceOutput = output === undefined ? parsed.output : output;
  const trace = buildTrace({
    language,
    source,
    rawSteps: parsed.steps,
    output: traceOutput,
    error: error || '',
    limits: { steps: 240 }
  });
  const validation = validateTrace(trace);
  if (!validation.ok) throw new Error(language + ' trace is invalid:\n' + validation.errors.join('\n'));
  return trace;
}

export function runJavaScript(source) {
  const logs = [];
  let error = '';
  try {
    runInNewContext(instrumentPracticeJavaScript(source, true).code, {
      console: { log: (...args) => logs.push(args.map(String).join(' ')) }
    });
  } catch (caught) {
    error = `${caught?.name || 'Error'}: ${caught?.message || String(caught)}`;
  }
  const allLogs = logs.join('\n');
  return {
    available: true,
    trace: finishTrace({ language: 'javascript', source, logs: allLogs, error })
  };
}

let pythonCommand;
export function pythonBinary() {
  if (pythonCommand !== undefined) return pythonCommand;
  for (const candidate of ['python', 'python3']) {
    const check = spawnSync(candidate, ['--version'], { encoding: 'utf8' });
    if (!check.error && check.status === 0 && /Python\s+3\./i.test((check.stdout || '') + (check.stderr || ''))) {
      pythonCommand = candidate;
      return pythonCommand;
    }
  }
  pythonCommand = '';
  return pythonCommand;
}

export function runPython(source) {
  const binary = pythonBinary();
  if (!binary) return { available: false, reason: 'Python 3 was not found on PATH.' };
  const result = spawnSync(binary, ['-c', instrumentPythonStructured(source)], {
    encoding: 'utf8',
    env: { ...process.env, PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8' }
  });
  if (result.error) return { available: false, reason: result.error.message };
  const stdout = String(result.stdout || '').replace(/\r\n?/g, '\n');
  const stderr = String(result.stderr || '').replace(/\r\n?/g, '\n');
  let error = '';
  if (result.status !== 0) {
    const lines = stderr.split('\n').map(line => line.trim()).filter(Boolean);
    error = lines.at(-1) || `Python exited with code ${result.status}.`;
  }
  return {
    available: true,
    trace: finishTrace({
      language: 'python',
      source,
      logs: stdout,
      error,
      applyInference: true
    })
  };
}

let rubyPromise;
async function rubyVM() {
  if (!rubyPromise) {
    rubyPromise = (async () => {
      try {
        const { DefaultRubyVM } = await import('@ruby/wasm-wasi/dist/node');
        const wasmPath = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'node_modules', '@ruby', '4.0-wasm-wasi', 'dist', 'ruby+stdlib.wasm');
        const wasm = await WebAssembly.compile(await readFile(wasmPath));
        const { vm } = await DefaultRubyVM(wasm, { console: {} });
        return vm;
      } catch (error) {
        return { unavailable: error?.message || String(error) };
      }
    })();
  }
  return rubyPromise;
}

export async function runRuby(source) {
  const vm = await rubyVM();
  if (vm.unavailable) return { available: false, reason: 'Ruby WASM runtime is unavailable: ' + vm.unavailable };
  const code = instrumentRubyStructured(source);
  const wrapped = `require "stringio"
__cf_test_out = StringIO.new
__cf_test_old = $stdout
$stdout = __cf_test_out
__cf_test_error = nil
begin
${code}
rescue Exception => __cf_test_caught
  __cf_test_error = __cf_test_caught.class.to_s + ": " + __cf_test_caught.message
ensure
  $stdout = __cf_test_old
end
__cf_test_out.string + "\\n__CODEFIELD_RUBY_RESULT__" + __cf_test_error.to_s`;
  let combined;
  try {
    combined = String(await vm.eval(wrapped));
  } catch (error) {
    return { available: false, reason: 'Ruby runner failed: ' + (error?.message || String(error)) };
  }
  const marker = '\n__CODEFIELD_RUBY_RESULT__';
  const at = combined.lastIndexOf(marker);
  const stdout = at >= 0 ? combined.slice(0, at) : combined;
  const error = at >= 0 ? combined.slice(at + marker.length) : '';
  return {
    available: true,
    trace: finishTrace({
      language: 'ruby',
      source,
      logs: stdout,
      error,
      applyInference: true
    })
  };
}

export async function runCase(language, source) {
  if (language === 'javascript') return runJavaScript(source);
  if (language === 'python') return runPython(source);
  if (language === 'ruby') return runRuby(source);
  throw new Error('Unknown fixture language: ' + language);
}
