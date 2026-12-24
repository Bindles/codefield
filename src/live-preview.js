// Fast JavaScript/Python live preview (HV01).
//
// This module estimates the printed output of a small, explicit subset of
// JavaScript and Python without executing user code. It has no DOM and no
// worker dependency, so a preview can be produced in the same event loop turn
// as the edit. The engine cancels older timers and checks the source revision
// before it applies a result, so a slow or stale preview never wins.

import {sourceRevision} from '../app/run-journal.js';

export const LIVE_PREVIEW_LANGUAGES = Object.freeze(['javascript', 'python']);

const MAX_SOURCE = 20000;
const MAX_LINES = 400;
const MAX_OUTPUT = 4000;
const MAX_STEPS = 40;

function defaultValue() {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') return performance.now();
  return Date.now();
}

// A zero-debounce preview applies in the same task turn. A zero-delay timer on
// Windows waits for the next timer tick (~15 ms), one frame later than needed.
function scheduleDefault(callback, ms) {
  if (ms > 0) return setTimeout(callback, ms);
  let cancelled = false;
  const handle = {cancel() { cancelled = true; }};
  if (typeof queueMicrotask === 'function') queueMicrotask(() => { if (!cancelled) callback(); });
  else setTimeout(() => { if (!cancelled) callback(); }, 0);
  return handle;
}

function cancelDefault(handle) {
  if (handle && typeof handle === 'object' && typeof handle.cancel === 'function') handle.cancel();
  else clearTimeout(handle);
}

function tokenize(text) {
  const tokens = [];
  let index = 0;
  while (index < text.length) {
    const char = text[index];
    if (/\s/.test(char)) {
      index += 1;
      continue;
    }
    if (char === '"' || char === "'") {
      const quote = char;
      let value = '';
      index += 1;
      let closed = false;
      while (index < text.length) {
        const next = text[index++];
        if (next === '\\') {
          if (index >= text.length) break;
          const escaped = text[index++];
          value += escaped === 'n' ? '\n' : escaped === 't' ? '\t' : escaped === 'r' ? '\r' : escaped;
          continue;
        }
        if (next === quote) {
          closed = true;
          break;
        }
        value += next;
      }
      if (!closed) throw new Error('Unclosed string');
      tokens.push({type: 'string', value});
      continue;
    }
    const digit = char >= '0' && char <= '9';
    if (digit || (char === '.' && text[index + 1] >= '0' && text[index + 1] <= '9')) {
      let end = index;
      if (digit) while (text[end] >= '0' && text[end] <= '9') end += 1;
      if (text[end] === '.') {
        end += 1;
        while (text[end] >= '0' && text[end] <= '9') end += 1;
      }
      tokens.push({type: 'number', value: Number(text.slice(index, end))});
      index = end;
      continue;
    }
    const identStart = (char >= 'a' && char <= 'z') || (char >= 'A' && char <= 'Z') || char === '_' || char === '$';
    if (identStart) {
      let end = index + 1;
      while (end < text.length) {
        const next = text[end];
        if (!((next >= 'a' && next <= 'z') || (next >= 'A' && next <= 'Z') || (next >= '0' && next <= '9') || next === '_' || next === '$')) break;
        end += 1;
      }
      tokens.push({type: 'ident', value: text.slice(index, end)});
      index = end;
      continue;
    }
    if ('+-*/%().[],'.includes(char)) {
      tokens.push({type: 'op', value: char});
      index += 1;
      continue;
    }
    throw new Error('Unsupported token');
  }
  return tokens;
}

function formatValue(value, language) {
  if (Array.isArray(value)) return '[' + value.map(item => formatValue(item, language)).join(', ') + ']';
  if (typeof value === 'string') return value;
  if (value === null) return language === 'python' ? 'None' : 'null';
  if (typeof value === 'boolean') return language === 'python' ? (value ? 'True' : 'False') : String(value);
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return String(value);
    if (Number.isInteger(value)) return String(value);
    return String(Number(value.toFixed(10)));
  }
  return String(value);
}

function evaluateExpression(expression, env, language) {
  const tokens = tokenize(expression);
  let position = 0;
  const peek = () => tokens[position];
  const take = expected => {
    const token = tokens[position];
    if (!token || (expected !== undefined && token.value !== expected)) throw new Error('Unexpected token');
    position += 1;
    return token;
  };
  function additive() {
    let left = multiplicative();
    while (peek() && (peek().value === '+' || peek().value === '-')) {
      const operator = take().value;
      const right = multiplicative();
      if (operator === '+') {
        if (typeof left === 'string' || typeof right === 'string') left = formatValue(left, language) + formatValue(right, language);
        else left = Number(left) + Number(right);
      } else {
        left = Number(left) - Number(right);
      }
    }
    return left;
  }
  function multiplicative() {
    let left = unary();
    while (peek() && ['*', '/', '%'].includes(peek().value)) {
      const operator = take().value;
      const right = unary();
      const a = Number(left);
      const b = Number(right);
      if (operator === '*') left = a * b;
      else if (operator === '/') {
        if (b === 0) throw new Error('Division by zero');
        left = a / b;
      } else {
        if (b === 0) throw new Error('Division by zero');
        left = a % b;
      }
    }
    return left;
  }
  function unary() {
    if (peek()?.value === '-') {
      take('-');
      return -Number(unary());
    }
    if (peek()?.value === '+') {
      take('+');
      return Number(unary());
    }
    return postfix();
  }
  function postfix() {
    let value = primary();
    while (true) {
      if (peek()?.value === '[') {
        take('[');
        const indexValue = additive();
        take(']');
        if (!Array.isArray(value) && typeof value !== 'string') throw new Error('Not indexable');
        const at = Math.trunc(Number(indexValue));
        if (!Number.isFinite(at) || at < 0 || at >= value.length) throw new Error('Index out of range');
        value = value[at];
      } else if (peek()?.value === '.') {
        take('.');
        const property = take();
        if (property.type !== 'ident' || property.value !== 'length') throw new Error('Unsupported property');
        if (!Array.isArray(value) && typeof value !== 'string') throw new Error('No length');
        value = value.length;
      } else {
        break;
      }
    }
    return value;
  }
  function primary() {
    const token = peek();
    if (!token) throw new Error('Missing expression');
    if (token.type === 'number' || token.type === 'string') {
      position += 1;
      return token.value;
    }
    if (token.type === 'ident') {
      position += 1;
      const name = token.value;
      if (name === 'true' || name === 'True') return true;
      if (name === 'false' || name === 'False') return false;
      if (name === 'null' || name === 'None') return null;
      if (['len', 'str', 'int', 'Number', 'String'].includes(name)) {
        take('(');
        const argument = additive();
        take(')');
        if (name === 'len') {
          if (!Array.isArray(argument) && typeof argument !== 'string') throw new Error('len needs a collection');
          return argument.length;
        }
        if (name === 'str' || name === 'String') return formatValue(argument, language);
        const number = Number(argument);
        if (!Number.isFinite(number)) throw new Error('Not a number');
        return Math.trunc(number);
      }
      if (Object.hasOwn(env, name)) return env[name];
      throw new Error('Unknown name');
    }
    if (token.value === '(') {
      position += 1;
      const value = additive();
      take(')');
      return value;
    }
    if (token.value === '[') {
      position += 1;
      const items = [];
      if (peek()?.value !== ']') {
        while (true) {
          items.push(additive());
          if (peek()?.value === ',') {
            take(',');
            if (peek()?.value === ']') break;
            continue;
          }
          break;
        }
      }
      take(']');
      return items;
    }
    throw new Error('Unsupported expression');
  }
  const result = additive();
  if (position !== tokens.length) throw new Error('Unexpected token');
  return result;
}

function splitArguments(text) {
  const parts = [];
  let current = '';
  let quote = '';
  let escaped = false;
  let depth = 0;
  for (const char of text) {
    if (escaped) {
      current += char;
      escaped = false;
      continue;
    }
    if (char === '\\') {
      current += char;
      escaped = true;
      continue;
    }
    if (quote) {
      current += char;
      if (char === quote) quote = '';
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      current += char;
      continue;
    }
    if (char === '(' || char === '[' || char === '{') depth += 1;
    if (char === ')' || char === ']' || char === '}') depth -= 1;
    if (char === ',' && depth === 0) {
      parts.push(current.trim());
      current = '';
      continue;
    }
    current += char;
  }
  if (current.trim() || parts.length) parts.push(current.trim());
  return parts;
}

function stripComment(line, marker) {
  let quote = '';
  let escaped = false;
  for (let index = 0; index < line.length; index++) {
    const char = line[index];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (quote) {
      if (char === '\\') escaped = true;
      else if (char === quote) quote = '';
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }
    if (line.startsWith(marker, index)) return line.slice(0, index);
  }
  return line;
}

function unsupported(language, revision) {
  return {supported: false, output: '', steps: [], revision, language};
}

/**
 * Preview a small, explicit JavaScript or Python subset. Unsupported programs
 * return supported:false so the caller can wait for the real runtime.
 */
export function previewProgram(language, source) {
  const code = String(source ?? '');
  const revision = sourceRevision(code);
  if (!LIVE_PREVIEW_LANGUAGES.includes(language) || code.length > MAX_SOURCE) return unsupported(language, revision);
  const lines = code.replace(/\r\n?/g, '\n').split('\n');
  if (lines.length > MAX_LINES) return unsupported(language, revision);
  const env = Object.create(null);
  const output = [];
  const steps = [];

  for (const rawLine of lines) {
    const marker = language === 'python' ? '#' : '//';
    let line = stripComment(rawLine, marker).trim();
    if (!line) continue;
    line = line.endsWith(';') ? line.slice(0, -1).trim() : line;
    if (!line) continue;

    try {
      if (language === 'javascript') {
        const log = /^console\.log\s*\((.*)\)$/.exec(line);
        if (log) {
          const args = splitArguments(log[1]);
          const values = args.map(part => part ? evaluateExpression(part, env, language) : undefined);
          const text = values.map(value => value === undefined ? '' : formatValue(value, language)).join(' ');
          output.push(text);
          steps.push('output → ' + text);
          continue;
        }
        const declaration = /^(?:let|const|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(.+)$/.exec(line);
        const augmented = /^([A-Za-z_$][\w$]*)\s*(\+=|-=|\*=|\/=)\s*(.+)$/.exec(line);
        const assignment = /^([A-Za-z_$][\w$]*)\s*=\s*(.+)$/.exec(line);
        if (declaration || augmented || assignment) {
          const name = (declaration || augmented || assignment)[1];
          let value = evaluateExpression((declaration || augmented || assignment)[2], env, language);
          if (augmented) {
            const operator = augmented[2];
            const current = env[name];
            if (operator === '+=') value = (typeof current === 'string' || typeof value === 'string')
              ? formatValue(current, language) + formatValue(value, language)
              : Number(current) + Number(value);
            else if (operator === '-=') value = Number(current) - Number(value);
            else if (operator === '*=') value = Number(current) * Number(value);
            else {
              const divisor = Number(value);
              if (divisor === 0) throw new Error('Division by zero');
              value = Number(current) / divisor;
            }
          }
          env[name] = value;
          const shown = formatValue(value, language);
          steps.push(name + ' = ' + shown);
          continue;
        }
      } else {
        const print = /^print\s*\((.*)\)$/.exec(line);
        if (print) {
          const args = splitArguments(print[1]);
          const values = args.map(part => part ? evaluateExpression(part, env, language) : undefined);
          const text = values.map(value => value === undefined ? '' : formatValue(value, language)).join(' ');
          output.push(text);
          steps.push('output → ' + text);
          continue;
        }
        const augmented = /^([A-Za-z_]\w*)\s*(\+=|-=|\*=|\/=)\s*(.+)$/.exec(line);
        const assignment = /^([A-Za-z_]\w*)\s*=\s*(.+)$/.exec(line);
        if (augmented || assignment) {
          const name = (augmented || assignment)[1];
          let value = evaluateExpression((augmented || assignment)[2], env, language);
          if (augmented) {
            const operator = augmented[2];
            const current = env[name];
            if (operator === '+=') value = (typeof current === 'string' || typeof value === 'string')
              ? formatValue(current, language) + formatValue(value, language)
              : Number(current) + Number(value);
            else if (operator === '-=') value = Number(current) - Number(value);
            else if (operator === '*=') value = Number(current) * Number(value);
            else {
              const divisor = Number(value);
              if (divisor === 0) throw new Error('Division by zero');
              value = Number(current) / divisor;
            }
          }
          env[name] = value;
          const shown = formatValue(value, language);
          steps.push(name + ' = ' + shown);
          continue;
        }
      }
      return unsupported(language, revision);
    } catch {
      return unsupported(language, revision);
    }
  }

  return {
    supported: true,
    output: output.join('\n').slice(0, MAX_OUTPUT),
    steps: steps.slice(-MAX_STEPS),
    revision,
    language
  };
}

/**
 * A revision-checked scheduler for fast previews. A new schedule cancels the
 * older timer; the apply callback only sees the newest current source.
 */
export function createLivePreviewEngine({
  apply = null,
  now = defaultValue,
  schedule = scheduleDefault,
  cancel = cancelDefault,
  debounceMs = 0,
  revisionOf = sourceRevision,
  interpret = previewProgram
} = {}) {
  const stats = {scheduled: 0, applied: 0, cancelled: 0, staleDropped: 0, lastLatencyMs: 0};
  let timer = null;
  let pending = false;
  let latest = null;

  function cancelPending(count = true) {
    if (!pending) return;
    pending = false;
    if (timer !== null) {
      try { cancel(timer); } catch {}
      timer = null;
    }
    if (count) stats.cancelled += 1;
  }

  function applyLatest(snapshot) {
    if (revisionOf(snapshot.code) !== snapshot.revision) {
      stats.staleDropped += 1;
      return false;
    }
    if (!snapshot.preview) snapshot.preview = interpret(snapshot.language, snapshot.code);
    stats.applied += 1;
    stats.lastLatencyMs = Math.max(0, now() - snapshot.startedAt);
    if (typeof apply === 'function') {
      apply({
        language: snapshot.language,
        code: snapshot.code,
        preview: snapshot.preview,
        revision: snapshot.revision
      });
    }
    return true;
  }

  function schedulePreview(language, source) {
    cancelPending(true);
    const code = String(source ?? '');
    const revision = revisionOf(code);
    const snapshot = {
      language,
      code,
      preview: null,
      revision,
      startedAt: now()
    };
    latest = snapshot;
    pending = true;
    stats.scheduled += 1;
    timer = schedule(() => {
      if (!pending || latest !== snapshot) return;
      pending = false;
      timer = null;
      applyLatest(snapshot);
    }, Math.max(0, Number(debounceMs) || 0));
    return revision;
  }

  function flush() {
    if (!pending || !latest) return false;
    cancelPending(false);
    return applyLatest(latest);
  }

  function cancelPreview() {
    cancelPending(true);
    latest = null;
  }

  function isCurrent(revision) {
    return Boolean(latest && latest.revision === revision && revisionOf(latest.code) === revision);
  }

  function getStats() {
    return {...stats};
  }

  return {schedule: schedulePreview, flush, cancel: cancelPreview, isCurrent, stats: getStats};
}
