// Trace disclosure model.
//
// Pure projection of one canonical scene or walkthrough beat into three
// progressive views: Now (compact), State (variables, stack, diff), and Model
// (heap, references, timeline, facts). It never executes code and never invents
// values that the scene does not contain.

export const TRACE_DISCLOSURE_LEVELS = Object.freeze([
  {id: 'now', label: 'Now', rank: 1, description: 'Line, change, key value, and output.'},
  {id: 'state', label: 'State', rank: 2, description: 'Variables, call stack, and before/current changes.'},
  {id: 'model', label: 'Model', rank: 3, description: 'Heap objects, references, timeline, and trace facts.'}
]);

const LEVEL_IDS = TRACE_DISCLOSURE_LEVELS.map(item => item.id);
const LEVEL_BY_ID = new Map(TRACE_DISCLOSURE_LEVELS.map(item => [item.id, item]));
const UNKNOWN_TEXT = /^(?:unknown|unavailable|optimized out|<unknown>|n\/a)$/i;

function cleanText(value, limit = 700) {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, limit);
}

function normalizeLevel(level) {
  if (typeof level === 'number') {
    return TRACE_DISCLOSURE_LEVELS.find(item => item.rank === level)?.id || 'now';
  }
  const text = cleanText(level, 20).toLowerCase();
  return LEVEL_BY_ID.has(text) ? text : 'now';
}

function rankOf(level) {
  return LEVEL_BY_ID.get(normalizeLevel(level))?.rank || 1;
}

function valueText(value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (typeof value === 'object') {
    if (typeof value.display === 'string') return value.display;
    if (typeof value.value === 'string') return value.value;
    if (typeof value.text === 'string') return value.text;
    try { return JSON.stringify(value); } catch { return ''; }
  }
  return String(value);
}

function isUnknownVariable(item) {
  if (!item || typeof item !== 'object') return true;
  if (item.missing === true || item.unknown === true || item.optimizedOut === true) return true;
  const raw = valueText(item);
  return !raw || UNKNOWN_TEXT.test(raw.trim());
}

function normalizeVariable(item, fallbackName = '') {
  if (!item || typeof item !== 'object') {
    return {name: cleanText(fallbackName, 80) || 'value', value: 'unknown', missing: true, changed: false};
  }
  const missing = isUnknownVariable(item);
  return {
    name: cleanText(item.name, 80) || cleanText(fallbackName, 80) || 'value',
    value: missing ? 'unknown' : cleanText(valueText(item), 500),
    missing,
    changed: item.changed === true
  };
}

function variableList(value) {
  if (Array.isArray(value)) return value.filter(item => item && typeof item === 'object');
  if (value && typeof value === 'object') {
    return Object.entries(value).map(([name, item]) => (
      item && typeof item === 'object' && !Array.isArray(item)
        ? {name, ...item}
        : {name, value: item}
    ));
  }
  return [];
}

function normalizeVariables(scene) {
  return variableList(scene.variables ?? scene.vars ?? scene.step?.variables ?? scene.step?.snapshot?.vars)
    .filter(item => item && !String(item.name || '').startsWith('__'))
    .map((item, index) => normalizeVariable(item, `value-${index + 1}`));
}

function previousVariables(scene) {
  const previous = scene.previous || scene.previousStep || null;
  return variableList(
    scene.previousVariables
    ?? previous?.variables
    ?? previous?.snapshot?.vars
  ).filter(item => item && !String(item.name || '').startsWith('__'))
    .map((item, index) => normalizeVariable(item, `value-${index + 1}`));
}

function normalizeCodeLine(scene) {
  const line = Number(scene.activeLine ?? scene.line ?? scene.step?.line);
  const source = typeof scene.source === 'string' ? scene.source : '';
  const lines = source ? source.split(/\r?\n/) : [];
  const fromCode = (() => {
    const code = scene.code;
    if (typeof code === 'string') return code.split(/\r?\n/)[0] || '';
    if (Array.isArray(code)) {
      const active = code.find(row => row?.active) || code[0];
      return cleanText(active?.text ?? active?.code ?? '', 240);
    }
    if (code && Array.isArray(code.lines)) {
      const active = code.lines.find(row => row?.active) || code.lines[0];
      return cleanText(active?.text ?? active?.code ?? '', 240);
    }
    return '';
  })();
  const fromSource = Number.isInteger(line) && line > 0 ? cleanText(lines[line - 1] || '', 240) : '';
  const explicit = cleanText(scene.codeLine ?? scene.lineText ?? scene.step?.code ?? '', 240);
  return {
    activeLine: Number.isInteger(line) && line > 0 ? line : (scene.code ? 1 : 0),
    codeLine: explicit || fromCode || fromSource
  };
}

function storyText(scene) {
  const explanation = scene.valueExplanation;
  const explainText = typeof explanation === 'string'
    ? explanation
    : (explanation && typeof explanation === 'object'
      ? cleanText(explanation.text || explanation.summary || explanation.detail || explanation.title || '', 400)
      : '');
  return cleanText(scene.story || scene.note || explainText || scene.note || '', 500);
}

function eventText(scene) {
  return cleanText(scene.eventLabel || scene.label || scene.event || '', 80) || 'line';
}

function outputText(scene) {
  const raw = scene.output ?? scene.result ?? '';
  return cleanText(raw, 600);
}

function keyValueFor(now, variables) {
  const explicit = cleanText(now.keyValue ?? '', 300);
  if (explicit) return explicit;
  const changed = variables.find(item => item.changed && !item.missing);
  if (changed) return `${changed.name} = ${changed.value}`;
  const known = variables.find(item => !item.missing);
  if (known) return `${known.name} = ${known.value}`;
  return '';
}

function normalizeFrames(scene) {
  const raw = scene.callStack ?? scene.stack ?? scene.frames ?? [];
  const list = Array.isArray(raw) ? raw : [];
  return list
    .filter(item => item && typeof item === 'object')
    .map((item, index) => ({
      name: cleanText(item.name || item.function || item.fn || item.label || '', 80) || `frame ${index + 1}`,
      line: Number.isInteger(Number(item.line)) && Number(item.line) > 0 ? Number(item.line) : 0
    }))
    .filter(item => item.name);
}

function buildDiff(variables, beforeVariables) {
  const previous = new Map(beforeVariables.map(item => [item.name, item]));
  const current = new Map(variables.map(item => [item.name, item]));
  const diff = [];
  for (const item of variables) {
    const old = previous.get(item.name);
    if (item.changed || (old && old.value !== item.value) || !old) {
      diff.push({
        name: item.name,
        before: old ? old.value : '',
        after: item.value,
        changed: true,
        ...(item.missing ? {unknown: true} : {})
      });
    }
  }
  for (const old of beforeVariables) {
    if (!current.has(old.name)) {
      diff.push({name: old.name, before: old.value, after: '', changed: true, removed: true});
    }
  }
  return diff.slice(0, 24);
}

function normalizeHeap(scene) {
  const raw = scene.heap ?? scene.objects ?? scene.heapObjects ?? [];
  const list = Array.isArray(raw) ? raw : [];
  return list
    .filter(item => item && typeof item === 'object')
    .map((item, index) => ({
      id: cleanText(item.id ?? item.ref ?? item.address ?? '', 80) || `object-${index + 1}`,
      type: cleanText(item.type ?? item.kind ?? '', 60),
      label: cleanText(item.label ?? item.name ?? '', 120),
      value: (() => {
        const missing = item.missing === true || item.unknown === true;
        const text = missing ? 'unknown' : cleanText(valueText(item), 400);
        return text || 'unknown';
      })(),
      missing: item.missing === true || item.unknown === true || !valueText(item)
    }))
    .slice(0, 60);
}

function normalizeReferences(scene) {
  const raw = scene.references ?? scene.aliases ?? scene.refs ?? [];
  const list = Array.isArray(raw) ? raw : [];
  return list
    .filter(item => item && typeof item === 'object')
    .map(item => ({
      from: cleanText(item.from ?? item.name ?? item.source ?? '', 120),
      to: cleanText(item.to ?? item.target ?? item.ref ?? '', 120),
      label: cleanText(item.label ?? item.kind ?? '', 80)
    }))
    .filter(item => item.from || item.to)
    .slice(0, 60);
}

function normalizeTimeline(scene, activeIndex) {
  const raw = scene.trail ?? scene.timeline ?? [];
  const list = Array.isArray(raw) ? raw : [];
  return list
    .filter(item => item && typeof item === 'object')
    .map((item, index) => ({
      index: Number.isInteger(Number(item.index)) ? Number(item.index) : index,
      line: Number.isInteger(Number(item.line)) ? Number(item.line) : 0,
      event: cleanText(item.event ?? item.label ?? '', 60),
      changed: item.changed === true,
      active: item.active === true || (activeIndex !== null && Number(item.index) === activeIndex)
    }))
    .slice(-24);
}

function normalizeFacts(scene) {
  const raw = scene.facts ?? [];
  const facts = [];
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item === 'string') {
        const text = cleanText(item, 240);
        if (text) facts.push(text);
      } else if (item && typeof item === 'object') {
        const label = cleanText(item.label ?? item.name ?? '', 80);
        const value = cleanText(item.value ?? item.text ?? '', 240);
        if (label || value) facts.push(label && value ? `${label}: ${value}` : (label || value));
      }
    }
  } else if (raw && typeof raw === 'object') {
    for (const [label, value] of Object.entries(raw)) {
      const text = cleanText(value, 240);
      if (text) facts.push(`${cleanText(label, 80)}: ${text}`);
    }
  }
  return facts.slice(0, 20);
}

function factSummary(model) {
  const parts = [];
  if (model.heap.length) parts.push(`Heap objects: ${model.heap.length}.`);
  if (model.references.length) parts.push(`References: ${model.references.map(ref => [ref.from, ref.to].filter(Boolean).join(' -> ')).filter(Boolean).join(', ')}.`);
  if (model.timeline.length) parts.push(`Timeline has ${model.timeline.length} steps.`);
  for (const fact of model.facts) parts.push(fact.endsWith('.') ? fact : `${fact}.`);
  if (model.unknowns.length) parts.push(`Unknown values: ${model.unknowns.join(', ')}.`);
  return parts.join(' ');
}

function summaryFor(level, now, state, model) {
  const parts = [];
  parts.push(`Active line ${now.activeLine || 'unknown'}.`);
  parts.push(`${now.change || now.event}.`);
  if (now.keyValue) parts.push(`Key value: ${now.keyValue}.`);
  if (now.output) parts.push(`Output: ${now.output}.`);
  if (state) {
    if (state.variables.length) {
      parts.push(`Variables: ${state.variables.map(item => `${item.name} = ${item.value}`).join(', ')}.`);
    }
    if (state.callStack.length) {
      parts.push(`Call stack: ${state.callStack.map(frame => frame.line ? `${frame.name} at line ${frame.line}` : frame.name).join(' > ')}.`);
    }
    if (state.diff.length) {
      parts.push(`Changes: ${state.diff.map(item => item.removed
        ? `${item.name} removed`
        : `${item.name} ${item.before ? `from ${item.before} ` : ''}to ${item.after}`).join('; ')}.`);
    }
  }
  if (model) {
    const extra = factSummary(model);
    if (extra) parts.push(extra);
  }
  return parts.filter(Boolean).join(' ');
}

/**
 * Build the progressive disclosure view for one scene or beat.
 * Levels: now (default) -> state -> model. Higher levels include lower ones.
 */
export function buildTraceDisclosure(scene = {}, level = 'now') {
  const source = scene && typeof scene === 'object' ? scene : {};
  const resolvedLevel = normalizeLevel(level);
  const rank = rankOf(resolvedLevel);
  const variables = normalizeVariables(source);
  const before = previousVariables(source);
  const {activeLine, codeLine} = normalizeCodeLine(source);
  const change = storyText(source);
  const event = eventText(source);
  const output = outputText(source);
  const now = {
    activeLine,
    codeLine,
    event,
    change: change || (event === 'line' ? 'This line runs.' : `${event}.`),
    why: change,
    keyValue: '',
    output
  };
  now.keyValue = keyValueFor({keyValue: source.keyValue}, variables);
  if (!now.keyValue && source.result !== undefined && source.result !== null && source.result !== '') {
    now.keyValue = `result = ${cleanText(valueText(source.result), 300)}`;
  }

  let state = null;
  if (rank >= 2) {
    state = {
      variables,
      callStack: normalizeFrames(source),
      diff: buildDiff(variables, before)
    };
  }
  let model = null;
  if (rank >= 3) {
    model = {
      heap: normalizeHeap(source),
      references: normalizeReferences(source),
      timeline: normalizeTimeline(source, source.index ?? null),
      facts: normalizeFacts(source),
      unknowns: [...new Set([
        ...variables.filter(item => item.missing).map(item => item.name),
        ...before.filter(item => item.missing).map(item => item.name)
      ])]
    };
  }
  const result = {
    level: resolvedLevel,
    levels: TRACE_DISCLOSURE_LEVELS,
    now,
    state,
    model,
    summary: ''
  };
  result.summary = summaryFor(resolvedLevel, now, state, model);
  return result;
}

/** Structured plain-text summary for screen readers and aria-live regions. */
export function disclosureSummary(disclosure) {
  if (!disclosure || typeof disclosure !== 'object') return '';
  if (typeof disclosure.summary === 'string' && disclosure.summary) return disclosure.summary;
  if (disclosure.now) return summaryFor(disclosure.level, disclosure.now, disclosure.state, disclosure.model);
  const rebuilt = buildTraceDisclosure(disclosure, 'now');
  return rebuilt.summary;
}

/** The next detail level in the cycle Now -> State -> Model -> Now. */
export function nextDisclosureLevel(level) {
  const current = normalizeLevel(level);
  const index = LEVEL_IDS.indexOf(current);
  return LEVEL_IDS[(index + 1) % LEVEL_IDS.length];
}
