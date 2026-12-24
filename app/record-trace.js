import {instrumentScalars} from './scalar-trace.js';
import {runNativeCode} from './bootdev-runners.js';
import {runProgram} from './languages.js';
import {instrumentRubyStructured, instrumentPracticeJavaScript, instrumentPythonStructured} from './trace.js';
import {applyInferredConditions} from './practice-trace.js';
import {buildTrace} from '../src/trace-normalize.js';
import {inferVariables} from '../src/inference.js';
import {displayErrorText} from '../src/official-error.js';
import {rustCompilerBaseline} from '../src/compiler-baseline.js';
import {createStepEvents} from './step-events.js';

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
  for (const rawLine of String(text ?? '').split('\n')) {
    const line = rawLine.endsWith('\r') ? rawLine.slice(0, -1) : rawLine;
    const scalar = (language === 'c' && line.match(/^\[step\] L(\d+) (\w+) = (-?\d+)$/)) ||
      line.match(/^__CF_SCALAR_(\d+)_([A-Za-z_]\w*)__([\s\S]*)$/);
    if (scalar) {
      steps.push({line: Number(scalar[1]), event: 'assignment', variables: [{name: scalar[2], value: scalar[3]}]});
      continue;
    }
    if (line.startsWith('__CODEFIELD_STEP__')) {
      try {
        const step = JSON.parse(line.slice('__CODEFIELD_STEP__'.length));
        // Structured Ruby and Python tracers flush each line when the next
        // event arrives, so these snapshots are post-line observations.
        steps.push(step);
      } catch { output.push(line); }
      continue;
    }
    const structured = line.match(/^\[step (\d+)\] (\{.*\})$/);
    if (structured) {
      try {
        const payload = JSON.parse(structured[2]);
        const variables = [];
        let event = '', result, resultFound = false, stack = null, error = null, explicitEvent = false;
        for (const [name, value] of Object.entries(payload)) {
          if (name === '__event') {
            if (typeof value === 'string' && value) { event = value; explicitEvent = true; }
            continue;
          }
          if (name === '__stack') {
            if (Array.isArray(value) && value.length) stack = value;
            continue;
          }
          if (name === '__result') { result = decoded(value); resultFound = true; continue; }
          if (name === '__error') { if (value && typeof value === 'object' && !Array.isArray(value)) error = value; continue; }
          if (name.startsWith('__')) continue;
          if (name === 'Condition') {
            if (!explicitEvent) event = 'condition';
            result = decoded(value); resultFound = true;
            continue;
          }
          if (name === 'Return') {
            if (!explicitEvent) event = 'return';
            result = decoded(value); resultFound = true;
            continue;
          }
          if (name === 'Iteration') {
            if (!explicitEvent) event = 'iteration';
            result = decoded(value); resultFound = true;
            continue;
          }
          variables.push({name, value: String(value)});
        }
        if (!event) event = 'assignment';
        steps.push({
          line: Number(structured[1]),
          event,
          variables,
          ...(resultFound ? {result} : {}),
          ...(stack ? {stack} : {}),
          ...(error ? {error} : {})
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
export async function recordExecution(editor, language, sourceOverride, {
  signal,
  lessonId = '',
  fixtureId = '',
  sectionIndex = -1,
  execute,
  sqlFactory
} = {}) {
  const source = sourceOverride === undefined ? editor.getValue() : String(sourceOverride);
  const nativeLanguage = language === 'shell' ? 'bash' : language;
  if (['bash', 'git', 'sql'].includes(nativeLanguage)) {
    const native = await runNativeCode(language, source, {
      signal, lessonId, fixtureId, sectionIndex, sqlFactory
    });
    const errorText = native.ok ? '' : native.error || 'The example failed.';
    const trace = buildTrace({
      language,
      source,
      rawSteps: native.steps || [],
      output: native.output || '',
      error: errorText,
      limits: {steps: 120}
    });
    const stepEvents = createStepEvents({source, language, trace});
    return {
      trace,
      stepEvents,
      source,
      output: native.output || '',
      error: errorText,
      stderr: native.stderr || '',
      diagnostics: native.diagnostics,
      errorInfo: undefined,
      inferred: []
    };
  }
  let code = source;
  if (language === 'javascript') code = instrumentPracticeJavaScript(source, true).code;
  if (language === 'ruby') code = instrumentRubyStructured(source);
  if (language === 'python') code = instrumentPythonStructured(source);
  if (!['ruby', 'javascript', 'python'].includes(language)) code = instrumentScalars(language, source);
  const runner = typeof execute === 'function'
    ? execute
    : (lang, program, options) => runProgram(lang, program, options);
  let result = await runner(language, code, {signal});
  // Instrumentation inserts probe lines into the source. If compilation fails,
  // retry the learner's own source so rustc's coordinates still point at the
  // editor, not at generated probes.
  const compileFailure = result.phase === 'compile'
    || Boolean(result.diagnostics?.length)
    || /(?:^|\n)error(?:\[[A-Z]\d{4}\])?:/.test(result.stderr || '')
    || rustCompilerBaseline({...result, ok: false, language}, language) !== null;
  if (!result.ok && code !== source && compileFailure) result = await runner(language, source, {signal});
  const parsed = parseRuntimeOutput(result.output || '', language);
  if (language === 'ruby' || language === 'python') applyInferredConditions(source, parsed.steps);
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
  const stepEvents = createStepEvents({source, language, trace});
  return {
    trace,
    stepEvents,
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
