// Pure helpers for the Codefield shell. Keep the terminal engine out of this
// file so commands, completion context and value pictures can be tested in Node.

export const terminalLanguages = {
  javascript: {label: 'JavaScript', short: 'js', example: '[3, 1, 4, 1, 5].map(n => n * n)'},
  ruby: {label: 'Ruby', short: 'rb', example: '%w[apple pear fig].tally'},
  python: {label: 'Python', short: 'py', example: '[n * n for n in range(6)]'}
};

export const terminalCommands = {
  help: {arg: '', hint: 'Show commands and shortcuts.'},
  clear: {arg: '', hint: 'Clear this shell, keep the session.'},
  reset: {arg: '', hint: 'Start a fresh session for this language.'},
  use: {arg: '', hint: 'Load the current playground code.'},
  lang: {arg: 'js | ruby | python', hint: 'Switch the shell language.'},
  methods: {arg: 'expression', hint: 'List methods on a value.'},
  vars: {arg: '', hint: 'List names kept in this session.'},
  history: {arg: '', hint: 'Show recent commands.'},
  time: {arg: 'on | off', hint: 'Show or hide run timing.'},
  exit: {arg: '', hint: 'Close the shell.'}
};

const commandAliases = {
  '?': 'help',
  load: 'use',
  'reload!': 'use',
  quit: 'exit',
  ls: 'vars',
  local_variables: 'vars'
};

const commandNames = new Set(Object.keys(terminalCommands));

export function parseTerminalLine(raw) {
  const text = String(raw ?? '').trim();
  if (!text) return {kind: 'empty', raw: text};
  const first = text.split(/\s+/, 1)[0];
  const word = first.replace(/^\//, '').toLowerCase();
  const name = commandAliases[word] || (commandNames.has(word) ? word : null);
  if (!name) return {kind: 'code', code: text, raw: text};
  return {kind: 'command', name, arg: text.slice(first.length).trim(), raw: text};
}

export function commandSuggestions(prefix = '') {
  const start = String(prefix).toLowerCase();
  return Object.entries(terminalCommands)
    .filter(([name]) => name.startsWith(start))
    .map(([name, meta]) => ({label: name, insert: name + (meta.arg ? ' ' : ''), detail: meta.hint, command: true}));
}

/** True when a typed expression looks finished enough for the live runner. */
export function inputComplete(raw, language = 'javascript') {
  const text = String(raw ?? '').trimEnd();
  if (!text.trim()) return false;
  let quote = '';
  let escaped = false;
  let depth = 0;
  for (const char of text) {
    if (quote) {
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === quote) quote = '';
      continue;
    }
    if (char === '"' || char === "'" || char === '`') {
      quote = char;
      continue;
    }
    if (char === '(' || char === '[' || char === '{') depth += 1;
    if (char === ')' || char === ']' || char === '}') depth -= 1;
    if (depth < 0) return false;
  }
  if (quote || depth !== 0) return false;
  if (/[+\-*/%&|^<>=,.:\\]$/.test(text)) return false;
  if (/\b(?:and|or|not|return|if|elsif|else|unless|while|until|for|do|def|class|module|begin|rescue|ensure|then|when|case|lambda|yield|await|new)$/i.test(text)) return false;
  if (language === 'python' && /:$/.test(text)) return false;
  if (language === 'ruby') {
    // A block opener without its `end` is not ready. Endless methods are the
    // one common exception, and they contain `=`.
    if (/^(?:def|class|module|if|unless|while|until|for|begin|case)\b/.test(text)
      && !/\bend\b/.test(text)
      && !/^def\s+[^\n]+\s=\s/.test(text)) return false;
    if (/\bdo\s*(?:\|[^|]*\|)?$/.test(text)) return false;
  }
  return true;
}

/**
 * Read the receiver and partial member at the caret. A simple literal or a
 * dotted name is enough; the UI asks the runtime only when it is safe.
 */
export function completionParts(source, caret) {
  const before = String(source ?? '').slice(0, Math.max(0, Number(caret) || 0));
  const receiver = /((?:[A-Za-z_$][\w$]*|"[^"]*"|'[^']*'|`[^`]*`|\[[^\]]*\]|\{[^}]*\}|\d+(?:\.\d+)?)(?:\.[A-Za-z_$][\w$]*(?:\([^)]*\))?)*)\.([A-Za-z_$?0-9]*)$/.exec(before);
  if (receiver) {
    // A chain entry may include a call, e.g. `.map(Number)`. Only the method
    // name matters for return-type inference.
    const [base, ...chain] = receiver[1].split('.').map(part => part.replace(/\([^)]*\)$/, ''));
    return {
      receiver: receiver[1],
      base,
      chain,
      prefix: receiver[2] || '',
      start: before.length - (receiver[2] || '').length
    };
  }
  const word = /([A-Za-z_$][\w$]*)$/.exec(before);
  return {
    receiver: null,
    base: '',
    chain: [],
    prefix: word ? word[1] : '',
    start: before.length - (word ? word[1].length : 0)
  };
}

/**
 * A script still has to survive after it runs. Indirect eval keeps a top-level
 * `const` in that eval only, so the shell promotes top-level `const`/`let` to
 * `var`. Nested blocks keep their real scope.
 */
export function promoteTopLevelDeclarations(source) {
  const text = String(source ?? '');
  let out = '';
  let quote = '';
  let escaped = false;
  let lineComment = false;
  let blockComment = false;
  let braces = 0;
  let parens = 0;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const next = text[index + 1];
    if (lineComment) {
      out += char;
      if (char === '\n') lineComment = false;
      continue;
    }
    if (blockComment) {
      out += char;
      if (char === '*' && next === '/') {
        out += next;
        index += 1;
        blockComment = false;
      }
      continue;
    }
    if (quote) {
      out += char;
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === quote) quote = '';
      continue;
    }
    if (char === '/' && next === '/') {
      out += char + next;
      index += 1;
      lineComment = true;
      continue;
    }
    if (char === '/' && next === '*') {
      out += char + next;
      index += 1;
      blockComment = true;
      continue;
    }
    if (char === '"' || char === "'" || char === '`') {
      quote = char;
      out += char;
      continue;
    }
    if (char === '{') braces += 1;
    if (char === '}') braces = Math.max(0, braces - 1);
    if (char === '(') parens += 1;
    if (char === ')') parens = Math.max(0, parens - 1);
    if (braces === 0 && parens === 0 && (char === 'c' || char === 'l')) {
      const word = char === 'c' ? 'const' : 'let';
      const before = text[index - 1] || '';
      const after = text.slice(index + word.length, index + word.length + 1);
      const boundary = before !== '.' && !/[A-Za-z0-9_$]/.test(before) && !/[A-Za-z0-9_$]/.test(after);
      // Only a statement start. This leaves `/const/` regexes, properties and
      // identifiers alone, and skips declarations inside loops.
      const preceding = text.slice(0, index).replace(/[ \t\r]+$/, '');
      const atStart = !preceding || preceding.endsWith('\n') || preceding.endsWith(';') || preceding.endsWith('}');
      if (boundary && atStart && text.startsWith(word, index)) {
        out += 'var';
        index += word.length - 1;
        continue;
      }
    }
    out += char;
  }
  return out;
}

export function literalType(receiver, language = 'javascript') {
  const value = String(receiver ?? '').trim();
  if (!value) return '';
  if (/^["'`]/.test(value)) return 'String';
  if (value.startsWith('[')) return 'Array';
  if (value.startsWith('{')) return language === 'ruby' ? 'Hash' : language === 'python' ? 'dict' : 'Object';
  if (/^-?\d+$/.test(value)) return language === 'javascript' ? 'Number' : 'Integer';
  if (/^-?\d*\.\d+$/.test(value)) return 'Float';
  if (/^(?:true|false)$/i.test(value)) return 'Boolean';
  if (/^(?:null|nil|none|undefined)$/i.test(value)) return 'NilClass';
  return '';
}

const identifier = /^[A-Za-z_$][\w$]*$/;

function bounded(text, limit = 8000) {
  const value = String(text ?? '');
  return value.length > limit ? value.slice(0, limit) : value;
}

function preview(value, limit = 120) {
  if (value === null) return 'null';
  if (value === undefined) return 'undefined';
  if (typeof value === 'string') return value.length > limit ? value.slice(0, limit) + '…' : value;
  if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint') return String(value);
  if (typeof value === 'function') return 'function ' + (value.name || '(anonymous)') + '()';
  try {
    const json = JSON.stringify(value);
    if (json === undefined) return String(value);
    return json.length > limit ? json.slice(0, limit) + '…' : json;
  } catch {
    return String(value).slice(0, limit);
  }
}

function typeOf(value) {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'Array';
  if (typeof value === 'object') return 'Object';
  if (typeof value === 'string') return 'String';
  return typeof value;
}

function parseStructured(raw, language, type) {
  const text = String(raw ?? '').trim();
  if (!text) return undefined;
  const declared = String(type || '').toLowerCase();
  // A string that happens to look like JSON is still a string.
  if (declared === 'string' || declared === 'str' || declared === 'symbol') return undefined;
  const looksStructured = /^[\[{]/.test(text);
  const typeSaysStructured = /^(?:Array|Hash|Object|List|Tuple|dict|map|set)$/i.test(String(type || '')) || ['javascript', 'ruby', 'python'].includes(language);
  if (!looksStructured || !typeSaysStructured) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function arrayVisual(values, original, truncated, type = 'Array') {
  const items = values.slice(0, 16).map(value => ({
    label: preview(value, 80),
    type: typeOf(value),
    tone: typeof value === 'number' ? (value < 0 ? 'warm' : 'mint') : 'lav'
  }));
  const numbers = values.filter(value => typeof value === 'number' && Number.isFinite(value));
  const numeric = values.length > 0 && numbers.length === values.length;
  let bars = null;
  if (numeric) {
    const max = Math.max(...numbers.map(value => Math.abs(value)), 1);
    bars = numbers.slice(0, 24).map((value, index) => ({
      label: String(index),
      value,
      width: Math.max(5, Math.round(100 * Math.abs(value) / max)),
      tone: value < 0 ? 'coral' : 'mint'
    }));
  }
  return {
    kind: 'array',
    type,
    size: values.length,
    preview: preview(values, 220),
    raw: bounded(original),
    truncated,
    items,
    bars,
    metrics: [
      {label: 'items', value: values.length},
      ...(numeric ? [{label: 'sum', value: numbers.reduce((sum, value) => sum + value, 0)}] : [])
    ],
    more: values.length > items.length
  };
}

function objectVisual(values, original, truncated, type = 'Object') {
  const entries = Object.entries(values).slice(0, 14).map(([key, value]) => ({
    key,
    preview: preview(value, 100),
    type: typeOf(value),
    tone: typeof value === 'number' ? (value < 0 ? 'warm' : 'mint') : 'lav'
  }));
  const numeric = entries.length > 0 && entries.every(entry => typeof values[entry.key] === 'number' && Number.isFinite(values[entry.key]));
  let bars = null;
  if (numeric) {
    const max = Math.max(...entries.map(entry => Math.abs(values[entry.key])), 1);
    bars = entries.map(entry => ({
      label: entry.key,
      value: values[entry.key],
      width: Math.max(5, Math.round(100 * Math.abs(values[entry.key]) / max)),
      tone: values[entry.key] < 0 ? 'coral' : 'mint'
    }));
  }
  return {
    kind: 'object',
    type,
    size: Object.keys(values).length,
    preview: preview(values, 220),
    raw: bounded(original),
    truncated,
    entries,
    bars,
    metrics: [{label: 'keys', value: Object.keys(values).length}],
    more: Object.keys(values).length > entries.length
  };
}

function textVisual(raw, type, language, truncated) {
  const text = String(raw ?? '');
  const clean = text.replace(/^(['"`])([\s\S]*)\1$/, '$2');
  const characters = [...clean].length;
  const lines = clean ? clean.split(/\r?\n/).length : 0;
  const words = clean.trim() ? clean.trim().split(/\s+/).length : 0;
  return {
    kind: 'string',
    type: type || (language === 'ruby' ? 'String' : language === 'python' ? 'str' : 'String'),
    size: characters,
    preview: preview(clean, 260),
    raw: bounded(text, 4000),
    truncated,
    metrics: [
      {label: 'chars', value: characters},
      {label: 'words', value: words},
      ...(lines > 1 ? [{label: 'lines', value: lines}] : [])
    ],
    meter: characters ? Math.max(3, Math.min(100, Math.round(characters / 2))) : 0
  };
}

/** Build a small, safe shape for the transcript spark and the Value lens. */
export function valueVisual(raw, language = 'javascript', type = '') {
  const truncated = String(raw ?? '').length > 8000;
  const parsed = parseStructured(raw, language, type);
  const declaredType = String(type || '');
  const generic = !declaredType || /^object$/i.test(declaredType);
  const listType = generic ? (language === 'python' ? 'list' : 'Array') : declaredType;
  const mapType = generic ? (language === 'ruby' ? 'Hash' : language === 'python' ? 'dict' : 'Object') : declaredType;
  if (Array.isArray(parsed)) return arrayVisual(parsed, raw, truncated, listType);
  if (parsed && typeof parsed === 'object') return objectVisual(parsed, raw, truncated, mapType);

  const text = String(raw ?? '').trim();
  const declared = String(type || '').toLowerCase();
  if (declared === 'number' || declared === 'integer' || declared === 'float' || (/^-?\d+(?:\.\d+)?$/.test(text) && text !== '')) {
    const number = Number(text);
    if (Number.isFinite(number)) {
      return {
        kind: 'number',
        type: declared === 'float' ? 'Float' : language === 'javascript' ? 'Number' : 'Integer',
        size: String(number).length,
        preview: String(number),
        raw: text,
        truncated,
        metrics: [{label: 'value', value: number}, {label: 'sign', value: number < 0 ? 'negative' : number === 0 ? 'zero' : 'positive'}],
        meter: Math.min(100, Math.max(4, Math.round(Math.log10(Math.abs(number) + 1) * 22)))
      };
    }
  }
  if (/^(?:true|false)$/i.test(text)) {
    return {kind: 'boolean', type: language === 'ruby' ? 'Boolean' : 'Boolean', size: 1, preview: text.toLowerCase(), raw: text, truncated, metrics: []};
  }
  if (/^(?:null|nil|none)$/i.test(text) || declared === 'undefined' || /^undefined$/i.test(text)) {
    return {kind: 'empty', type: declared || 'nil', size: 0, preview: text || 'nothing', raw: text, truncated, metrics: []};
  }
  if (declared === 'function') {
    return {kind: 'function', type: 'Function', size: 0, preview: preview(text, 160), raw: text, truncated, metrics: []};
  }
  if (text.startsWith('[') || text.startsWith('{')) {
    return {
      kind: 'text',
      type: type || 'value',
      size: text.length,
      preview: preview(text, 260),
      raw: bounded(text, 4000),
      truncated,
      metrics: [{label: 'chars', value: text.length}]
    };
  }
  return textVisual(text, type, language, truncated);
}

/** Read a saved Playground draft without touching the Playground itself. */
export function contextFromWorkspace(saved, preferred) {
  let parsed = saved;
  if (typeof saved === 'string') {
    try {
      parsed = JSON.parse(saved);
    } catch {
      return null;
    }
  }
  const code = parsed?.code;
  if (!code || typeof code !== 'object') return null;
  const ordered = [preferred, parsed.language, ...Object.keys(terminalLanguages)];
  for (const language of ordered) {
    if (!language || !terminalLanguages[language]) continue;
    if (typeof code[language] === 'string' && code[language].trim()) {
      return {language, code: code[language]};
    }
  }
  return null;
}


export function commandList() {
  return Object.entries(terminalCommands).map(([name, meta]) => ({
    name,
    arg: meta.arg,
    hint: meta.hint
  }));
}

