// Shared method record shape (DOC02).
//
// A method record is plain data. It never contains HTML. Renderers must use
// textContent so examples and descriptions stay text, not markup.

export const METHOD_RECORD_FIELDS = Object.freeze([
  'receiver',
  'arguments',
  'returns',
  'mutation',
  'errors',
  'example',
  'related',
  'provenance',
  'checkedAt'
]);

export const METHOD_RECORD_CHECKED_AT = '2026-12-17';

const MAX_RECEIVER = 120;
const MAX_ARGUMENTS = 12;
const MAX_ARGUMENT_NAME = 80;
const MAX_ARGUMENT_TYPE = 80;
const MAX_ARGUMENT_DESCRIPTION = 240;
const MAX_RETURNS = 240;
const MAX_ERRORS = 12;
const MAX_ERROR = 240;
const MAX_EXAMPLE = 2000;
const MAX_RELATED = 12;
const MAX_RELATED_ITEM = 120;
const MAX_PROVENANCE = 240;
const MAX_DATE = 40;

const MUTATING_NAMES = new Set([
  'add', 'addall', 'append', 'clear', 'copywithin', 'dedup', 'dedup_by',
  'delete', 'discard', 'drain', 'extend', 'fill', 'insert', 'pop', 'push',
  'remove', 'removeall', 'removeif', 'removerange', 'resize', 'retainall',
  'reverse', 'set', 'shift', 'shuffle', 'sort', 'splice', 'swap', 'truncate',
  'unshift', 'update'
]);

const PURE_PREFIX = /^(?:Returns|Reports|Tests|Checks|Reads|Gets|Finds|Counts|Creates|Produces|Yields|Converts|Formats|Joins|Splits|Compares|Searches|Rounds|Limits|Clamps|Calculates|Computes|Encodes|Decodes|Parses|Maps|Filters|Reduces|Pads|Trims|Strips|Normalizes|Replaces)\b/i;
const MUTATES_PREFIX = /\b(?:in place|mutates|modifies this|updates this|removes .* from this|adds .* to this|stores .* in this|appends .* to this|inserts .* into this|clears .*)\b/i;
const ERROR_WORD = /\b(?:raises|throws|panics|error)\b/i;

function cleanText(value, max) {
  if (typeof value !== 'string' && typeof value !== 'number') return '';
  return String(value)
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

function cleanMultiline(value, max) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ')
    .replace(/\r\n?/g, '\n')
    .trim()
    .slice(0, max);
}

function normalizeMutation(value) {
  const text = cleanText(value, 40).toLowerCase();
  if (['none', 'pure', 'read-only', 'readonly', 'no', 'false'].includes(text)) return 'none';
  if (['mutates', 'mutate', 'mutating', 'yes', 'true', 'in-place'].includes(text)) return 'mutates';
  return 'unknown';
}

function normalizeDate(value) {
  const text = cleanText(value, MAX_DATE);
  if (!text) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})?)?$/.exec(text);
  if (!match) return '';
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const calendar = new Date(Date.UTC(year, month - 1, day));
  if (calendar.getUTCFullYear() !== year || calendar.getUTCMonth() !== month - 1 || calendar.getUTCDate() !== day) return '';
  if (!Number.isFinite(Date.parse(text))) return '';
  return text;
}

function normalizeArgument(value) {
  if (typeof value === 'string' || typeof value === 'number') {
    const name = cleanText(value, MAX_ARGUMENT_NAME);
    return name ? {name, type: '', optional: false, description: ''} : null;
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const name = cleanText(value.name, MAX_ARGUMENT_NAME);
  const type = cleanText(value.type, MAX_ARGUMENT_TYPE);
  const description = cleanText(value.description, MAX_ARGUMENT_DESCRIPTION);
  if (!name && !type && !description) return null;
  return {
    name: name || 'value',
    type,
    optional: value.optional === true || value.optional === 'true',
    description
  };
}

function normalizeArguments(value) {
  const list = Array.isArray(value) ? value : value === undefined || value === null || value === '' ? [] : [value];
  const result = [];
  for (const item of list) {
    const argument = normalizeArgument(item);
    if (!argument) continue;
    result.push(argument);
    if (result.length >= MAX_ARGUMENTS) break;
  }
  return result;
}

function normalizeStringList(value, maxItems, maxLength) {
  const list = Array.isArray(value) ? value : value === undefined || value === null || value === '' ? [] : [value];
  const result = [];
  const seen = new Set();
  for (const item of list) {
    const text = cleanText(item, maxLength);
    if (!text || seen.has(text)) continue;
    seen.add(text);
    result.push(text);
    if (result.length >= maxItems) break;
  }
  return result;
}

function normalizeProvenance(value) {
  const source = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  return {
    source: cleanText(source.source, MAX_PROVENANCE),
    url: cleanText(source.url, MAX_PROVENANCE),
    owner: cleanText(source.owner, MAX_PROVENANCE)
  };
}

export function createMethodRecord(input = {}) {
  const source = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  return {
    receiver: cleanText(source.receiver, MAX_RECEIVER),
    arguments: normalizeArguments(source.arguments),
    returns: cleanText(source.returns, MAX_RETURNS),
    mutation: normalizeMutation(source.mutation),
    errors: normalizeStringList(source.errors, MAX_ERRORS, MAX_ERROR),
    example: cleanMultiline(source.example, MAX_EXAMPLE),
    related: normalizeStringList(source.related, MAX_RELATED, MAX_RELATED_ITEM),
    provenance: normalizeProvenance(source.provenance),
    checkedAt: normalizeDate(source.checkedAt)
  };
}

export function normalizeMethodRecord(record) {
  return createMethodRecord(record);
}

/**
 * Build the full record passed to the Playground method dock. It keeps the
 * rich method info (description, signature, validation, topic) and fills in
 * the shared record fields, so the reading modes never receive a stripped
 * object.
 */
export function buildMethodDockRecord({
  name = '',
  methodType = '',
  methodReceiver = '',
  info = null,
  doc = null,
  example = '',
  owner = '',
  topic = null
} = {}) {
  const recordInfo = info && typeof info === 'object' && !Array.isArray(info) ? info : {};
  const description = recordInfo.description || doc?.description || '';
  const signature = recordInfo.signature || doc?.signature || '';
  const source = recordInfo.source || doc?.source || (doc?.name ? 'Local reference' : '');
  const url = recordInfo.url || recordInfo.validation?.primaryUrl || '';
  const topicTitle = cleanText(topic?.title || doc?.name || methodType || recordInfo.receiver || '', 160);
  const topicUrl = cleanText(topic?.url || url || '', 500);
  return {
    ...recordInfo,
    name: cleanText(recordInfo.name || name, 120),
    receiver: methodReceiver || recordInfo.receiver || methodType || '',
    signature: cleanText(signature, 300),
    description,
    returns: recordInfo.returns || '',
    arguments: Array.isArray(recordInfo.arguments) ? recordInfo.arguments : argumentsFromSignature(signature),
    mutation: recordInfo.mutation || inferMutation(name, description),
    errors: Array.isArray(recordInfo.errors) ? recordInfo.errors : errorsFromDescription(description),
    example: example || recordInfo.example || '',
    related: Array.isArray(recordInfo.related) ? recordInfo.related : [],
    provenance: recordInfo.source
      ? {source: recordInfo.source, owner: owner || recordInfo.owner || '', url: recordInfo.url || ''}
      : (doc?.name ? {source: 'Local reference', owner: doc.name} : recordInfo.provenance),
    checkedAt: recordInfo.checkedAt || '',
    validation: recordInfo.validation || null,
    topic: topicTitle || topicUrl ? {title: topicTitle, url: topicUrl} : null
  };
}

export function mergeMethodRecord(base, extra) {
  const left = normalizeMethodRecord(base);
  const right = extra && typeof extra === 'object' && !Array.isArray(extra) ? extra : {};
  const merged = {...left};
  for (const field of METHOD_RECORD_FIELDS) {
    if (!Object.hasOwn(right, field) || right[field] === undefined || right[field] === null) continue;
    if (field === 'provenance') {
      const provenance = right.provenance && typeof right.provenance === 'object' && !Array.isArray(right.provenance)
        ? right.provenance
        : {};
      merged.provenance = {
        source: cleanText(provenance.source, MAX_PROVENANCE) || left.provenance.source,
        url: cleanText(provenance.url, MAX_PROVENANCE) || left.provenance.url,
        owner: cleanText(provenance.owner, MAX_PROVENANCE) || left.provenance.owner
      };
      continue;
    }
    if (field === 'arguments' || field === 'errors' || field === 'related') {
      const list = Array.isArray(right[field]) ? right[field] : [right[field]];
      if (!list.length) continue;
      merged[field] = right[field];
      continue;
    }
    if (field === 'mutation') {
      const mutation = normalizeMutation(right.mutation);
      if (mutation !== 'unknown') merged.mutation = mutation;
      continue;
    }
    const text = cleanText(right[field], field === 'example' ? MAX_EXAMPLE : MAX_PROVENANCE);
    if (text) merged[field] = right[field];
  }
  return normalizeMethodRecord(merged);
}

export function methodRecordCompleteness(record) {
  const normalized = normalizeMethodRecord(record);
  const filled = [];
  const missing = [];
  const check = (field, present) => (present ? filled : missing).push(field);
  check('receiver', Boolean(normalized.receiver));
  check('arguments', normalized.arguments.length > 0);
  check('returns', Boolean(normalized.returns));
  check('mutation', normalized.mutation !== 'unknown');
  check('errors', normalized.errors.length > 0);
  check('example', Boolean(normalized.example));
  check('related', normalized.related.length > 0);
  check('provenance', Boolean(normalized.provenance.source || normalized.provenance.url || normalized.provenance.owner));
  check('checkedAt', Boolean(normalized.checkedAt));
  return {
    complete: missing.length === 0,
    missing,
    filled: filled.length,
    total: METHOD_RECORD_FIELDS.length
  };
}

export function methodRecordSummary(record) {
  const normalized = normalizeMethodRecord(record);
  const argumentsText = normalized.arguments.length
    ? normalized.arguments.map(argument => {
      const type = argument.type ? `: ${argument.type}` : '';
      const optional = argument.optional ? '?' : '';
      return `${argument.name}${optional}${type}`;
    }).join(', ')
    : 'Not recorded';
  const provenance = [normalized.provenance.source, normalized.provenance.owner, normalized.provenance.url]
    .filter(Boolean)
    .join(' · ') || 'Not recorded';
  return [
    {field: 'receiver', label: 'Receiver', value: normalized.receiver || 'Not recorded'},
    {field: 'arguments', label: 'Arguments', value: argumentsText},
    {field: 'returns', label: 'Returns', value: normalized.returns || 'Not recorded'},
    {field: 'mutation', label: 'Mutation', value: normalized.mutation === 'unknown' ? 'Not recorded' : normalized.mutation},
    {field: 'errors', label: 'Errors', value: normalized.errors.length ? normalized.errors.join('; ') : 'Not recorded'},
    {field: 'example', label: 'Example', value: normalized.example || 'Not recorded'},
    {field: 'related', label: 'Related', value: normalized.related.length ? normalized.related.join(', ') : 'Not recorded'},
    {field: 'provenance', label: 'Provenance', value: provenance},
    {field: 'checkedAt', label: 'Checked', value: normalized.checkedAt || 'Not recorded'}
  ];
}

export function inferMutation(name, description = '') {
  const key = cleanText(name, 80).toLowerCase();
  const copy = cleanText(description, 400);
  if (MUTATING_NAMES.has(key)) return 'mutates';
  if (MUTATES_PREFIX.test(copy)) return 'mutates';
  if (PURE_PREFIX.test(copy)) return 'none';
  return 'unknown';
}

function splitArguments(text) {
  const parts = [];
  let current = '';
  let depth = 0;
  for (const char of text) {
    if (char === '(' || char === '[' || char === '{' || char === '<') depth += 1;
    else if (char === ')' || char === ']' || char === '}' || char === '>') depth = Math.max(0, depth - 1);
    if (char === ',' && depth === 0) {
      if (current.trim()) parts.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

export function argumentsFromSignature(signature) {
  const text = cleanText(signature, 400);
  const open = text.indexOf('(');
  if (open < 0) return [];
  let depth = 0;
  let close = -1;
  for (let index = open; index < text.length; index++) {
    const char = text[index];
    if (char === '(') depth += 1;
    else if (char === ')') {
      depth -= 1;
      if (depth === 0) {
        close = index;
        break;
      }
    }
  }
  if (close < 0) return [];
  const inside = text.slice(open + 1, close).trim();
  if (!inside || inside === 'void' || inside === 'self' || inside === '&self' || inside === '&mut self') return [];
  const result = [];
  for (const raw of splitArguments(inside)) {
    let part = raw.trim();
    if (!part) continue;
    let optional = false;
    if (part.includes('=')) {
      optional = true;
      part = part.split('=')[0].trim();
    }
    if (part.endsWith('?')) {
      optional = true;
      part = part.slice(0, -1).trim();
    }
    if (part.startsWith('...')) part = part.slice(3).trim();
    let name = part;
    let type = '';
    if (part.includes(':')) {
      const [left, ...rest] = part.split(':');
      name = left.trim();
      type = rest.join(':').trim();
    } else {
      const tokens = part.split(/\s+/).filter(Boolean);
      if (tokens.length > 1) {
        name = tokens.at(-1);
        type = tokens.slice(0, -1).join(' ');
      }
    }
    const pointer = name.match(/^[*&]+/)?.[0] || '';
    name = cleanText(name.slice(pointer.length), MAX_ARGUMENT_NAME);
    if (!name) continue;
    result.push({
      name,
      type: cleanText(pointer ? `${type} ${pointer}` : type, MAX_ARGUMENT_TYPE),
      optional,
      description: ''
    });
    if (result.length >= MAX_ARGUMENTS) break;
  }
  return result;
}

export function errorsFromDescription(description) {
  const text = cleanText(description, 400);
  return text && ERROR_WORD.test(text) ? [text] : [];
}
