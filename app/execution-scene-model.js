// Pure scene model for the execution visualizer.
//
// A scene is built only from canonical trace steps. It never parses runtime
// output, evaluates displayed values, or invents variables. The renderer can
// therefore draw the same scene for Practice, the LeetCode panel, and the
// editor overlay without each surface growing its own trace parser.

import {createStepEvents} from './step-events.js';
import {explainValueChanges} from './value-changes.js';
import {applyInferredConditions} from './practice-trace.js';

export const SCENE_EVENT_LABELS = Object.freeze({
  start: 'Start',
  line: 'Line',
  condition: 'Condition',
  iteration: 'Iteration',
  assignment: 'Assignment',
  mutation: 'Mutation',
  call: 'Call',
  return: 'Return',
  output: 'Output',
  exception: 'Exception',
  end: 'End'
});

export const SCENE_EVENT_TONES = Object.freeze({
  start: 'slate',
  line: 'slate',
  condition: 'gold',
  iteration: 'violet',
  assignment: 'mint',
  mutation: 'mint',
  call: 'violet',
  return: 'violet',
  output: 'blue',
  exception: 'coral',
  end: 'slate'
});

const MAX_CELLS = 14;
const MAX_VARIABLES = 8;

export function eventLabel(event) {
  return SCENE_EVENT_LABELS[event] || 'Line';
}

export function eventTone(event) {
  return SCENE_EVENT_TONES[event] || 'slate';
}

function textOf(value, fallback = '—') {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'object' && typeof value.display === 'string') return value.display;
  return String(value);
}

function unquote(text) {
  const value = String(text ?? '');
  if (value.length >= 2 && ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'")))) {
    return value.slice(1, -1);
  }
  return value;
}

/**
 * Split a flat array display into visual cells. Nested collections are left as
 * a readable collection card instead of pretending the renderer understands
 * their full structure.
 */
export function arrayCells(display) {
  const text = String(display ?? '').trim();
  if (!text.startsWith('[') || !text.endsWith(']')) return null;
  const body = text.slice(1, -1).trim();
  if (!body) return [];
  let quote = '';
  let escaped = false;
  let depth = 0;
  let current = '';
  const parts = [];
  for (const character of body) {
    if (escaped) {
      current += character;
      escaped = false;
      continue;
    }
    if (character === '\\') {
      current += character;
      escaped = true;
      continue;
    }
    if (quote) {
      current += character;
      if (character === quote) quote = '';
      continue;
    }
    if (character === '"' || character === "'") {
      current += character;
      quote = character;
      continue;
    }
    if (character === '[' || character === '{' || character === '(') depth++;
    if (character === ']' || character === '}' || character === ')') depth--;
    if (character === ',' && depth === 0) {
      parts.push(current.trim());
      current = '';
      continue;
    }
    current += character;
  }
  if (quote || depth !== 0 || body.includes('[') || body.includes('{')) return null;
  if (current.trim() || body.endsWith(',')) parts.push(current.trim());
  if (parts.length > 40) return null;
  return parts.slice(0, MAX_CELLS).map(part => {
    const clean = part.trim();
    if (!clean) return '·';
    return unquote(clean);
  });
}

/**
 * Describe one canonical variable descriptor as a small visual primitive.
 */
export function sceneValue(variable = {}) {
  const name = typeof variable.name === 'string' ? variable.name : 'value';
  const display = textOf(variable.display ?? variable.value);
  const type = String(variable.type || '');
  const info = {
    name,
    type: type || 'Value',
    display,
    changed: Boolean(variable.changed),
    previous: typeof variable.previous === 'string' ? variable.previous : '',
    shared: Boolean(variable.shared || variable.aliasOf || variable.sharesWith),
    aliasOf: typeof variable.aliasOf === 'string' ? variable.aliasOf : '',
    missing: Boolean(variable.missing),
    truncated: Boolean(variable.truncated)
  };

  const cells = arrayCells(display);
  if ((type === 'Array' || /^\[[\s\S]*\]$/.test(display)) && cells) {
    const size = Number.isInteger(variable.size) ? variable.size : cells.length;
    return {...info, kind: 'array', cells, size, label: size + (size === 1 ? ' item' : ' items')};
  }

  if (type === 'String' || /^(['"])[\s\S]*\1$/.test(display)) {
    const value = unquote(display);
    const characters = [...value].slice(0, MAX_CELLS);
    return {...info, kind: 'string', characters, size: [...value].length};
  }

  if (type === 'Integer' || type === 'Float' || type === 'BigInt' || /^-?\d+(?:\.\d+)?$/.test(display)) {
    const value = Number(display.replace(/_/g, ''));
    if (Number.isFinite(value)) {
      return {
        ...info,
        kind: 'number',
        number: value,
        magnitude: Math.max(0, Math.min(1, Math.log10(Math.abs(value) + 1) / 4))
      };
    }
  }

  if (type === 'Boolean' || display === 'true' || display === 'false' || display === 'True' || display === 'False') {
    return {...info, kind: 'boolean', boolean: /^true$/i.test(display)};
  }

  if (type === 'Map' || type === 'Set' || type === 'Object' || /^[\[{<]/.test(display)) {
    const size = Number.isInteger(variable.size) ? variable.size : null;
    return {...info, kind: 'collection', size, label: size === null ? 'collection' : size + (size === 1 ? ' entry' : ' entries')};
  }

  return {...info, kind: 'scalar'};
}

function variablesOf(step) {
  if (!step) return [];
  const snapshot = step.snapshot && Array.isArray(step.snapshot.vars) ? step.snapshot.vars : null;
  const list = snapshot || (Array.isArray(step.variables) ? step.variables : []);
  return list.filter(variable => variable && typeof variable.name === 'string');
}

function conditionTruth(value) {
  if (typeof value === 'boolean') return value;
  if (value && typeof value === 'object' && typeof value.display === 'string') return conditionTruth(value.display);
  if (typeof value === 'string') return !/^(?:false|0|nil|null|none|undefined)$/i.test(value.trim());
  if (typeof value === 'number') return value !== 0;
  return Boolean(value);
}

function conditionText(source, line) {
  const raw = String(source ?? '').replace(/\r\n?/g, '\n').split('\n')[Math.max(0, (Number(line) || 1) - 1)] || '';
  const text = raw.trim().replace(/\s+/g, ' ');
  if (!text) return 'Condition on line ' + line;
  const keyword = text.match(/^(if|elsif|unless|while|until)\b\s*/i);
  if (!keyword) return text;
  let expression = text.slice(keyword[0].length);
  if (expression.startsWith('(')) {
    let depth = 0;
    let end = -1;
    for (let index = 0; index < expression.length; index += 1) {
      if (expression[index] === '(') depth += 1;
      else if (expression[index] === ')') {
        depth -= 1;
        if (depth === 0) { end = index + 1; break; }
      }
    }
    if (end > 0) expression = expression.slice(0, end);
  } else {
    expression = expression.replace(/\s+(?:then\b|\{).*$/, '').replace(/:\s*$/, '');
  }
  expression = expression.trim();
  return expression ? keyword[1].toLowerCase() + ' ' + expression : text;
}

/**
 * Locate the loop that owns the active line. The descriptor is deliberately
 * syntactic: it only names variables that already appear in the canonical
 * snapshot, and it never evaluates the collection expression.
 */
export function loopDescriptor(source = '', line = 1) {
  const lines = String(source ?? '').replace(/\r\n?/g, '\n').split('\n');
  const active = Math.max(1, Math.min(lines.length || 1, Number(line) || 1));
  const first = Math.max(1, active - 10);
  for (let cursor = Math.min(active, lines.length); cursor >= first; cursor -= 1) {
    const text = lines[cursor - 1] || '';

    const python = text.match(/^\s*for\s+([A-Za-z_$][\w$]*)\s+in\s+(.+?)\s*:/);
    if (python) {
      return {
        line: cursor,
        parentName: (python[2].match(/[A-Za-z_$][\w$]*/) || [])[0] || '',
        itemNames: [python[1]],
        index: false
      };
    }

    const forOf = text.match(/\bfor\s*\(\s*(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s+of\s+([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)/);
    if (forOf) {
      return {
        line: cursor,
        parentName: (forOf[2].match(/[A-Za-z_$][\w$]*/) || [])[0] || '',
        itemNames: [forOf[1]],
        index: false
      };
    }

    const indexed = text.match(/\bfor\s*\(\s*(?:let|var|const)\s+([A-Za-z_$][\w$]*)\s*=\s*[^;]+;\s*[^;]*?([A-Za-z_$][\w$]*)\s*\.\s*length\b/);
    if (indexed) {
      return {
        line: cursor,
        parentName: indexed[2],
        itemNames: [indexed[1]],
        index: true
      };
    }

    const rubyFor = text.match(/\bfor\s+([A-Za-z_$][\w$]*)\s+in\s+([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)/);
    if (rubyFor) {
      return {
        line: cursor,
        parentName: (rubyFor[2].match(/[A-Za-z_$][\w$]*/) || [])[0] || '',
        itemNames: [rubyFor[1]],
        index: false
      };
    }

    // A literal collection can head a loop. Do not mistake an index such as
    // matrix[0] for a literal array: a bracket after an identifier is lookup.
    const method = text.match(/((?<![A-Za-z0-9_$\]\)])\[[^\]\n]*\]|[A-Za-z_$][\w$]*)(?:\s*\.\s*[A-Za-z_$][\w$]*[!?]?(?:\s*\([^)]*\))?)*\s*\.\s*(each(?:_with_index|_pair|_char|_entry)?|map|flat_map|select|filter|times|upto|downto|step|forEach)\b/);
    if (!method) continue;
    const name = method[2];
    const params = text.match(/(?:\bdo|\{)\s*\|([^|]+)\|/);
    let itemNames = params
      ? params[1].split(',').map(part => (part.trim().match(/^[A-Za-z_$][\w$]*/) || [])[0]).filter(Boolean)
      : [];
    if (!itemNames.length) {
      const callback = text.match(new RegExp('\\.\\s*' + name + '\\s*\\(\\s*(?:\\(\\s*)?([A-Za-z_$][\\w$]*)'));
      if (callback) itemNames = [callback[1]];
    }
    return {
      line: cursor,
      parentName: method[1].trim(),
      itemNames,
      index: false
    };
  }
  return null;
}

/**
 * Describe the expression executed on the loop's active line. This is a
 * presentation-only slice of the source: print wrappers are removed so the
 * scene can show `num * 1000` instead of `p num * 1000`.
 */
export function iterationExpression(source = '', line = 1) {
  const lines = String(source ?? '').replace(/\r\n?/g, '\n').split('\n');
  let text = String(lines[Math.max(0, (Number(line) || 1) - 1)] || '').trim();
  if (!text || /^(?:#|end\b|else\b|elsif\b|when\b|rescue\b|\}\s*;?$)/.test(text)) {
    // Ruby reports the block result on the `end` line. Walk back to the body
    // of that loop so the scene can still name the calculation that produced
    // the value instead of showing only a bare result.
    const descriptor = loopDescriptor(source, line);
    if (!descriptor) return '';
    for (let cursor = Math.max(descriptor.line + 1, line - 1); cursor > descriptor.line; cursor -= 1) {
      const candidate = iterationExpression(source, cursor);
      if (candidate) return candidate;
    }
    return '';
  }

  // One-line blocks still carry a useful body expression.
  const block = text.match(/(?:\bdo\b|\{)\s*\|[^|]*\|\s*([\s\S]*?)(?:\s+end\b|\s*\})\s*$/);
  if (block) text = block[1];

  // `numbers.map(n => n * 2)` has an implicit block body. Show the expression
  // the callback produces instead of the whole assignment line.
  const arrow = text.match(/=>\s*([^;]+?)(?:\)\s*;?\s*)$/);
  if (arrow) text = arrow[1];

  const consoleCall = text.match(/^console\.(?:log|info|debug|warn|error)\s*\(([\s\S]*)\)\s*;?$/);
  if (consoleCall) text = consoleCall[1];
  else {
    const printCall = text.match(/^(?:p|pp|puts|print|printf|warn)\b\s*(?:\(([\s\S]*)\)|([\s\S]*))$/);
    if (printCall) text = printCall[1] ?? printCall[2] ?? '';
  }

  text = text.trim().replace(/;\s*$/, '').replace(/\s+/g, ' ');
  return text.length > 140 ? text.slice(0, 137) + '…' : text;
}

function inferredCondition(steps, index, source) {
  const step = steps[index];
  if (!step || step.event !== 'line') return null;
  let next = null;
  for (let cursor = index + 1; cursor < steps.length; cursor += 1) {
    if (steps[cursor].line !== step.line) { next = steps[cursor]; break; }
  }
  if (!next) return null;
  // Use the shared line-hook rule from trace-output.js so the scene and
  // applyInferredConditions always agree about branch and loop outcomes.
  const probe = applyInferredConditions(source, [{...step, event: 'line'}, {...next}]);
  if (probe[0].event !== 'condition') return null;
  return {truth: probe[0].result === true, text: conditionText(source, step.line)};
}

function unquoteToken(value) {
  const text = String(value ?? '').trim();
  if (text.length >= 2 && ((text.startsWith('"') && text.endsWith('"')) || (text.startsWith("'") && text.endsWith("'")))) {
    return text.slice(1, -1);
  }
  return text;
}

function parentCells(value) {
  if (value?.kind === 'array' && Array.isArray(value.cells)) return value.cells;
  if (value?.kind === 'string' && Array.isArray(value.characters)) return value.characters;
  return null;
}

/** A visible literal collection is source text, not a value invented by the scene. */
function literalParent(name) {
  const text = String(name || '').trim();
  if (!text.startsWith('[') || !text.endsWith(']')) return null;
  const cells = arrayCells(text);
  if (!cells?.length) return null;
  return {...sceneValue({name: text, type: 'Array', display: text}), literal: true};
}

function itemToken(item) {
  if (!item || item.missing) return '';
  if (item.kind === 'array' && Array.isArray(item.cells) && item.cells.length) {
    return unquoteToken(item.cells[0]);
  }
  return unquoteToken(item.display);
}

function activeCellIndexes(parent, item) {
  const cells = parentCells(parent);
  const token = itemToken(item);
  if (!cells || !token) return [];
  if (parent.kind === 'string') {
    const wanted = [...token];
    if (!wanted.length) return [];
    const indexes = [];
    for (let index = 0; index <= cells.length - wanted.length; index += 1) {
      if (wanted.every((character, offset) => cells[index + offset] === character)) {
        for (let offset = 0; offset < wanted.length; offset += 1) indexes.push(index + offset);
      }
    }
    return indexes;
  }
  return cells.reduce((indexes, cell, index) => {
    if (unquoteToken(cell) === token) indexes.push(index);
    return indexes;
  }, []);
}

/**
 * Turn one repeated line into the parent iteration block the scene draws under
 * the source. The parent is an observed array or string; the item is another
 * observed value on the same line. No collection is evaluated or invented.
 */
export function iterationContext(values = [], options = {}) {
  const list = Array.isArray(values) ? values.filter(value => value && !value.missing) : [];
  if (!list.length) return null;
  if (!options.repeated && options.event !== 'iteration') return null;
  const descriptor = loopDescriptor(options.source, options.line);
  const collections = list.filter(value => parentCells(value)?.length);
  const literal = descriptor ? literalParent(descriptor.parentName) : null;
  if (literal) collections.unshift(literal);
  if (!collections.length) return null;
  const describedParent = descriptor?.parentName
    ? collections.find(value => value.name === descriptor.parentName) || literal
    : null;
  const itemOrder = new Map((descriptor?.itemNames || []).map((name, index) => [name, index]));
  const candidates = [];

  for (const parent of collections) {
    for (const item of list) {
      if (item.name === parent.name) continue;
      if (itemOrder.size && !itemOrder.has(item.name)) continue;
      const indexes = activeCellIndexes(parent, item);
      if (!indexes.length) continue;
      let score = parent === describedParent ? 100 : 0;
      if (itemOrder.has(item.name)) score += 60 - itemOrder.get(item.name) * 10;
      if (item.changed) score += 6;
      if (item.kind === 'array' && item.cells?.length > 1) score += 2;
      candidates.push({parent, item, indexes, score});
    }
  }

  if (!candidates.length && descriptor?.index && describedParent) {
    const item = list.find(value => itemOrder.has(value.name) && value.kind === 'number');
    const at = item ? Math.floor(item.number) : -1;
    if (item && at >= 0 && at < parentCells(describedParent).length) {
      candidates.push({parent: describedParent, item, indexes: [at], score: 110});
    }
  }

  if (!candidates.length) return null;
  candidates.sort((a, b) => b.score - a.score || a.indexes[0] - b.indexes[0]);
  const best = candidates[0];
  return {
    line: Number(options.line) || 1,
    parent: best.parent,
    item: best.item,
    activeIndexes: [...new Set(best.indexes)].sort((a, b) => a - b),
    expression: iterationExpression(options.source, options.line),
    ...(typeof options.result === 'string' && options.result ? {result: options.result} : {})
  };
}

/**
 * Merge one step's values with the previous step so changed, new, and
 * disappearing bindings are all visible in the scene.
 */
export function sceneVariables(step, previous = null) {
  const current = variablesOf(step);
  const before = new Map(variablesOf(previous).map(variable => [variable.name, textOf(variable.display ?? variable.value)]));
  const currentNames = new Set(current.map(variable => variable.name));
  const changedPaths = Array.isArray(step?.changes) ? step.changes : [];
  const changedNames = new Set(changedPaths.map(change => String(change.path || '').split(/[.[\]]/)[0]).filter(Boolean));

  const values = current.map(variable => {
    const display = textOf(variable.display ?? variable.value);
    const changed = before.has(variable.name) && (before.get(variable.name) !== display || changedNames.has(variable.name));
    return sceneValue({...variable, changed, previous: changed ? before.get(variable.name) : ''});
  });

  for (const [name, display] of before) {
    if (currentNames.has(name) || values.length >= MAX_VARIABLES) continue;
    values.push(sceneValue({name, display, missing: true}));
  }

  return values.slice(0, MAX_VARIABLES).sort((a, b) => Number(a.missing) - Number(b.missing));
}

/**
 * A bounded source window around the active line.
 */
export function codeWindow(source, activeLine = 1, radius = 5) {
  const lines = String(source ?? '').replace(/\r\n?/g, '\n').split('\n');
  const total = lines.length;
  const active = Math.max(1, Math.min(total || 1, Number(activeLine) || 1));
  const reach = Math.max(1, Math.min(9, Number(radius) || 5));
  const from = Math.max(1, active - reach);
  const to = Math.min(total || 1, active + reach);
  return {
    active,
    from,
    to,
    total,
    lines: lines.slice(from - 1, to).map((text, index) => ({
      number: from + index,
      text,
      active: from + index === active
    }))
  };
}

function resultText(step) {
  if (!step || step.result === undefined || step.result === null) return '';
  return textOf(step.result);
}

function outputText(step) {
  const text = String(step?.outputDelta ?? '').trim();
  return text ? text.replace(/\s+/g, ' ').slice(0, 160) : '';
}

function stepLine(step, fallback) {
  const line = Number(step?.line);
  return Number.isInteger(line) && line > 0 ? line : fallback;
}

function clampIndex(index, length) {
  if (!length) return 0;
  const number = Number(index);
  return Number.isFinite(number) ? Math.max(0, Math.min(length - 1, Math.floor(number))) : 0;
}

/**
 * Build the complete visual model for one step of a canonical trace.
 */
export function buildSceneModel({source = '', steps = [], index = 0, trace = null, stepEvents = null} = {}) {
  const list = Array.isArray(steps) ? steps.filter(step => step && typeof step === 'object') : [];
  if (!list.length) {
    const window = codeWindow(source, 1, 5);
    return {
      empty: true,
      index: 0,
      total: 0,
      step: null,
      previous: null,
      event: 'idle',
      eventLabel: 'Waiting',
      tone: 'slate',
      activeLine: 1,
      source: String(source ?? ''),
      code: window,
      variables: [],
      iteration: null,
      condition: null,
      recentCondition: null,
      changed: 0,
      result: '',
      story: 'Run the code to wake the scene.',
      valueExplanation: null,
      output: '',
      trail: [],
      stepEvents: [],
      currentStepEvent: null,
      traceId: '',
      stats: {steps: 0, values: 0, changes: 0, line: 1}
    };
  }

  const at = clampIndex(index, list.length);
  const step = list[at];
  const previous = at > 0 ? list[at - 1] : null;
  const activeLine = stepLine(step, stepLine(previous, 1));
  const text = String(source || step.source || '');
  const code = codeWindow(text, activeLine, 5);
  const eventSet = Array.isArray(stepEvents)
    ? stepEvents
    : (trace && typeof trace === 'object'
      ? createStepEvents({source: text, trace}).events
      : createStepEvents({source: text, steps: list}).events);
  const currentStepEvent = eventSet[at] || null;
  const traceId = currentStepEvent?.traceId || eventSet[0]?.traceId || '';
  const variables = sceneVariables(step, previous);
  const counts = new Map();
  for (const item of list) {
    const line = Number(item.line);
    if (Number.isInteger(line) && line > 0) counts.set(line, (counts.get(line) || 0) + 1);
  }
  let iteration = iterationContext(variables, {
    source: text,
    line: activeLine,
    event: step.event,
    repeated: (counts.get(activeLine) || 0) > 1,
    result: step.event === 'iteration' ? resultText(step) : ''
  });
  // The run's final `end` step has no snapshot of its own. Keep the last
  // observed iteration on screen so the finished run still names the value it
  // produced instead of dropping the block at the end of playback.
  if (!iteration && step.event === 'end' && previous) {
    const settled = sceneVariables(previous, at > 1 ? list[at - 2] : null);
    iteration = iterationContext(settled, {
      source: text,
      line: stepLine(previous, activeLine),
      event: 'iteration',
      repeated: true,
      result: previous.event === 'iteration' ? resultText(previous) : ''
    });
    if (iteration) iteration.settled = true;
  }
  const condition = step.event === 'condition'
    ? { truth: conditionTruth(step.result), text: conditionText(text, activeLine) }
    : inferredCondition(list, at, text);
  let recentCondition = null;
  if (!condition) {
    for (let cursor = at - 1; cursor >= Math.max(0, at - 8); cursor -= 1) {
      const candidate = list[cursor];
      if (candidate.event === 'iteration') break;
      const inferred = candidate.event === 'condition'
        ? {truth: conditionTruth(candidate.result), text: conditionText(text, stepLine(candidate, activeLine))}
        : inferredCondition(list, cursor, text);
      if (!inferred) continue;
      const conditionLine = stepLine(candidate, activeLine);
      const sourceLines = text.split('\n');
      const conditionIndent = ((sourceLines[conditionLine - 1] || '').match(/^\s*/) || [''])[0].length;
      const activeIndent = ((sourceLines[activeLine - 1] || '').match(/^\s*/) || [''])[0].length;
      if (activeLine !== conditionLine && activeIndent <= conditionIndent) break;
      recentCondition = {
        truth: inferred.truth,
        text: inferred.text,
        line: conditionLine
      };
      break;
    }
  }
  code.lines = code.lines.map(line => ({...line, visits: counts.get(line.number) || 0}));

  const from = Math.max(0, at - 23);
  const trail = list.slice(from, at + 1).map((item, offset) => ({
    index: from + offset,
    line: stepLine(item, activeLine),
    event: String(item.event || 'line'),
    tone: eventTone(item.event),
    changed: Array.isArray(item.changes) && item.changes.length > 0,
    active: from + offset === at
  }));

  const changed = variables.filter(value => value.changed).length;
  const story = step.story || step.detail || (resultText(step) ? 'Returned ' + resultText(step) : '') || '';
  // Canonical steps keep their values in snapshot.vars. Pass that clean list
  // instead of the whole step, so metadata keys can never look like variables
  // that were added or removed.
  const previousVariables = previous ? variablesOf(previous) : [];
  const valueExplanation = step.event === 'end' && !variables.length
    ? null
    : explainValueChanges({
      source: text,
      step,
      previous,
      variables,
      before: previousVariables,
      after: variables,
      condition: condition || recentCondition
    });
  return {
    empty: false,
    index: at,
    total: list.length,
    step,
    previous,
    previousVariables,
    event: String(step.event || 'line'),
    eventLabel: eventLabel(step.event),
    tone: eventTone(step.event),
    activeLine,
    source: text,
    code,
    variables,
    iteration,
    condition,
    recentCondition,
    changed,
    result: resultText(step),
    story,
    valueExplanation,
    output: outputText(step),
    trail,
    stepEvents: eventSet,
    currentStepEvent,
    traceId,
    stats: {
      steps: list.length,
      values: variables.filter(value => !value.missing).length,
      changes: changed,
      line: activeLine
    }
  };
}

/** One definition of "the loop transformed this value" for every surface. */
export function iterationOutcome(iteration) {
  const result = iteration?.result ? String(iteration.result) : '';
  const expression = iteration?.expression ? String(iteration.expression) : '';
  const transformed = Boolean(result && expression && result !== String(iteration?.item?.display));
  return {result, expression, transformed};
}

/**
 * A short, plain-language caption for the compact living HUD. This is kept
 * separate from sceneSummary so the visual HUD can stay conversational while
 * the screen-reader summary keeps the precise step and value count.
 */
export function sceneCaption(model) {
  if (!model || model.empty) return 'Run the code to see each step.';

  if (model.iteration?.parent && model.iteration?.item) {
    const {parent, item} = model.iteration;
    const {result, expression, transformed} = iterationOutcome(model.iteration);
    const produced = transformed
      ? ` It becomes ${result} with ${expression}.`
      : result && result !== String(item.display) ? ` Result: ${result}.` : '';
    const subject = parent.literal ? parent.display : parent.name;
    return model.iteration.settled
      ? `The loop over ${subject} finished. Last ${item.name} was ${item.display}.${produced}`
      : `Looping over ${subject}. ${item.name} is ${item.display}.${produced}`;
  }

  if (model.condition) {
    const expression = String(model.condition.text || '').replace(/^(?:if|unless|while|until)\s+/i, '');
    return `Checking ${expression || 'the condition'}: ${model.condition.truth ? 'true' : 'false'}.`;
  }

  if (model.output) return `Printed ${String(model.output).replace(/[.!?]\s*$/, '')}.`;

  if (model.result && model.event === 'return') return `Returned ${model.result}.`;

  const changed = model.variables.filter(value => value.changed && !value.missing).slice(0, 2);
  if (changed.length) {
    return changed.map(value => `${value.name} is now ${value.display}`).join(' · ') + '.';
  }

  if (model.event === 'start') return 'Run started.';
  if (model.event === 'end') return 'Run finished.';
  const story = String(model.story || '').trim();
  if (story && !/^(?:line\s+\d+|step\s+\d+|iterating)\b/i.test(story)) return story;

  const active = model.code.lines.find(line => line.active);
  return active?.text?.trim()
    ? `On line ${model.activeLine}: ${active.text.trim()}.`
    : `On line ${model.activeLine}.`;
}

/**
 * A compact sentence for the canvas label and screen-reader live region.
 */
export function sceneSummary(model) {
  if (!model || model.empty) return 'No execution yet. Run the code to wake the scene.';
  const values = model.variables
    .filter(value => !value.missing)
    .slice(0, 4)
    .map(value => value.name + ' ' + value.display)
    .join(', ');
  const {result: iterationResult, expression: iterationExpression, transformed: iterationTransformed} = iterationOutcome(model.iteration);
  const iteration = model.iteration
    ? (model.iteration.settled
      ? ` Last observed iteration over ${model.iteration.parent.literal ? model.iteration.parent.display : model.iteration.parent.name}; last ${model.iteration.item.name} ${model.iteration.item.display}.`
      : ` Iterating ${model.iteration.parent.literal ? model.iteration.parent.display : model.iteration.parent.name}; current ${model.iteration.item.name} ${model.iteration.item.display}.`)
      + (iterationExpression ? ` Body ${iterationExpression}.` : '')
      + (iterationResult
        ? iterationTransformed
          ? ` Transformed by ${iterationExpression || 'the block'} to ${iterationResult}.`
          : ` Produced ${iterationResult}.`
        : '')
    : '';
  const condition = model.condition
    ? ` Condition ${model.condition.text} was ${model.condition.truth ? 'true' : 'false'}.`
    : '';
  const recentCondition = !model.condition && model.recentCondition
    ? ` Last condition ${model.recentCondition.text} was ${model.recentCondition.truth ? 'true' : 'false'}.`
    : '';
  const output = model.output ? ` Printed ${model.output}.` : '';
  let explanation = '';
  if (model.valueExplanation?.accessibleText) {
    // The summary above already states the condition. For branch explanations
    // with real changes, keep the change sentences and drop the repeated lead.
    if (model.valueExplanation.kind === 'branch' && (model.condition || model.recentCondition)) {
      const spoken = (model.valueExplanation.changes || []).map(change => change.reason).filter(Boolean).join(' ');
      explanation = spoken ? ` ${spoken}` : ` ${model.valueExplanation.accessibleText}`;
    } else explanation = ` ${model.valueExplanation.accessibleText}`;
  }
  return `Step ${model.index + 1} of ${model.total}, ${model.eventLabel.toLowerCase()} on line ${model.activeLine}.`
    + (values ? ' ' + values + '.' : '')
    + iteration
    + condition
    + recentCondition
    + output
    + (model.changed ? ' ' + model.changed + ' changed.' : '')
    + explanation;
}
