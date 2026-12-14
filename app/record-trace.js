import {instrumentScalars} from './scalar-trace.js';
import {runProgram} from './languages.js';
import {instrumentRubyStructured, instrumentPracticeJavaScript} from './trace.js';
import {buildTrace} from '../src/trace-normalize.js';
import {inferVariables} from '../src/inference.js';
import {displayErrorText} from '../src/official-error.js';
import {rustCompilerBaseline} from '../src/compiler-baseline.js';

function decoded(value) {
  if (typeof value !== 'string') return value;
  try { return JSON.parse(value); } catch { return value; }
}

/**
 * Parse the instrumentation lines emitted by a runtime into adapter steps.
 * This is the one place that still understands the probe wire format; the
 * canonical trace, Atlas, and every UI consume only the resulting steps.
 */
export function parseRuntimeOutput(text, language = 'javascript') {
  const steps = [];
  const output = [];
  for (const line of String(text ?? '').split('\n')) {
    const scalar = (language === 'c' && line.match(/^\[step\] L(\d+) (\w+) = (-?\d+)$/)) ||
      line.match(/^__CF_SCALAR_(\d+)_([A-Za-z_]\w*)__([\s\S]*)$/);
    if (scalar) {
      steps.push({line: Number(scalar[1]), event: 'assignment', variables: [{name: scalar[2], value: scalar[3]}]});
      continue;
    }
    if (language === 'ruby' && line.startsWith('__CODEFIELD_STEP__')) {
      try {
        const step = JSON.parse(line.slice('__CODEFIELD_STEP__'.length));
        // Ruby's TracePoint line hook fires before the line executes. Keep the
        // snapshot, but mark it as a before-line observation so the canonical
        // story does not claim the next assignment already happened.
        if (step.event === 'line') step.semantics = 'before';
        steps.push(step);
      } catch { output.push(line); }
      continue;
    }
    const structured = line.match(/^\[step (\d+)\] (\{.*\})$/);
    if (structured) {
      try {
        const payload = JSON.parse(structured[2]);
        const variables = [];
        let event = 'assignment', result;
        for (const [name, value] of Object.entries(payload)) {
          if (name === 'Condition') {
            event = 'condition';
            result = decoded(value);
            continue;
          }
          if (name === 'Return') {
            event = 'return';
            result = decoded(value);
            continue;
          }
          if (name === 'Iteration') {
            event = 'iteration';
            result = decoded(value);
            continue;
          }
          variables.push({name, value: String(value)});
        }
        steps.push({
          line: Number(structured[1]),
          event,
          variables,
          ...(result === undefined ? {} : {result})
        });
        continue;
      } catch {
        output.push(line);
        continue;
      }
    }
    const js = line.match(/^\[step (\d+)\] ([^:]+): (.*)$/);
    const ruby = line.match(/^\[line (\d+)\] (.*)$/);
    if (js) {
      const variables = [];
      for (const part of js[3].split(/, (?=[\w$]+ = )/)) {
        const match = part.match(/^([\w$]+) = (.*)$/);
        if (match) variables.push({name: match[1], value: match[2]});
      }
      steps.push({line: Number(js[1]), event: js[2], variables});
    } else if (ruby) {
      steps.push({line: Number(ruby[1]), event: 'line', semantics: 'before', variables: [{name: 'Local values', value: ruby[2]}]});
    } else if (line) {
      output.push(line);
    }
  }
  return {steps, output: output.join('\n')};
}

/**
 * Run and record one editor session. The returned trace is canonical and the
 * UI only stores/reads it through the editor model.
 */
export async function recordExecution(editor, language, sourceOverride, {signal} = {}) {
  const source = sourceOverride === undefined ? editor.getValue() : String(sourceOverride);
  let code = source;
  if (language === 'javascript') code = instrumentPracticeJavaScript(source, true).code;
  if (language === 'ruby') code = instrumentRubyStructured(source);
  if (!['ruby', 'javascript'].includes(language)) code = instrumentScalars(language, source);
  let result = await runProgram(language, code, {signal});
  // Instrumentation inserts probe lines into the source. If compilation fails,
  // retry the learner's own source so rustc's coordinates still point at the
  // editor, not at generated probes.
  const compileFailure = result.phase === 'compile'
    || Boolean(result.diagnostics?.length)
    || /(?:^|\n)error(?:\[[A-Z]\d{4}\])?:/.test(result.stderr || '')
    || rustCompilerBaseline({...result, ok: false, language}, language) !== null;
  if (!result.ok && code !== source && compileFailure) result = await runProgram(language, source, {signal});
  const parsed = parseRuntimeOutput(result.output || '', language);
  const inferred = [...inferVariables(source, source.length, language)];
  const errorText = result.ok ? '' : displayErrorText(result) || result.error || '';
  const trace = buildTrace({
    language,
    source,
    rawSteps: parsed.steps,
    output: parsed.output,
    error: errorText,
    limits: {steps: 120}
  });
  return {
    trace,
    source,
    output: parsed.output,
    error: errorText,
    stderr: result.stderr || '',
    diagnostics: result.diagnostics,
    errorInfo: result.errorInfo,
    officialRaw: result.officialRaw,
    officialMapped: result.officialMapped,
    official: result.official,
    compilerFailure: rustCompilerBaseline(result, language) !== null,
    inferred
  };
}
