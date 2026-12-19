// Pure layout model for the Trace Atlas.
//
// The atlas is a map of one recorded run, not another trace parser. It reads
// the canonical step envelope and turns it into lanes, points, and nested
// source regions. Keeping this module DOM-free makes the whole-picture layout
// testable without a browser.

export const ATLAS_LAYOUT = Object.freeze({
  row: 30,
  top: 42,
  codeLeft: 16,
  codeWidth: 310,
  mapGap: 54,
  stepGap: 58,
  minWidth: 620,
  minHeight: 300
});

const TONES = Object.freeze({
  start: 'slate',
  line: 'slate',
  condition: 'gold',
  iteration: 'lilac',
  assignment: 'mint',
  mutation: 'mint',
  call: 'lilac',
  return: 'lilac',
  output: 'blue',
  exception: 'coral',
  end: 'slate'
});

export const ATLAS_TONES = TONES;

export function eventTone(event) {
  return TONES[event] || 'slate';
}

export function atlasLines(source) {
  return String(source ?? '').replace(/\r\n?/g, '\n').split('\n');
}

function squash(value, length = 46) {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  return text.length > length ? text.slice(0, Math.max(1, length - 1)) + '…' : text;
}

function blockKind(text) {
  const line = String(text ?? '').trim();
  if (/^(?:async\s+)?(?:def|function|class|module|struct|impl|fn|func)\b/.test(line)) return 'scope';
  if (/^(?:for|while|until|loop|each|times|map|filter|reduce|do)\b/.test(line)) return 'loop';
  if (/\.\s*(?:each(?:_with_index|_with_object|_char|_byte|_line|_index|_key|_value|_pair|_entry)?|times|map|flat_map|select|filter|reject|reduce|inject|upto|downto|step|forEach|collect)\b/.test(line)) return 'loop';
  if (/^(?:if|unless|case|switch|when|else|elsif|try|catch|rescue|ensure)\b/.test(line)) return 'branch';
  return null;
}

function blockLabel(text) {
  const line = String(text ?? '').trim();
  if (!line) return '';
  const kind = blockKind(line);
  if (!kind) return '';
  return squash(line.replace(/[{(:]\s*$/, ''), 34);
}

/**
 * Infer nested source regions from indentation. This is intentionally a
 * structural sketch, not a language parser: it never executes source and
 * never invents a frame or call path.
 */
export function atlasBlocks(lines) {
  const stack = [];
  const blocks = [];
  let previous = null;

  function closeAt(index) {
    while (stack.length) {
      const block = stack.pop();
      if (index < block.start) continue;
      blocks.push({ ...block, end: Math.max(block.start, index) });
    }
  }

  for (let index = 0; index < lines.length; index++) {
    const raw = lines[index];
    if (!raw.trim()) continue;
    const indent = raw.match(/^\s*/)[0].replace(/\t/g, '  ').length;
    if (!previous) {
      previous = { index, indent };
      continue;
    }
    if (indent > previous.indent) {
      stack.push({
        depth: stack.length,
        indent,
        start: index,
        header: previous.index,
        kind: blockKind(lines[previous.index]) || 'scope',
        label: blockLabel(lines[previous.index]) || 'block'
      });
    } else if (indent < previous.indent) {
      while (stack.length && indent < stack[stack.length - 1].indent) {
        const block = stack.pop();
        blocks.push({ ...block, end: Math.max(block.start, previous.index) });
      }
    }
    previous = { index, indent };
  }
  closeAt(lines.length - 1);
  return blocks
    .map(block => ({
      ...block,
      // Include the header line in the visible region when there is one.
      yStart: Math.max(0, (block.header ?? block.start)) * ATLAS_LAYOUT.row,
      yEnd: (Math.max(block.start, block.end) + 1) * ATLAS_LAYOUT.row
    }))
    .sort((a, b) => a.start - b.start || a.depth - b.depth);
}

function stepLine(step, fallback) {
  const line = Number(step?.line);
  return Number.isInteger(line) && line > 0 ? line : fallback;
}

/**
 * Turn a canonical trace into one stable scene.
 *
 * x is execution order. y is the source line. Repeated visits to one line
 * therefore stack into a horizontal constellation, which is the whole-run
 * pattern a caret in a text editor cannot show.
 */
export function buildAtlasModel({ trace = null, steps = [], source = '' } = {}) {
  const recordedSource = trace && typeof trace.source === 'string' ? trace.source : '';
  const text = recordedSource || String(source ?? '');
  const lines = atlasLines(text);
  const blocks = atlasBlocks(lines);
  const list = Array.isArray(steps) ? steps.filter(step => step && typeof step === 'object') : [];
  const layout = ATLAS_LAYOUT;
  const maxLine = Math.max(1, lines.length);
  let lastLine = 1;
  const loopHeaders = new Set(
    blocks.filter(block => block.kind === 'loop').map(block => Math.max(0, block.header ?? block.start) + 1)
  );
  const points = list.map((step, index) => {
    const rawEvent = String(step?.event || '').toLowerCase();
    const rawLine = Number(step?.line);
    // Synthetic start/end beats bookend a run; they are not source-line visits.
    const observedLine = rawEvent !== 'start' && rawEvent !== 'end' && Number.isInteger(rawLine) && rawLine > 0
      ? Math.min(maxLine, rawLine)
      : null;
    const line = observedLine ?? Math.min(maxLine, lastLine);
    if (observedLine !== null) lastLine = observedLine;
    return {
      ...step,
      atlasIndex: index,
      line,
      observedLine,
      loopHeader: observedLine !== null && loopHeaders.has(observedLine),
      x: layout.codeWidth + layout.mapGap + index * layout.stepGap,
      y: layout.top + (line - 1) * layout.row,
      tone: eventTone(step.event),
      changed: Array.isArray(step.changes) && step.changes.length > 0
    };
  });

  for (const block of blocks) {
    block.visits = points.filter(point => {
      if (point.observedLine === null) return false;
      const line = point.observedLine - 1;
      return line >= Math.max(0, block.header ?? block.start) && line <= block.end;
    }).length;
  }

  const visited = new Set(points.filter(point => point.observedLine !== null).map(point => point.observedLine));
  const lineMap = new Map();
  points.forEach((point, pointIndex) => {
    if (point.observedLine === null) return;
    const line = point.observedLine;
    let stat = lineMap.get(line);
    if (!stat) {
      stat = { line, visits: 0, firstIndex: pointIndex, indexes: [] };
      lineMap.set(line, stat);
    }
    stat.visits += 1;
    stat.indexes.push(pointIndex);
  });
  const lineStats = [...lineMap.values()].sort((a, b) => a.line - b.line);
  const values = new Set();
  let changes = 0;
  let exceptions = 0;
  for (const point of points) {
    for (const variable of point.snapshot?.vars || point.variables || []) {
      if (variable && typeof variable.name === 'string') values.add(variable.name);
    }
    changes += Array.isArray(point.changes) ? point.changes.length : 0;
    if (point.event === 'exception' || point.error) exceptions++;
  }
  const loopBlocks = blocks.filter(block => block.kind === 'loop');
  const loopPasses = loopBlocks.reduce((max, block) => Math.max(max, block.visits || 0), 0);
  const width = Math.max(
    layout.minWidth,
    layout.codeWidth + layout.mapGap + Math.max(1, points.length) * layout.stepGap + 26
  );
  const height = Math.max(layout.minHeight, layout.top * 2 + maxLine * layout.row);

  return {
    trace,
    source: text,
    lines,
    lineStats,
    blocks,
    points,
    width,
    height,
    visitedLines: visited.size,
    maxLine,
    stats: {
      steps: points.length,
      lines: visited.size,
      variables: values.size,
      changes,
      exceptions,
      loopPasses,
      events: Object.fromEntries([...new Set(points.map(point => point.event))].map(event => [
        event,
        points.filter(point => point.event === event).length
      ]))
    }
  };
}

export function atlasPointPath(points) {
  if (!Array.isArray(points) || points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let index = 0; index < points.length - 1; index++) {
    const p0 = points[index - 1] || points[index];
    const p1 = points[index];
    const p2 = points[index + 1];
    const p3 = points[index + 2] || p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`;
  }
  return d;
}

export function atlasStepSummary(step) {
  if (!step) return '';
  const event = String(step.event || 'line');
  if (event === 'start') return 'Recording begins';
  if (event === 'end') return 'Recording ends';
  if (event === 'exception' || step.error) return step.error?.type || 'Exception';
  if (Array.isArray(step.changes) && step.changes.length) {
    const first = step.changes[0];
    const before = first.before?.display ?? '—';
    const after = first.after?.display ?? '—';
    return `${first.path}  ${before} → ${after}`;
  }
  const values = step.snapshot?.vars || step.variables || [];
  if (values.length) {
    const first = values[0];
    return `${first.name} = ${first.display ?? first.value ?? '—'}`;
  }
  if (step.result !== undefined && step.result !== null) {
    return `result ${step.result.display ?? step.result}`;
  }
  return step.story || event;
}

export function atlasStepLabel(step, index) {
  if (!step) return 'Step';
  const event = String(step.event || 'line').replace(/^\w/, letter => letter.toUpperCase());
  return `Step ${index + 1}: ${event}${step.line ? ' on line ' + step.line : ''}. ${atlasStepSummary(step)}`;
}

function numericDisplay(variable) {
  if (!variable || typeof variable.name !== 'string' || !variable.name || variable.name.startsWith('__')) return null;
  if (/^(?:bool|boolean)$/i.test(String(variable.type || ''))) return null;
  const raw = variable.display ?? variable.value;
  if (typeof raw === 'number') return Number.isFinite(raw) ? { value: raw, display: String(raw) } : null;
  if (typeof raw !== 'string') return null;
  const text = raw.trim();
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(text)) return null;
  const value = Number(text);
  if (!Number.isFinite(value)) return null;
  return { value, display: text };
}

/**
 * Compact numeric histories for tracking a value across the recorded run.
 * Only observed snapshots contribute; nothing is inferred or interpolated.
 */
export function atlasValueHistory(points) {
  const list = Array.isArray(points) ? points : [];
  const series = new Map();
  let order = 0;
  list.forEach((point, index) => {
    if (!point || typeof point !== 'object') return;
    const values = Array.isArray(point.snapshot?.vars)
      ? point.snapshot.vars
      : (Array.isArray(point.variables) ? point.variables : []);
    const seen = new Set();
    for (const variable of values) {
      if (!variable || typeof variable !== 'object' || seen.has(variable.name)) continue;
      seen.add(variable.name);
      const numeric = numericDisplay(variable);
      if (!numeric) continue;
      let item = series.get(variable.name);
      if (!item) {
        item = { name: variable.name, points: [], seenAt: order++ };
        series.set(variable.name, item);
      }
      const observed = point.observedLine === undefined ? point.line : point.observedLine;
      item.points.push({
        index,
        line: Number.isInteger(observed) ? observed : null,
        value: numeric.value,
        display: numeric.display
      });
    }
  });
  return [...series.values()]
    .filter(item => {
      if (item.points.length < 2) return false;
      return new Set(item.points.map(point => point.value)).size >= 2;
    })
    .map(item => ({
      name: item.name,
      points: item.points,
      min: Math.min(...item.points.map(point => point.value)),
      max: Math.max(...item.points.map(point => point.value)),
      distinct: new Set(item.points.map(point => point.value)).size,
      seenAt: item.seenAt
    }))
    .sort((a, b) => b.distinct - a.distinct || b.points.length - a.points.length || a.seenAt - b.seenAt)
    .slice(0, 4)
    .map(({ name, points: listPoints, min, max }) => ({ name, points: listPoints, min, max }));
}

export const ATLAS_EVENT_GROUPS = Object.freeze([
  Object.freeze({ id: 'changes', label: 'Changes' }),
  Object.freeze({ id: 'branch', label: 'Branch' }),
  Object.freeze({ id: 'loop', label: 'Loop' }),
  Object.freeze({ id: 'calls', label: 'Calls' }),
  Object.freeze({ id: 'error', label: 'Error' })
]);

function matchesEventGroup(point, group) {
  if (!point || typeof point !== 'object') return false;
  if (group === 'changes') return Boolean(point.changed) || (Array.isArray(point.changes) && point.changes.length > 0);
  if (group === 'branch') return point.event === 'condition';
  if (group === 'loop') return point.event === 'iteration' || point.loopHeader === true;
  if (group === 'calls') return point.event === 'call' || point.event === 'return';
  if (group === 'error') return point.event === 'exception' || Boolean(point.error);
  return false;
}

export function atlasEventCounts(points) {
  const list = Array.isArray(points) ? points : [];
  const counts = Object.fromEntries(ATLAS_EVENT_GROUPS.map(group => [group.id, 0]));
  for (const point of list) {
    for (const group of ATLAS_EVENT_GROUPS) {
      if (matchesEventGroup(point, group.id)) counts[group.id] += 1;
    }
  }
  return counts;
}

export function nextAtlasEventIndex(points, index, group) {
  const list = Array.isArray(points) ? points : [];
  if (!ATLAS_EVENT_GROUPS.some(item => item.id === group)) return -1;
  const matches = [];
  list.forEach((point, pointIndex) => {
    if (matchesEventGroup(point, group)) matches.push(pointIndex);
  });
  if (!matches.length) return -1;
  const numeric = Number(index);
  const current = Number.isFinite(numeric) ? Math.floor(numeric) : -1;
  return matches.find(pointIndex => pointIndex > current) ?? matches[0];
}
