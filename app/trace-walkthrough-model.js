// Trace Walkthrough model.
//
// A walkthrough is a sequence of beats taken from the same canonical trace the
// editor already renders. The model only selects and annotates beats; it does
// not execute code, invent values, or animate a separate transcript.

export const WALKTHROUGH_BEAT_LIMIT = 12;

function cleanText(value, limit = 400) {
  return String(value ?? '').trim().slice(0, limit);
}

function noteFor(sourceLine, notes) {
  const line = String(sourceLine || '');
  for (const note of Array.isArray(notes) ? notes : []) {
    const match = cleanText(note?.match, 120);
    if (match && line.includes(match)) return cleanText(note.text, 400);
  }
  return '';
}

function fallbackBeats(source, notes, limit) {
  return String(source || '')
    .split('\n')
    .map((text, index) => ({index: index + 1, text: text.trim()}))
    .filter(row => row.text && !/^[})\]?,;]+$/.test(row.text) && !row.text.startsWith('//'))
    .slice(0, Math.min(8, limit))
    .map(row => ({
      line: row.index,
      code: row.text,
      variables: [],
      event: 'line',
      result: undefined,
      note: noteFor(row.text, notes),
      stack: null,
      output: null,
      hasPreviousStep: false,
      previousVariables: [],
      traceIndex: null
    }));
}

/** Select a readable set of beats from a canonical trace. */
export function planWalkthrough(source, steps = [], {notes = [], limit = WALKTHROUGH_BEAT_LIMIT} = {}) {
  const code = String(source ?? '');
  const lines = code.split('\n');
  const budget = Math.max(3, Math.min(20, Number(limit) || WALKTHROUGH_BEAT_LIMIT));
  const usable = (Array.isArray(steps) ? steps : []).filter(step =>
    Number.isInteger(step?.line) && step.line >= 1 && step.line <= lines.length);
  const chosen = [];
  const seenLines = new Set();
  for (const step of usable) {
    if (seenLines.has(step.line)) continue;
    if (chosen.length >= budget) break;
    seenLines.add(step.line);
    chosen.push(step);
  }
  const lastStep = usable.at(-1);
  if (lastStep && chosen.length && !chosen.some(step => step.line === lastStep.line)) {
    chosen[chosen.length - 1] = lastStep;
  }
  // A final step that printed output can share a line with an earlier beat.
  // Keep that real recording so the output is visible on demand rather than
  // hiding it behind line de-duplication.
  if (lastStep && chosen.length && !chosen.includes(lastStep) && chosen.length < budget
      && typeof lastStep.outputDelta === 'string' && lastStep.outputDelta.trim()) {
    chosen.push(lastStep);
  }
  if (!chosen.length) {
    return {
      code,
      lines,
      beats: fallbackBeats(code, notes, budget),
      stepCount: 0,
      source: 'code'
    };
  }
  const rawSteps = Array.isArray(steps) ? steps : [];
  const readVariables = step => {
    const raw = Array.isArray(step?.variables) ? step.variables
      : Array.isArray(step?.snapshot?.vars) ? step.snapshot.vars : [];
    return raw
      .filter(item => item && item.name && !String(item.name).startsWith('__'))
      .slice(0, 12)
      .map(item => ({name: String(item.name), value: String(item.value ?? item.display ?? '')}));
  };
  const beats = chosen.map((step, index) => {
    const sourceLine = lines[step.line - 1] || '';
    // Canonical trace steps keep values in snapshot.vars with display strings;
    // raw adapter steps carry a flat variables list with value strings.
    const variables = readVariables(step);
    const rawIndex = rawSteps.indexOf(step);
    const previousStep = rawIndex > 0 ? rawSteps[rawIndex - 1] : null;
    const stack = Array.isArray(step.stack) ? step.stack
      : Array.isArray(step.snapshot?.stack) ? step.snapshot.stack
        : Array.isArray(step.callStack) ? step.callStack : null;
    return {
      line: step.line,
      code: sourceLine.trim(),
      variables,
      event: step.event || 'line',
      result: step.result,
      note: noteFor(sourceLine, notes),
      index,
      traceIndex: rawIndex >= 0 ? rawIndex : (Number.isInteger(step.index) ? step.index : null),
      stack,
      output: typeof step.outputDelta === 'string' ? step.outputDelta : null,
      hasPreviousStep: Boolean(previousStep),
      previousVariables: previousStep ? readVariables(previousStep) : []
    };
  });
  return {
    code,
    lines,
    beats,
    stepCount: usable.length,
    source: 'trace'
  };
}

/** Build the small focus window shown beside the narrative. */
export function beatWindow(beat, lines, radius = 2) {
  const source = Array.isArray(lines) ? lines : [];
  const center = Number(beat?.line) || 1;
  const start = Math.max(1, center - radius);
  const end = Math.min(source.length, center + radius);
  const rows = [];
  for (let line = start; line <= end; line += 1) {
    rows.push({line, text: source[line - 1] || '', active: line === center});
  }
  return rows;
}
