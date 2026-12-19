// TypeScript preview (HV05).
//
// The pure helpers strip common TypeScript syntax without evaluating user
// code. The worker is the only place that runs the stripped JavaScript. The
// type check is intentionally small and documented: literal assignments to
// number, string and boolean are checked, and balanced brackets are checked.

import {ensureCellStyles} from './sql-cell.js';

export const TS_PREVIEW_DEFAULT_SOURCE = [
  'function add(a: number, b: number): number {',
  '  return a + b;',
  '}',
  'const total: number = add(2, 3);',
  'console.log(`sum ${total}`);'
].join('\n');

export const TS_PREVIEW_DEFAULT_TIMEOUT_MS = 1000;



function balancedBrackets(source) {
  const text = String(source ?? '');
  const stack = [];
  let line = 1;
  let quote = '';
  let escaped = false;
  let lineComment = false;
  let blockComment = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const next = text[index + 1];
    if (char === '\n') {
      line += 1;
      lineComment = false;
      if (quote !== '`') escaped = false;
      continue;
    }
    if (lineComment) continue;
    if (blockComment) {
      if (char === '*' && next === '/') {
        blockComment = false;
        index += 1;
      }
      continue;
    }
    if (quote) {
      if (escaped) {
        escaped = false;
        continue;
      }
      if (char === '\\') {
        escaped = true;
        continue;
      }
      if (char === quote) quote = '';
      continue;
    }
    if (char === '/' && next === '/') {
      lineComment = true;
      index += 1;
      continue;
    }
    if (char === '/' && next === '*') {
      blockComment = true;
      index += 1;
      continue;
    }
    if (char === '"' || char === "'" || char === '`') {
      quote = char;
      continue;
    }
    if (char === '(' || char === '[' || char === '{') {
      stack.push({char, line, index});
      continue;
    }
    if (char === ')' || char === ']' || char === '}') {
      const expected = char === ')' ? '(' : char === ']' ? '[' : '{';
      const open = stack.pop();
      if (!open || open.char !== expected) {
        return {ok: false, line, error: `Unexpected '${char}' on line ${line}.`};
      }
    }
  }
  if (quote) return {ok: false, line, error: `Unclosed string on line ${line}.`};
  if (blockComment) return {ok: false, line, error: 'Unclosed block comment.'};
  if (stack.length) {
    const open = stack[stack.length - 1];
    return {ok: false, line: open.line, error: `Unclosed '${open.char}' from line ${open.line}.`};
  }
  return {ok: true, line: null, error: ''};
}

function typeEnd(text, start) {
  let angle = 0;
  let paren = 0;
  let bracket = 0;
  let brace = 0;
  let quote = '';
  let escaped = false;
  for (let index = start; index < text.length; index += 1) {
    const char = text[index];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (quote) {
      if (char === '\\') escaped = true;
      else if (char === quote) quote = '';
      continue;
    }
    if (char === '"' || char === "'" || char === '`') {
      quote = char;
      continue;
    }
    if (char === '<') angle += 1;
    else if (char === '>' && angle > 0) angle -= 1;
    else if (char === '(') paren += 1;
    else if (char === ')' && paren > 0) paren -= 1;
    else if (char === '[') bracket += 1;
    else if (char === ']' && bracket > 0) bracket -= 1;
    else if (char === '{') brace += 1;
    else if (char === '}' && brace > 0) brace -= 1;
    const flat = angle === 0 && paren === 0 && bracket === 0 && brace === 0;
    if (!flat) continue;
    if (char === '=' || char === ';' || char === ',' || char === '\n') return index;
  }
  return text.length;
}

function splitTopLevel(text, separator = ',') {
  const parts = [];
  let current = '';
  let angle = 0;
  let paren = 0;
  let bracket = 0;
  let brace = 0;
  let quote = '';
  let escaped = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (escaped) {
      current += char;
      escaped = false;
      continue;
    }
    if (quote) {
      current += char;
      if (char === '\\') escaped = true;
      else if (char === quote) quote = '';
      continue;
    }
    if (char === '"' || char === "'" || char === '`') {
      quote = char;
      current += char;
      continue;
    }
    if (char === '<') angle += 1;
    else if (char === '>' && angle > 0) angle -= 1;
    else if (char === '(') paren += 1;
    else if (char === ')' && paren > 0) paren -= 1;
    else if (char === '[') bracket += 1;
    else if (char === ']' && bracket > 0) bracket -= 1;
    if (char === separator && angle === 0 && paren === 0 && bracket === 0) {
      parts.push(current);
      current = '';
      continue;
    }
    current += char;
  }
  parts.push(current);
  return parts;
}

function stripParamType(param) {
  let part = param.trim();
  if (!part) return '';
  part = part.replace(/^(?:(?:public|private|protected|readonly|override)\s+)+/, '');
  if (part === '...' || part === 'this') return part;
  let quote = '';
  let escaped = false;
  let angle = 0;
  let paren = 0;
  let bracket = 0;
  let brace = 0;
  let colon = -1;
  for (let index = 0; index < part.length; index += 1) {
    const char = part[index];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (quote) {
      if (char === '\\') escaped = true;
      else if (char === quote) quote = '';
      continue;
    }
    if (char === '"' || char === "'" || char === '`') {
      quote = char;
      continue;
    }
    if (char === '<') angle += 1;
    else if (char === '>' && angle > 0) angle -= 1;
    else if (char === '(') paren += 1;
    else if (char === ')' && paren > 0) paren -= 1;
    else if (char === '[') bracket += 1;
    else if (char === ']' && bracket > 0) bracket -= 1;
    else if (char === '{') brace += 1;
    else if (char === '}' && brace > 0) brace -= 1;
    if (angle || paren || bracket || brace) continue;
    if (char === '=') break;
    if (char === ':' && colon < 0) colon = index;
  }
  if (colon >= 0) {
    const end = typeEnd(part, colon + 1);
    part = (part.slice(0, colon) + part.slice(end)).replace(/\s+/g, ' ').trim();
  }
  part = part.replace(/\?$/, '').replace(/([A-Za-z_$][\w$]*)\?(\s*=)/, '$1$2');
  return part;
}

function stripParenParams(line) {
  let output = '';
  let index = 0;
  while (index < line.length) {
    const open = line.indexOf('(', index);
    if (open < 0) {
      output += line.slice(index);
      break;
    }
    const before = line.slice(0, open);
    const isFunction = /\bfunction\s+[A-Za-z_$][\w$]*\s*(?:<[^>]*>)?\s*$/.test(before)
      || /\bfunction\s*$/.test(before)
      || /(?:^|[^A-Za-z0-9_$])(?:async\s+)?[A-Za-z_$][\w$]*\s*$/.test(before) && /(?:class\s|^\s*(?:static\s+)?(?:async\s+)?[A-Za-z_$][\w$]*\s*$)/.test(before);
    let depth = 0;
    let close = -1;
    let quote = '';
    let escaped = false;
    for (let cursor = open; cursor < line.length; cursor += 1) {
      const char = line[cursor];
      if (escaped) { escaped = false; continue; }
      if (quote) { if (char === '\\') escaped = true; else if (char === quote) quote = ''; continue; }
      if (char === '"' || char === "'" || char === '`') { quote = char; continue; }
      if (char === '(') depth += 1;
      else if (char === ')') {
        depth -= 1;
        if (depth === 0) { close = cursor; break; }
      }
    }
    if (close < 0) {
      output += line.slice(index);
      break;
    }
    const inside = line.slice(open + 1, close);
    const looksTyped = /(?:^|,)\s*(?:\.\.\.)?[A-Za-z_$][\w$]*\s*\??\s*:/.test(inside)
      || /(?:^|,)\s*(?:(?:public|private|protected|readonly|override)\s+)+[A-Za-z_$][\w$]*/.test(inside);
    if (isFunction || looksTyped && /=>/.test(line.slice(close + 1))) {
      const params = splitTopLevel(inside).map(stripParamType).filter(Boolean).join(', ');
      output += line.slice(index, open + 1) + params + ')';
    } else {
      output += line.slice(index, close + 1);
    }
    index = close + 1;
  }
  return output;
}

function stripOneDeclarator(part) {
  let quote = '';
  let escaped = false;
  let angle = 0;
  let paren = 0;
  let bracket = 0;
  let brace = 0;
  let colon = -1;
  for (let index = 0; index < part.length; index += 1) {
    const char = part[index];
    if (escaped) { escaped = false; continue; }
    if (quote) {
      if (char === '\\') escaped = true;
      else if (char === quote) quote = '';
      continue;
    }
    if (char === '"' || char === "'" || char === '`') { quote = char; continue; }
    if (char === '<') angle += 1;
    else if (char === '>' && angle > 0) angle -= 1;
    else if (char === '(') paren += 1;
    else if (char === ')' && paren > 0) paren -= 1;
    else if (char === '[') bracket += 1;
    else if (char === ']' && bracket > 0) bracket -= 1;
    else if (char === '{') brace += 1;
    else if (char === '}' && brace > 0) brace -= 1;
    if (angle || paren || bracket || brace) continue;
    if (char === '=') break;
    if (char === ':' && colon < 0) colon = index;
  }
  if (colon < 0) return part;
  const end = typeEnd(part, colon + 1);
  return part.slice(0, colon) + (part[end] === '=' ? ' ' : '') + part.slice(end);
}

function stripVariableAnnotations(line) {
  const keyword = /\b(?:const|let|var)\s+/g;
  let output = '';
  let last = 0;
  let match;
  while ((match = keyword.exec(line))) {
    const start = match.index + match[0].length;
    output += line.slice(last, start);
    let end = line.length;
    let quote = '';
    let escaped = false;
    let angle = 0;
    let paren = 0;
    let bracket = 0;
    let brace = 0;
    for (let index = start; index < line.length; index += 1) {
      const char = line[index];
      if (escaped) { escaped = false; continue; }
      if (quote) {
        if (char === '\\') escaped = true;
        else if (char === quote) quote = '';
        continue;
      }
      if (char === '"' || char === "'" || char === '`') { quote = char; continue; }
      if (char === '<') angle += 1;
      else if (char === '>' && angle > 0) angle -= 1;
      else if (char === '(') paren += 1;
      else if (char === ')' && paren > 0) paren -= 1;
      else if (char === '[') bracket += 1;
      else if (char === ']' && bracket > 0) bracket -= 1;
      else if (char === '{') brace += 1;
      else if (char === '}' && brace > 0) brace -= 1;
      if (!angle && !paren && !bracket && !brace && char === ';') {
        end = index;
        break;
      }
    }
    const segment = line.slice(start, end);
    const parts = splitTopLevel(segment, ',').map(stripOneDeclarator);
    output += parts.join(',');
    last = end;
    keyword.lastIndex = end;
  }
  output += line.slice(last);
  return output;
}

function stripAsCasts(line) {
  let output = '';
  let index = 0;
  let quote = '';
  let escaped = false;
  while (index < line.length) {
    const char = line[index];
    if (escaped) { output += char; escaped = false; index += 1; continue; }
    if (quote) {
      output += char;
      if (char === '\\') escaped = true;
      else if (char === quote) quote = '';
      index += 1;
      continue;
    }
    if (char === '"' || char === "'" || char === '`') {
      quote = char;
      output += char;
      index += 1;
      continue;
    }
    const rest = line.slice(index);
    const cast = /^(?:\s+)(as|satisfies)\s+(?=[A-Za-z_$[{])/.exec(rest);
    if (cast) {
      let cursor = index + cast[0].length;
      let angle = 0;
      let paren = 0;
      let bracket = 0;
      let brace = 0;
      while (cursor < line.length) {
        const next = line[cursor];
        if (next === '<') angle += 1;
        else if (next === '>' && angle > 0) angle -= 1;
        else if (next === '(') paren += 1;
        else if (next === ')' && paren > 0) paren -= 1;
        else if (next === '[') bracket += 1;
        else if (next === ']' && bracket > 0) bracket -= 1;
        else if (next === '{') brace += 1;
        else if (next === '}' && brace > 0) brace -= 1;
        const flat = angle === 0 && paren === 0 && bracket === 0 && brace === 0;
        if (flat && /[;,)\]}=+\-*/&|?:]/.test(next)) break;
        cursor += 1;
      }
      index = cursor;
      continue;
    }
    output += char;
    index += 1;
  }
  return output;
}

function stripLine(line, state) {
  const original = String(line ?? '');
  const trimmed = original.trim();
  if (!state.inTypeBlock && /^(?:export\s+)?(?:interface|type)\s+[A-Za-z_$]/.test(trimmed)) {
    const opens = (original.match(/{/g) || []).length;
    const closes = (original.match(/}/g) || []).length;
    if (opens > closes) {
      state.inTypeBlock = true;
      state.typeDepth = opens - closes;
    }
    return '';
  }
  if (state.inTypeBlock) {
    const opens = (original.match(/{/g) || []).length;
    const closes = (original.match(/}/g) || []).length;
    state.typeDepth += opens - closes;
    if (state.typeDepth <= 0) {
      state.inTypeBlock = false;
      state.typeDepth = 0;
    }
    return '';
  }
  if (/^\s*(?:import|export)\s+type\b/.test(original)) return '';
  if (/^\s*declare\s+/.test(original)) return '';
  if (/^\s*(?:enum)\s+/.test(original)) return original;
  if (/^\s*abstract\s+class\s+/.test(original)) return original.replace(/^\s*abstract\s+/, '');

  let next = original;
  next = next.replace(/\s+implements\s+[^={]+(?=\s*\{|\s*$)/g, '');
  next = stripAsCasts(next);
  next = stripVariableAnnotations(next);
  next = stripParenParams(next);
  next = next.replace(/\)\s*:\s*[^=;{]+(?=\s*(?:\{|=>))/g, ')');
  next = next.replace(/\b(?:public|private|protected|readonly|override)\s+/g, '');
  next = next.replace(/\b([A-Za-z_$][\w$]*|\]|\))!(?=[.;,)\]])/g, '$1');
  next = next.replace(/\bnew\s+([A-Za-z_$][\w$]*)\s*<[^<>]+>\s*\(/g, 'new $1(');
  return next;
}

function literalType(value) {
  const text = String(value ?? '').trim();
  if (/^-?\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i.test(text)) return 'number';
  if (/^(?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')$/.test(text)) return 'string';
  if (/^(?:true|false)$/.test(text)) return 'boolean';
  if (/^(?:null|undefined)$/.test(text)) return 'nullish';
  if (/^\[/.test(text)) return 'array';
  if (/^\{/.test(text)) return 'object';
  return '';
}

function findTypeErrors(source) {
  const lines = String(source ?? '').replace(/\r\n?/g, '\n').split('\n');
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].replace(/\/\/.*$/, '');
    const match = /^\s*(?:export\s+)?(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*:\s*(number|string|boolean)\s*=\s*(.+?);?\s*$/.exec(line);
    if (!match) continue;
    const expected = match[2];
    const actual = literalType(match[3]);
    if (!actual || actual === 'nullish' || actual === expected) continue;
    const column = Math.max(1, line.indexOf('=') + 2);
    return {
      line: index + 1,
      column,
      message: `Type '${actual}' is not assignable to type '${expected}'.`
    };
  }
  return null;
}

/**
 * Remove common TypeScript annotations while preserving line numbers. This is
 * a preview tool, not a full TypeScript compiler.
 */
export function stripTypeScript(source) {
  const text = String(source ?? '');
  const balance = balancedBrackets(text);
  if (!balance.ok) {
    return {
      ok: false,
      code: text,
      errorLine: balance.line,
      error: balance.error,
      diagnostics: [{line: balance.line, column: 1, message: balance.error}]
    };
  }
  const typeError = findTypeErrors(text);
  const state = {inTypeBlock: false, typeDepth: 0};
  const code = text.replace(/\r\n?/g, '\n').split('\n').map(line => stripLine(line, state)).join('\n');
  if (typeError) {
    return {
      ok: false,
      code,
      errorLine: typeError.line,
      error: `Line ${typeError.line}: ${typeError.message}`,
      diagnostics: [{line: typeError.line, column: typeError.column, message: typeError.message}]
    };
  }
  return {ok: true, code, errorLine: null, error: '', diagnostics: []};
}

export function previewTypeScript(source) {
  const stripped = stripTypeScript(source);
  return {
    ok: stripped.ok,
    code: stripped.code,
    output: '',
    error: stripped.error,
    errorLine: stripped.errorLine,
    column: stripped.diagnostics?.[0]?.column ?? null,
    diagnostics: stripped.diagnostics || []
  };
}

function attachListener(worker, type, handler) {
  if (!worker || typeof handler !== 'function') return () => {};
  if (typeof worker.addEventListener === 'function') {
    worker.addEventListener(type, handler);
    return () => {
      try { worker.removeEventListener(type, handler); } catch {}
    };
  }
  const key = type === 'message' ? 'onmessage' : 'onerror';
  worker[key] = handler;
  return () => {
    if (worker[key] === handler) worker[key] = null;
  };
}

function nowMs(options) {
  if (typeof options.now === 'function') return Number(options.now()) || 0;
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') return performance.now();
  return Date.now();
}

/** Run the TypeScript preview in a module worker and capture console output. */
export function runTypeScriptPreview(source, options = {}) {
  const text = String(source ?? '');
  const timeoutMs = Number.isFinite(options.timeoutMs)
    ? Math.min(30_000, Math.max(50, Math.trunc(options.timeoutMs)))
    : TS_PREVIEW_DEFAULT_TIMEOUT_MS;
  const workerUrl = options.workerUrl || './typescript-worker.js';
  const factory = typeof options.workerFactory === 'function'
    ? options.workerFactory
    : (typeof Worker !== 'undefined' ? (url, config) => new Worker(url, config) : null);
  if (!factory) {
    return Promise.resolve({
      ok: false,
      output: '',
      error: 'This browser cannot start a TypeScript preview worker.',
      errorLine: null,
      column: null,
      code: ''
    });
  }

  const id = `ts-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const startedAt = nowMs(options);
  let worker = null;
  let settled = false;
  let timer = 0;
  let detachMessage = () => {};
  let detachError = () => {};

  return new Promise(resolve => {
    function finish(result) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      detachMessage();
      detachError();
      try { worker?.terminate?.(); } catch {}
      resolve({
        ok: result?.ok === true,
        output: typeof result?.output === 'string' ? result.output : '',
        error: typeof result?.error === 'string' ? result.error : '',
        errorLine: Number.isInteger(result?.errorLine) ? result.errorLine : null,
        column: Number.isInteger(result?.column) ? result.column : null,
        code: typeof result?.code === 'string' ? result.code : '',
        durationMs: Math.max(0, Math.round(nowMs(options) - startedAt))
      });
    }

    try {
      worker = factory(workerUrl, {type: 'module', name: 'codefield-typescript-preview'});
    } catch (error) {
      finish({ok: false, error: String(error?.message || error || 'The TypeScript worker could not start.')});
      return;
    }
    if (!worker || typeof worker.postMessage !== 'function') {
      finish({ok: false, error: 'The TypeScript worker did not provide a message port.'});
      return;
    }

    detachMessage = attachListener(worker, 'message', event => {
      const data = event && typeof event === 'object' && 'data' in event ? event.data : event;
      if (!data || typeof data !== 'object') return;
      if (data.id && data.id !== id) return;
      if (data.type === 'error') {
        finish({ok: false, error: String(data.error || 'TypeScript preview failed.')});
        return;
      }
      finish(data);
    });
    detachError = attachListener(worker, 'error', event => {
      finish({ok: false, error: String(event?.message || 'The TypeScript worker failed to start.')});
    });
    timer = setTimeout(() => {
      finish({ok: false, error: `Preview stopped after ${timeoutMs} ms.`});
    }, timeoutMs);
    try {
      worker.postMessage({type: 'run', id, source: text});
    } catch (error) {
      finish({ok: false, error: String(error?.message || error || 'The TypeScript preview could not be sent.')});
    }
  });
}

/** Build the small TypeScript preview UI used by the editor's Cells panel. */
export function mountTypeScriptPreview(host, options = {}) {
  const doc = options.document || host?.ownerDocument || globalThis.document;
  const root = typeof host === 'string' && doc ? doc.querySelector(host) : host;
  if (!root || typeof root.appendChild !== 'function' || !doc) {
    throw new TypeError('mountTypeScriptPreview needs a host element and document.');
  }
  ensureCellStyles(doc);
  root.replaceChildren();

  const section = doc.createElement('section');
  section.className = 'typescript-preview';
  section.setAttribute('aria-label', 'TypeScript preview');

  const label = doc.createElement('label');
  label.htmlFor = 'typescript-preview-input';
  label.textContent = 'TypeScript preview · strips types in a worker';

  const input = doc.createElement('textarea');
  input.id = 'typescript-preview-input';
  input.spellcheck = false;
  input.value = typeof options.initialSource === 'string' ? options.initialSource : TS_PREVIEW_DEFAULT_SOURCE;
  input.setAttribute('aria-label', 'TypeScript source');

  const actions = doc.createElement('div');
  actions.className = 'cell-actions';
  const runButton = doc.createElement('button');
  runButton.type = 'button';
  runButton.className = 'typescript-run';
  runButton.textContent = 'Preview TS';
  const status = doc.createElement('p');
  status.className = 'cell-status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  status.textContent = 'Ready.';
  actions.append(runButton, status);

  const output = doc.createElement('pre');
  output.className = 'typescript-output';
  output.setAttribute('aria-label', 'TypeScript preview output');
  output.textContent = 'Run the preview to see JavaScript output.';
  const errorNote = doc.createElement('p');
  errorNote.className = 'typescript-error';
  errorNote.hidden = true;
  errorNote.setAttribute('role', 'alert');

  section.append(label, input, actions, output, errorNote);
  root.append(section);

  let lastResult = null;
  let destroyed = false;

  async function run() {
    if (destroyed || runButton.disabled) return null;
    runButton.disabled = true;
    status.dataset.tone = '';
    status.textContent = 'Running TypeScript preview…';
    errorNote.hidden = true;
    const result = await runTypeScriptPreview(input.value, {
      timeoutMs: options.timeoutMs ?? TS_PREVIEW_DEFAULT_TIMEOUT_MS,
      workerFactory: options.workerFactory,
      workerUrl: options.workerUrl || './typescript-worker.js',
      now: options.now
    });
    if (destroyed) return result;
    lastResult = result;
    output.textContent = result.output || (result.ok ? '(no output)' : '');
    if (result.ok) {
      status.dataset.tone = '';
      status.textContent = `Preview ready · ${result.durationMs} ms`;
    } else {
      status.dataset.tone = 'error';
      status.textContent = result.error || 'The TypeScript preview failed.';
      errorNote.hidden = false;
      const errorText = String(result.error || 'The TypeScript preview failed.');
      errorNote.textContent = result.errorLine
        ? (errorText.startsWith(`Line ${result.errorLine}:`) ? errorText : `Line ${result.errorLine}: ${errorText}`)
        : errorText;
      errorNote.dataset.errorLine = result.errorLine ? String(result.errorLine) : '';
    }
    runButton.disabled = false;
    return result;
  }

  runButton.onclick = () => { void run(); };
  input.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      void run();
    }
  });

  return {
    element: section,
    input,
    run,
    getResult: () => lastResult,
    destroy() {
      destroyed = true;
      section.remove();
    }
  };
}
