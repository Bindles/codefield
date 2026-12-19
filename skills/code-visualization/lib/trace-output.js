// Runtime output parsing and condition inference for the code-visualization skill.
//
// parseRuntimeOutput is extracted from Codefield app/record-trace.js.
// withoutLineComment, inferredCondition and applyInferredConditions are
// extracted from Codefield app/practice-trace.js. No imports, no DOM.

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
      steps[index] = {...steps[index], event: 'condition', result: condition.truth};
    }
  }
  return steps;
}
