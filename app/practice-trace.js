// Practice runtimes emit one structured observation per line:
//
//   [step 3] {"nums":"[1, 2]", "count":"2"}          (JavaScript)
//   [line 3] {"nums": "[1, 2]", "Return": "2"}       (Python/Ruby)
//
// This adapter turns those observations into the same Trace 2.0 envelope used
// by every other editor surface. It never reads the formatted log itself as a
// second trace model; the canonical steps are the only objects handed to the UI.

import { buildTrace } from '../src/trace-normalize.js';

const OBSERVATION = /^\[(?:step|line) (\d+)\] (.*)$/;

function withoutLineComment(line) {
  const text = String(line ?? '');
  let quote = '';
  let escaped = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (escaped) { escaped = false; continue; }
    if (char === '\\') { escaped = true; continue; }
    if (quote) { if (char === quote) quote = ''; continue; }
    if (char === '"' || char === "'") { quote = char; continue; }
    if (char === '#') return text.slice(0, index);
  }
  return text;
}

function alternativeBetween(lines, fromLine, toLine, indent) {
  if (!(toLine > fromLine)) return false;
  for (let number = fromLine + 1; number < toLine; number += 1) {
    const raw = withoutLineComment(lines[number - 1] || '');
    if (!raw.trim()) continue;
    if ((raw.match(/^\s*/) || [''])[0].length !== indent) continue;
    if (/^(?:else\b|elif\b|elsif\b|except\b|finally\b)/.test(raw.trim())) return true;
  }
  return false;
}

function inferredCondition(source, steps, index) {
  const step = steps[index];
  if (!step || step.event !== 'line') return null;
  const lines = String(source ?? '').replace(/\r\n?/g, '\n').split('\n');
  const text = withoutLineComment(lines[step.line - 1] || '');
  const match = text.match(/^\s*(if|elsif|elif|unless|while|until)\b(.*)$/);
  if (!match) return null;
  // An inline body cannot be distinguished from the condition by line events.
  const alternative = match[1] === 'elsif' || match[1] === 'elif';
  if (/\bthen\b\s*\S/.test(match[2]) || (!alternative && /:\s*\S/.test(match[2]))) return null;
  let next = null;
  for (let cursor = index + 1; cursor < steps.length; cursor += 1) {
    if (steps[cursor].line !== step.line) { next = steps[cursor]; break; }
  }
  if (!next) return null;
  const nextText = withoutLineComment(lines[next.line - 1] || '');
  const indent = (text.match(/^\s*/) || [''])[0].length;
  const nextIndent = (nextText.match(/^\s*/) || [''])[0].length;
  // A line hook can skip the `else:` header and land on the first line of the
  // else body. Any alternative-branch header between the two lines means the
  // guarded body did not run.
  const exits = /^\s*(?:else|elsif|elif|end|\})\b/.test(nextText)
    || alternativeBetween(lines, step.line, next.line, indent);
  // TRUE is the condition's truth value. For if/while the body ran only when
  // the condition held; unless/until invert that.
  const branchRan = !exits && nextIndent > indent;
  const truth = match[1] === 'unless' || match[1] === 'until' ? !branchRan : branchRan;
  return {truth, text: text.trim().replace(/\s+/g, ' ')};
}

export function rawPracticeSteps(logs, language = '', source = '') {
  const lines = Array.isArray(logs) ? logs : String(logs ?? '').split(/\r?\n/);
  const steps = [];
  let lastStep = null;
  const lineHook = language === 'ruby' || language === 'python';
  for (const line of lines) {
    if (String(line).startsWith('__CODEFIELD_CASE__')) break;
    const match = OBSERVATION.exec(String(line));
    if (!match) {
      const text = String(line);
      if (lastStep && text.trim()) lastStep.outputDelta = (lastStep.outputDelta || '') + text + '\n';
      continue;
    }
    let values;
    try { values = JSON.parse(match[2]); } catch { continue; }
    if (!values || typeof values !== 'object' || Array.isArray(values)) continue;
    let event = lineHook ? 'line' : 'assignment';
    let result;
    const variables = [];
    for (const [name, value] of Object.entries(values)) {
      if (name === 'Return') { event = 'return'; result = value; continue; }
      if (name === 'Iteration') { event = 'iteration'; result = value; continue; }
      if (name === 'Condition') { event = 'condition'; result = value; continue; }
      variables.push({ name, value });
    }
    const step = { line: Number(match[1]), event, variables, ...(lineHook && event === 'line' ? { semantics: 'before' } : {}), ...(result === undefined ? {} : { result }) };
    steps.push(step);
    lastStep = step;
    if (steps.length >= 120) break;
  }
  // Ruby and Python line hooks do not expose the evaluated condition. The next
  // executed line still tells us which side of a simple branch was taken, so
  // enrich those canonical observations instead of duplicating the runtime.
  if (!lineHook) return steps;
  return applyInferredConditions(source, steps);
}

/**
 * Line-hook runtimes do not expose the evaluated condition. The next executed
 * line still tells us which side of a simple branch was taken, so enrich line
 * observations with condition events before the canonical trace is built.
 */
export function applyInferredConditions(source, steps) {
  if (!Array.isArray(steps)) return [];
  for (let index = 0; index < steps.length; index += 1) {
    const condition = inferredCondition(source, steps, index);
    if (condition) {
      steps[index] = {...steps[index], event: 'condition', result: condition.truth, inferred: true};
    }
  }
  return steps;
}

export function traceFromPracticeLogs(logs, language, source, options = {}) {
  const rawSteps = rawPracticeSteps(logs, language, source);
  if (!rawSteps.length) return null;
  return buildTrace({
    language,
    source,
    rawSteps,
    limits: { steps: 120, ...(options.limits || {}) }
  });
}
