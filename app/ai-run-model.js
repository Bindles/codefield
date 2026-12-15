// AI workflow run model (AW02).
//
// One pure, browser-safe reducer for the event stream described in
// docs/ai-workflow-visualization.md section 7. No DOM, no network, no imports.
//
// Events are append-only records. The model validates each event defensively,
// removes secrets and binary content, keeps a bounded ordered window, and
// derives the current step, file map and change summary from that window.
// Duplicate and out-of-order delivery produce the same projection as ordered
// delivery. A missing seq is reported as a gap, never filled with a guess.

export const RUN_MODEL_VERSION = 1;
export const MAX_EVENTS = 500;
export const MAX_STEPS = 200;
export const MAX_SUMMARY_CHARS = 240;
export const MAX_EVENT_DATA_BYTES = 4096;
export const MAX_STEP_EVIDENCE_BYTES = 4096;
export const MAX_RUN_EVIDENCE_BYTES = 65536;

export const EVENT_KINDS = Object.freeze([
  'run.started',
  'plan.updated',
  'step.started',
  'step.finished',
  'file.read',
  'file.write',
  'file.diff',
  'command.started',
  'command.finished',
  'test.started',
  'test.finished',
  'message.delta',
  'approval.requested',
  'approval.resolved',
  'summary.updated',
  'run.finished',
  'run.failed',
  'run.cancelled',
  'error'
]);

export const STEP_KINDS = Object.freeze([
  'plan', 'read', 'write', 'run', 'test', 'ask', 'approve', 'summarize', 'finish', 'error'
]);

export const STEP_STATUSES = Object.freeze([
  'pending', 'active', 'done', 'failed', 'skipped', 'waiting'
]);

export const RUN_STATUSES = Object.freeze([
  'running', 'waiting', 'paused', 'done', 'failed', 'cancelled'
]);

export const FILE_ACTIONS = Object.freeze(['read', 'write', 'create', 'delete', 'rename']);

const EVENT_KIND_SET = new Set(EVENT_KINDS);
const STEP_KIND_SET = new Set(STEP_KINDS);
const STEP_STATUS_SET = new Set(STEP_STATUSES);
const FILE_ACTION_SET = new Set(FILE_ACTIONS);
const TERMINAL_KINDS = new Set(['run.finished', 'run.failed', 'run.cancelled']);

// Step-scoped events must carry a stepId. The remaining events open, close or
// annotate the run itself (plan.updated is run-scoped in the v1 stream).
const STEP_SCOPED = new Set([
  'step.started', 'step.finished', 'file.read', 'file.write', 'file.diff',
  'command.started', 'command.finished', 'test.started', 'test.finished',
  'message.delta', 'approval.requested', 'approval.resolved', 'summary.updated', 'error'
]);

const SECRET_KEY_SET = new Set([
  'apikey', 'accesskey', 'accesskeyid', 'secretkey', 'privatekey', 'signingkey',
  'encryptionkey', 'key', 'token', 'accesstoken', 'refreshtoken', 'authtoken',
  'idtoken', 'sessiontoken', 'secret', 'clientsecret', 'password', 'passwd',
  'pwd', 'passphrase', 'cookie', 'setcookie', 'authorization',
  'proxyauthorization', 'credentials', 'credential', 'session', 'sessionid',
  'jwt', 'bearer', 'xapikey', 'xauthtoken', 'secrets', 'tokens', 'keys',
  'passwords', 'cookies', 'credentialslist'
]);

const BINARY_KEY_SET = new Set([
  'binary', 'base64', 'image', 'audio', 'video', 'blob', 'buffer'
]);

const CONTENT_KEY_SET = new Set([
  'diff', 'patch', 'text', 'content', 'contents', 'code', 'source', 'body',
  'output', 'stdout', 'stderr', 'filecontent'
]);

const PROMPT_RESPONSE_KEY_SET = new Set([
  'prompt', 'rawprompt', 'userprompt', 'systemprompt', 'response', 'rawresponse',
  'providerresponse', 'modelresponse', 'completion', 'rawcompletion',
  'requestbody', 'responsebody'
]);

const SECRET_KEY_SUFFIX = /(?:apikey|accesskey|secret|token|password|passwd|cookie|authorization|privatekey|credential)$/i;

const encoder = new TextEncoder();

function byteLength(text) {
  return encoder.encode(String(text ?? '')).length;
}

function jsonBytes(value) {
  try {
    const json = JSON.stringify(value);
    return json === undefined ? 0 : byteLength(json);
  } catch {
    return Number.POSITIVE_INFINITY;
  }
}

function isPlainObject(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  try {
    return Object.prototype.toString.call(value) === '[object Object]';
  } catch {
    return false;
  }
}

function truncateChars(value, maxChars) {
  const chars = Array.from(String(value ?? ''));
  if (chars.length <= maxChars) return chars.join('');
  if (maxChars <= 0) return '';
  return chars.slice(0, maxChars - 1).join('') + '…';
}

function toNonNegativeInt(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return Math.max(0, Math.trunc(value));
  if (typeof value === 'string' && /^\s*\d+\s*$/.test(value)) return Math.trunc(Number(value));
  return null;
}

function toInt(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return Math.trunc(value);
  if (typeof value === 'string' && /^\s*-?\d+\s*$/.test(value)) return Math.trunc(Number(value));
  return null;
}

function toFiniteNumber(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) return Number(value);
  return null;
}

function escapeRegExp(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normaliseSlashes(value) {
  return String(value ?? '').trim().replace(/\\/g, '/').replace(/\/{2,}/g, '/');
}

function normaliseRelative(parts) {
  const out = [];
  for (const part of parts) {
    if (!part || part === '.') continue;
    if (part === '..') {
      if (out.length && out[out.length - 1] !== '..') out.pop();
      else out.push('..');
    } else out.push(part);
  }
  return out;
}

function normalisePath(value) {
  let path = normaliseSlashes(value);
  if (!path) return '';
  if (path === '~') return '~';
  if (path.startsWith('~/')) return '~/' + normaliseRelative(path.slice(2).split('/')).join('/');
  const drive = /^[A-Za-z]:\//.exec(path);
  if (drive) {
    const rest = normaliseRelative(path.slice(drive[0].length).split('/')).join('/');
    return drive[0] + rest;
  }
  if (path.startsWith('/')) return '/' + normaliseRelative(path.slice(1).split('/')).join('/');
  return normaliseRelative(path.split('/')).join('/');
}

function homePattern(home) {
  if (!home) return '';
  const clean = normaliseSlashes(home).replace(/\/+$/, '');
  if (!clean) return '';
  // Accept either slash in the text. Escape literal separators as [\\/]+.
  return clean.split('/').map(escapeRegExp).join('[\\\\/]+');
}

function createRedactor(options = {}) {
  const fullPaths = options.fullPaths === true;
  const workspace = options.workspace ? normaliseSlashes(options.workspace).replace(/\/+$/, '') : '';
  const home = options.home ? normaliseSlashes(options.home).replace(/\/+$/, '') : '';
  const customHome = home ? new RegExp(homePattern(home) + '(?=[\\\\/\\s"\'`<>|,;:)=]|$)', 'gi') : null;

  function replaceHome(text) {
    let out = String(text);
    if (customHome) out = out.replace(customHome, '~');
    out = out
      .replace(/\b[A-Za-z]:[\\/]+Users[\\/]+[^\\/\s"'`<>|,;:)=]+/gi, '~')
      .replace(/(^|[\s"'`(=:[{,/])\/(?:Users|home)\/[^/\\\s"'`<>|,;:)=]+/g, '$1~')
      .replace(/(^|[\s"'`(=:[{,/])\/root(?=[/\\\s"'`<>|,;:)=]|$)/g, '$1~');
    return out;
  }

  function isSensitivePath(rawPath) {
    const path = normaliseSlashes(rawPath).toLowerCase();
    if (!path) return false;
    const parts = path.split('/').filter(Boolean);
    const base = parts[parts.length - 1] || '';
    if (base === '.env' || (/^\.env\./.test(base) && !/\.(?:example|sample|template|dist)$/.test(base))) return true;
    if ([
      'id_rsa', 'id_ed25519', 'id_ecdsa', 'id_dsa', 'authorized_keys', 'known_hosts',
      'credentials', 'credentials.json', 'secrets.json', '.npmrc', '.netrc', '.pypirc'
    ].includes(base)) return true;
    if (/\.(?:pem|key|p12|pfx|jks|keystore|kdbx|gpg|asc)$/.test(base)) return true;
    if (parts.some(segment => ['.ssh', '.aws', '.gnupg', '.kube', '.docker', 'secrets', 'private', 'keys'].includes(segment))) return true;
    if (/(?:^|[._-])(?:secret|token|password|passwd|private[-_]?key)(?:[._-]|$)/.test(base)) return true;
    return false;
  }

  function cleanPath(rawPath, ctx) {
    let path = normaliseSlashes(rawPath);
    if (!path) return '';
    if (path.length > 400) {
      path = truncateChars(path, 400);
      if (ctx) ctx.redacted = true;
    }
    if (isBinaryString(path)) {
      if (ctx) ctx.redacted = true;
      return '[redacted path]';
    }
    path = normalisePath(path);
    if (workspace) {
      const lowerPath = path.toLowerCase();
      const lowerRoot = workspace.toLowerCase();
      if (lowerPath === lowerRoot) path = '.';
      else if (lowerPath.startsWith(lowerRoot + '/')) path = path.slice(workspace.length + 1);
    }
    const beforeHome = path;
    path = replaceHome(path).replace(/~\\/g, '~/');
    if (path !== beforeHome && ctx) ctx.redacted = true;
    if (!fullPaths && /^(?:[A-Za-z]:\/|\/)/.test(path)) {
      const parts = path.split('/').filter(Boolean);
      path = '…/' + parts.slice(-2).join('/');
      if (ctx) ctx.redacted = true;
    }
    return path;
  }

  function replaceSecrets(raw, ctx) {
    let text = String(raw ?? '');
    let changed = false;
    const swap = (regex, replacement) => {
      const next = text.replace(regex, replacement);
      if (next !== text) {
        changed = true;
        text = next;
      }
    };

    swap(/-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/gi, '[redacted key]');
    swap(/-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*$/gi, '[redacted key]');
    swap(/\b(set-cookie|cookie|authorization|proxy-authorization)\s*:\s*[^\r\n]+/gi, (_match, name) => `${name}: [redacted]`);
    swap(/\bBearer\s+[A-Za-z0-9._~+/=-]{6,}/gi, 'Bearer [redacted]');
    swap(/(\b(?:https?|ftp|postgres(?:ql)?|mysql|redis|mongodb(?:\+srv)?):\/\/)([^/\s:@]+):([^/\s@]+)@/gi, '$1[redacted]@');
    swap(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{4,}\b/g, '[redacted token]');
    swap(/\b(?:sk_live_|sk_test_|sk-proj-|sk-|ghp_|gho_|ghu_|ghs_|ghr_|github_pat_|xox[baprs]-|glpat-|npm_)[A-Za-z0-9_-]{8,}/g, '[redacted token]');
    swap(/\bAKIA[0-9A-Z]{16}\b/g, '[redacted token]');
    swap(/\bAIza[0-9A-Za-z_-]{20,}\b/g, '[redacted token]');
    swap(/(\b(?:api[_-]?key|access[_-]?token|refresh[_-]?token|auth[_-]?token|client[_-]?secret|password|passwd|pwd|secret|token|session[_-]?id)\b\s*[:=]\s*)(["']?)([^\s"'`,;]{3,})\2/gi, (_match, prefix, quote, value) => {
      if (/^\[redacted/.test(value)) return `${prefix}${quote}${value}${quote}`;
      return `${prefix}${quote}[redacted]${quote}`;
    });
    swap(/([A-Za-z0-9_]*(?:api[_-]?key|access[_-]?token|refresh[_-]?token|auth[_-]?token|client[_-]?secret|password|passwd|pwd|secret|token|session[_-]?id))(\s*[:=]\s*)["']?[^\s"'`,;]+["']?/gi, (_match, key, separator) => `${key}${separator}[redacted]`);

    const emails = text.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[redacted email]');
    if (emails !== text) {
      changed = true;
      text = emails;
    }
    const ips = text.replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, match => {
      const parts = match.split('.');
      return parts.every(part => Number(part) <= 255) ? '[redacted ip]' : match;
    });
    if (ips !== text) {
      changed = true;
      text = ips;
    }
    const ipv6 = text
      .replace(/(?<![0-9A-Za-z_:])(?:[0-9a-fA-F]{1,4}:){3,7}[0-9a-fA-F]{1,4}(?![0-9A-Za-z_:])/g, '[redacted ip]')
      .replace(/(?<![0-9A-Za-z_:])(?:(?:[0-9a-fA-F]{1,4}:){1,7}:(?:[0-9a-fA-F]{1,4}(?::[0-9a-fA-F]{1,4})*)?|::[0-9a-fA-F]{1,4}(?::[0-9a-fA-F]{1,4})*)(?![0-9A-Za-z_:])/g, '[redacted ip]');
    if (ipv6 !== text) {
      changed = true;
      text = ipv6;
    }
    const homed = replaceHome(text);
    if (homed !== text) {
      changed = true;
      text = homed.replace(/~\\/g, '~/');
    }
    if (changed && ctx) ctx.redacted = true;
    return text;
  }

  function cleanText(raw, ctx, {maxChars = Infinity, singleLine = false} = {}) {
    if (typeof raw !== 'string') return '';
    let text = raw;
    if (text.length > 40000) {
      text = truncateChars(text, 20000);
      if (ctx) ctx.redacted = true;
    }
    if (isBinaryString(text)) {
      if (ctx) ctx.redacted = true;
      return '[redacted binary]';
    }
    text = replaceSecrets(text, ctx);
    if (singleLine) text = text.replace(/\s+/g, ' ').trim();
    if (Number.isFinite(maxChars)) {
      const capped = truncateChars(text, maxChars);
      if (capped !== text) {
        if (ctx) ctx.redacted = true;
        text = capped;
      }
    }
    return text;
  }

  return {cleanText, cleanPath, isSensitivePath};
}

function isBinaryString(value) {
  const text = String(value ?? '');
  if (text.includes('\u0000')) return true;
  const sample = text.slice(0, 4096);
  let control = 0;
  for (let index = 0; index < sample.length; index++) {
    const code = sample.charCodeAt(index);
    if (code < 32 && code !== 9 && code !== 10 && code !== 13) control += 1;
  }
  return sample.length >= 8 && control / sample.length > 0.1;
}

function normaliseKeyName(key) {
  return String(key ?? '').toLowerCase().replace(/[-_\s]/g, '');
}

function isSecretKey(key) {
  const clean = normaliseKeyName(key);
  return SECRET_KEY_SET.has(clean) || SECRET_KEY_SUFFIX.test(clean);
}

function isBinaryKey(key) {
  const clean = normaliseKeyName(key);
  return BINARY_KEY_SET.has(clean) || clean.endsWith('base64') || clean.endsWith('binary');
}

function isPromptResponseKey(key) {
  const clean = normaliseKeyName(key);
  if (PROMPT_RESPONSE_KEY_SET.has(clean)) return true;
  if (/^(?:raw|user|system|developer)?prompt(?:text|content|body)?$/.test(clean)) return true;
  if (/^(?:raw|provider|model)?response(?:text|content|body)?$/.test(clean)) return true;
  return false;
}

function redactContentKeys(value, marker, seen = new Set()) {
  if (!value || typeof value !== 'object' || seen.has(value)) return false;
  seen.add(value);
  let changed = false;
  if (Array.isArray(value)) {
    for (const item of value) changed = redactContentKeys(item, marker, seen) || changed;
  } else {
    for (const key of Object.keys(value)) {
      const normal = normaliseKeyName(key);
      if (CONTENT_KEY_SET.has(normal)) {
        if (value[key] !== marker) {
          value[key] = marker;
          changed = true;
        }
      } else if (value[key] && typeof value[key] === 'object') {
        changed = redactContentKeys(value[key], marker, seen) || changed;
      }
    }
  }
  return changed;
}

function sanitiseValue(value, redactor, ctx, depth, seen, keyName = '') {
  if (value === null) return null;
  if (typeof value === 'string') {
    if (isBinaryKey(keyName)) {
      ctx.redacted = true;
      return '[redacted binary]';
    }
    if (keyName && (normaliseKeyName(keyName) === 'path' || normaliseKeyName(keyName) === 'filepath' || normaliseKeyName(keyName) === 'cwd')) {
      return redactor.cleanPath(value, ctx);
    }
    return redactor.cleanText(value, ctx, {maxChars: 8192});
  }
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'bigint') return redactor.cleanText(String(value), ctx, {maxChars: 64});
  if (typeof value !== 'object') return undefined;
  if (seen.has(value)) {
    ctx.redacted = true;
    return '[redacted cycle]';
  }
  if (depth > 6) {
    ctx.redacted = true;
    return '[redacted depth]';
  }
  seen.add(value);
  try {
    if (Array.isArray(value)) {
      const limit = 100;
      if (value.length > limit) ctx.redacted = true;
      const out = [];
      const count = Math.min(value.length, limit);
      for (let index = 0; index < count; index++) {
        let item;
        try { item = value[index]; } catch { ctx.redacted = true; continue; }
        const clean = sanitiseValue(item, redactor, ctx, depth + 1, seen);
        if (clean !== undefined) out.push(clean);
      }
      return out;
    }
    if (!isPlainObject(value)) {
      ctx.redacted = true;
      return '[redacted value]';
    }
    const out = {};
    let keys;
    try { keys = Object.keys(value); } catch { ctx.redacted = true; return {}; }
    if (keys.length > 100) ctx.redacted = true;
    for (const key of keys.slice(0, 100)) {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
        ctx.redacted = true;
        continue;
      }
      const cleanKey = redactor.cleanText(key, ctx, {maxChars: 80, singleLine: true}) || 'redacted';
      if (isSecretKey(key)) {
        ctx.redacted = true;
        out[cleanKey] = '[redacted]';
        continue;
      }
      if (isPromptResponseKey(key)) {
        ctx.redacted = true;
        out[cleanKey] = '[redacted]';
        continue;
      }
      if (isBinaryKey(key)) {
        ctx.redacted = true;
        out[cleanKey] = '[redacted binary]';
        continue;
      }
      let raw;
      try { raw = value[key]; } catch { ctx.redacted = true; continue; }
      const clean = sanitiseValue(raw, redactor, ctx, depth + 1, seen, key);
      if (clean !== undefined) out[cleanKey] = clean;
    }
    return out;
  } finally {
    seen.delete(value);
  }
}

function findLongestString(node, found = {length: 0}, seen = new Set()) {
  if (!node || typeof node !== 'object' || seen.has(node)) return found;
  seen.add(node);
  if (Array.isArray(node)) {
    for (let index = 0; index < node.length; index++) {
      const value = node[index];
      if (typeof value === 'string' && value.length > found.length) {
        found.length = value.length;
        found.parent = node;
        found.key = index;
        found.value = value;
      } else if (value && typeof value === 'object') findLongestString(value, found, seen);
    }
  } else {
    for (const key of Object.keys(node)) {
      const value = node[key];
      if (typeof value === 'string' && value.length > found.length) {
        found.length = value.length;
        found.parent = node;
        found.key = key;
        found.value = value;
      } else if (value && typeof value === 'object') findLongestString(value, found, seen);
    }
  }
  return found;
}

function fitPayloadToBytes(value, limit) {
  let copy;
  try {
    copy = JSON.parse(JSON.stringify(value));
  } catch {
    return {truncated: true};
  }
  if (jsonBytes(copy) <= limit) return copy;
  for (let guard = 0; guard < 80 && jsonBytes(copy) > limit; guard++) {
    const found = findLongestString(copy);
    if (!found || !found.parent) break;
    const excess = jsonBytes(copy) - limit;
    const currentChars = Array.from(found.value).length;
    const keep = Math.max(0, currentChars - Math.max(excess + 8, Math.ceil(currentChars * 0.2)));
    found.parent[found.key] = truncateChars(found.value, keep);
  }
  return jsonBytes(copy) <= limit ? copy : {truncated: true};
}

function sanitiseData(rawData, {redactor, ctx, kind, sensitive, allowDiff, allowContent}) {
  if (rawData === undefined) return {data: {}, redacted: false};
  const seen = new Set();
  let clean = sanitiseValue(rawData, redactor, ctx, 0, seen);
  if (!isPlainObject(clean)) clean = {};
  if (kind === 'file.diff' && !allowDiff) {
    if (redactContentKeys(clean, '[redacted diff]')) ctx.redacted = true;
  } else if (kind !== 'message.delta' && (sensitive || !allowContent)) {
    if (redactContentKeys(clean, '[redacted content]')) ctx.redacted = true;
  }
  let bytes = jsonBytes(clean);
  if (bytes > MAX_EVENT_DATA_BYTES) {
    ctx.redacted = true;
    clean = fitPayloadToBytes(clean, MAX_EVENT_DATA_BYTES);
    if (!isPlainObject(clean)) clean = {truncated: true};
    if (jsonBytes(clean) > MAX_EVENT_DATA_BYTES) clean = {truncated: true};
  }
  return {data: clean, redacted: ctx.redacted};
}

export function redactText(value, options = {}) {
  const redactor = createRedactor(options);
  return redactor.cleanText(String(value ?? ''), null, options);
}

export function redactPath(value, options = {}) {
  const redactor = createRedactor(options);
  return redactor.cleanPath(String(value ?? ''), null);
}

export function isSensitivePath(value) {
  return createRedactor().isSensitivePath(value);
}

export function validateEvent(raw, options = {}) {
  try {
    if (!isPlainObject(raw)) return {ok: false, reason: 'invalid_event', detail: 'Event must be an object.'};
    const ctx = {redacted: false};
    const redactor = options.redactor || createRedactor(options);
    const version = raw.v;
    if (version !== RUN_MODEL_VERSION) {
      return {ok: false, reason: 'unsupported_version', detail: 'Only schema version 1 is supported.'};
    }
    const rawKind = raw.kind;
    if (typeof rawKind !== 'string' || !EVENT_KIND_SET.has(rawKind)) {
      return {ok: false, reason: 'unknown_kind', detail: 'Unknown event kind.'};
    }
    const kind = rawKind;
    const rawId = raw.id;
    if (typeof rawId !== 'string' || !rawId.trim() || rawId.length > 200) {
      return {ok: false, reason: 'invalid_event', detail: 'Event id must be a short non-empty string.'};
    }
    const rawRunId = raw.runId;
    if (typeof rawRunId !== 'string' || !rawRunId.trim() || rawRunId.length > 200) {
      return {ok: false, reason: 'invalid_event', detail: 'Run id must be a short non-empty string.'};
    }
    const rawSeq = raw.seq;
    if (typeof rawSeq !== 'number' || !Number.isSafeInteger(rawSeq) || rawSeq < 1 || rawSeq > 1_000_000_000) {
      return {ok: false, reason: 'invalid_event', detail: 'seq must be a positive integer.'};
    }
    if (raw.ts !== undefined && raw.ts !== null && raw.ts !== '') {
      if (typeof raw.ts !== 'string' || raw.ts.length > 64 || Number.isNaN(Date.parse(raw.ts))) {
        return {ok: false, reason: 'invalid_event', detail: 'ts must be an ISO time string.'};
      }
    }
    let rawStepId = raw.stepId;
    if (STEP_SCOPED.has(kind)) {
      if (typeof rawStepId !== 'string' || !rawStepId.trim() || rawStepId.length > 200) {
        return {ok: false, reason: 'missing_step_id', detail: 'Step-scoped events need stepId.'};
      }
    }
    if (rawStepId !== undefined && rawStepId !== null && (typeof rawStepId !== 'string' || rawStepId.length > 200)) {
      return {ok: false, reason: 'invalid_event', detail: 'stepId must be a string.'};
    }
    let rawStatus = raw.status;
    if (rawStatus !== undefined && rawStatus !== null) {
      if (typeof rawStatus !== 'string' || rawStatus.length > 40) {
        return {ok: false, reason: 'invalid_event', detail: 'status must be a short string.'};
      }
    }
    let rawData = raw.data;
    if (rawData !== undefined && rawData !== null && !isPlainObject(rawData)) {
      return {ok: false, reason: 'invalid_event', detail: 'data must be an object.'};
    }
    if (rawData === null) rawData = {};
    let rawTarget = raw.target;
    if (rawTarget !== undefined && rawTarget !== null && !isPlainObject(rawTarget)) {
      return {ok: false, reason: 'invalid_event', detail: 'target must be an object.'};
    }
    const rawPath = rawTarget?.path ?? rawData?.path;
    if ((kind === 'file.read' || kind === 'file.write' || kind === 'file.diff') && (typeof rawPath !== 'string' || !rawPath.trim())) {
      return {ok: false, reason: 'invalid_event', detail: 'File events need a path.'};
    }
    const rawSummary = raw.summary;
    if (rawSummary !== undefined && rawSummary !== null && typeof rawSummary !== 'string') {
      return {ok: false, reason: 'invalid_event', detail: 'summary must be a string.'};
    }
    if (kind === 'step.started' && rawData?.kind !== undefined && rawData?.kind !== null && (typeof rawData.kind !== 'string' || !STEP_KIND_SET.has(rawData.kind))) {
      return {ok: false, reason: 'invalid_event', detail: 'Unknown step kind.'};
    }
    const declaredPrivacy = kind === 'run.started'
      ? (rawData?.privacy === 'code' ? 'code' : (rawData?.privacy === 'metadata' ? 'metadata' : (options.privacy === 'code' ? 'code' : 'metadata')))
      : (options.privacy === 'code' ? 'code' : 'metadata');
    const privacy = declaredPrivacy;
    const sensitive = redactor.isSensitivePath(rawPath) || rawData?.sensitive === true;
    const allowDiff = kind === 'file.diff' && privacy === 'code' && !sensitive;
    const {data} = sanitiseData(rawData ?? {}, {redactor, ctx, kind, sensitive, allowDiff, allowContent: privacy === 'code'});
    let eventTarget;
    if (rawTarget) {
      eventTarget = {};
      if (rawTarget.kind !== undefined && rawTarget.kind !== null) {
        if (typeof rawTarget.kind !== 'string') return {ok: false, reason: 'invalid_event', detail: 'target.kind must be a string.'};
        eventTarget.kind = redactor.cleanText(rawTarget.kind, ctx, {maxChars: 40, singleLine: true});
      }
      if (rawTarget.path !== undefined && rawTarget.path !== null) {
        if (typeof rawTarget.path !== 'string') return {ok: false, reason: 'invalid_event', detail: 'target.path must be a string.'};
        eventTarget.path = redactor.cleanPath(rawTarget.path, ctx);
      }
      if (rawTarget.range !== undefined && rawTarget.range !== null) {
        eventTarget.range = sanitiseValue(rawTarget.range, redactor, ctx, 1, new Set(), 'range');
      }
    }
    const event = {
      v: RUN_MODEL_VERSION,
      id: rawId.trim(),
      runId: rawRunId.trim(),
      seq: rawSeq,
      ts: typeof raw.ts === 'string' ? raw.ts : '',
      kind
    };
    if (typeof rawStepId === 'string' && rawStepId.trim()) event.stepId = rawStepId.trim();
    if (eventTarget && Object.keys(eventTarget).length) event.target = eventTarget;
    if (typeof rawStatus === 'string' && rawStatus.trim()) event.status = rawStatus.trim();
    event.actor = typeof raw.actor === 'string' ? redactor.cleanText(raw.actor, ctx, {maxChars: 120, singleLine: true}) : '';
    event.summary = typeof rawSummary === 'string' ? redactor.cleanText(rawSummary, ctx, {maxChars: MAX_SUMMARY_CHARS, singleLine: true}) : '';
    event.data = data;
    if (sensitive) event.sensitive = true;
    event.redacted = raw.redacted === true || ctx.redacted === true;
    if (raw.seq !== event.seq) return {ok: false, reason: 'invalid_event'};
    return {ok: true, event};
  } catch {
    return {ok: false, reason: 'invalid_event', detail: 'Event could not be read.'};
  }
}

function deepCopy(value) {
  if (value === undefined) return undefined;
  try {
    return JSON.parse(JSON.stringify(value));
  } catch {
    return null;
  }
}

function eventPath(event) {
  return event.target?.path || event.data?.path || '';
}

function asTitle(value, fallback) {
  const text = typeof value === 'string' ? value.trim() : '';
  return text ? truncateChars(text, 160) : fallback;
}

function cleanEvidence(step, entry) {
  if (!entry || typeof entry !== 'object') return;
  if (step.evidence.length >= 40) {
    step.evidence.shift();
    step.evidenceTruncated = true;
  }
  step.evidence.push(entry);
}

function applyEvidenceBudgets(steps) {
  for (const step of steps) {
    const trimmmed = fitEvidenceList(step.evidence || [], MAX_STEP_EVIDENCE_BYTES);
    step.evidence = trimmmed.entries;
    if (trimmmed.truncated) {
      step.evidenceTruncated = true;
      step.redacted = true;
    }
  }
  // Each step carries a JSON array, so reserve the two bytes for [] per step
  // before sharing the run-wide evidence budget across entries.
  let remaining = Math.max(0, MAX_RUN_EVIDENCE_BYTES - steps.length * 2);
  for (const step of steps) {
    const entries = Array.isArray(step.evidence) ? step.evidence : [];
    const entryBytes = Math.max(0, jsonBytes(entries) - 2);
    if (entryBytes <= remaining) {
      remaining -= entryBytes;
      continue;
    }
    if (entries.length) {
      const fitted = fitEvidenceList(entries, remaining + 2);
      step.evidence = fitted.entries;
      step.evidenceTruncated = true;
      step.redacted = true;
      const used = Math.max(0, jsonBytes(step.evidence) - 2);
      remaining = Math.max(0, remaining - used);
    } else {
      step.evidence = [];
    }
  }
}

function fitEvidenceList(entries, limit) {
  const copy = entries.map(entry => deepCopy(entry));
  let truncated = false;
  while (copy.length && jsonBytes(copy) > limit) {
    if (copy.length > 1) {
      copy.shift();
      truncated = true;
    } else {
      const fitted = fitPayloadToBytes(copy[0], limit);
      copy[0] = fitted;
      truncated = true;
      if (jsonBytes(copy) > limit) copy.length = 0;
      break;
    }
  }
  return {entries: copy, truncated};
}

function titleForStep(kind, id) {
  const labels = {
    plan: 'Plan', read: 'Read', write: 'Write', run: 'Run', test: 'Test',
    ask: 'Ask', approve: 'Approve', summarize: 'Summarize', finish: 'Finish', error: 'Error'
  };
  return `${labels[kind] || 'Step'} ${id}`;
}

function projectEvents(events, modelRun) {
  const run = {
    id: modelRun?.id || '',
    workflow: modelRun?.workflow || '',
    title: modelRun?.title || '',
    goal: modelRun?.goal || '',
    startedAt: modelRun?.startedAt || '',
    endedAt: modelRun?.endedAt || '',
    status: modelRun?.status || 'running',
    actor: modelRun?.actor || '',
    model: modelRun?.model || '',
    privacy: modelRun?.privacy === 'code' ? 'code' : 'metadata',
    message: modelRun?.message || '',
    lastGoodStep: modelRun?.lastGoodStep || ''
  };
  let plan = [];
  let currentTouchedPath = '';
  let currentTouchedAction = '';
  const stepMap = new Map();
  const stepOrder = [];
  const files = new Map();
  const fileOrder = [];
  const edges = [];
  const testResults = [];
  const commandResults = [];
  const summaryOverrides = {};
  let lastError = '';
  let terminalSeq = null;

  function ensureFile(path, event) {
    if (!path) return null;
    if (!files.has(path)) {
      files.set(path, {
        path,
        actions: [],
        reads: 0,
        writes: 0,
        added: 0,
        removed: 0,
        bytes: null,
        lines: null,
        language: '',
        sensitive: false,
        revision: '',
        lastSeq: event.seq,
        tests: {count: 0, passed: 0, failed: 0, skipped: 0, status: ''}
      });
      fileOrder.push(path);
    }
    return files.get(path);
  }

  function ensureStep(id, event) {
    if (!stepMap.has(id)) {
      const step = {
        id,
        runId: event.runId,
        seq: 0,
        kind: '',
        status: 'active',
        title: '',
        summary: '',
        target: null,
        startedAt: '',
        endedAt: '',
        evidence: [],
        evidenceTruncated: false,
        touches: [],
        command: null,
        test: null,
        approval: null,
        error: '',
        message: '',
        redacted: false,
        _firstSeq: event.seq
      };
      stepMap.set(id, step);
      stepOrder.push({id, firstSeq: event.seq});
    }
    const step = stepMap.get(id);
    step._firstSeq = Math.min(step._firstSeq, event.seq);
    if (event.redacted) step.redacted = true;
    return step;
  }

  function addTouch(step, touch) {
    if (step.touches.length >= 30) {
      step.touches.shift();
      step.redacted = true;
    }
    step.touches.push(touch);
  }

  function upsertCommand(entry) {
    const existing = commandResults.find(item => item.stepId === entry.stepId);
    if (existing) Object.assign(existing, entry);
    else commandResults.push(entry);
  }

  function addSummaryOverride(fields) {
    if (!fields || typeof fields !== 'object') return;
    if (typeof fields.currentFile === 'string') summaryOverrides.currentFile = fields.currentFile;
    if (typeof fields.currentAction === 'string') summaryOverrides.currentAction = fields.currentAction;
    if (Array.isArray(fields.filesRead)) summaryOverrides.filesRead = fields.filesRead.filter(item => typeof item === 'string');
    if (Array.isArray(fields.filesWritten)) summaryOverrides.filesWritten = fields.filesWritten.filter(item => typeof item === 'string');
    if (Array.isArray(fields.commands)) summaryOverrides.commands = fields.commands;
    if (Array.isArray(fields.tests)) summaryOverrides.tests = fields.tests;
    for (const key of ['added', 'removed']) {
      const value = toNonNegativeInt(fields[key]);
      if (value !== null) summaryOverrides[key] = value;
    }
    if (typeof fields.risk === 'string') summaryOverrides.risk = fields.risk;
    if (typeof fields.openRisk === 'string') summaryOverrides.risk = fields.openRisk;
    if (typeof fields.blocker === 'string') summaryOverrides.blocker = fields.blocker;
    if (typeof fields.openBlocker === 'string') summaryOverrides.blocker = fields.openBlocker;
    if (typeof fields.nextHumanAction === 'string') summaryOverrides.nextHumanAction = fields.nextHumanAction;
    if (typeof fields.nextAction === 'string') summaryOverrides.nextHumanAction = fields.nextAction;
  }

  for (const event of events) {
    const kind = event.kind;
    const data = event.data || {};
    if (kind === 'run.started') {
      if (!run.title) run.title = asTitle(data.title ?? event.summary, '');
      if (!run.goal) run.goal = typeof data.goal === 'string' ? data.goal : '';
      if (!run.workflow) run.workflow = typeof data.workflow === 'string' ? data.workflow : '';
      if (!run.actor) run.actor = typeof data.actor === 'string' ? data.actor : (event.actor || '');
      if (!run.model) run.model = typeof data.model === 'string' ? data.model : '';
      if (data.privacy === 'code' || data.privacy === 'metadata') run.privacy = data.privacy;
      if (!run.startedAt) run.startedAt = event.ts || '';
      continue;
    }
    if (kind === 'plan.updated') {
      const list = Array.isArray(data.steps) ? data.steps : [];
      const next = [];
      for (const item of list.slice(0, MAX_STEPS)) {
        if (typeof item === 'string' && item.trim()) next.push(truncateChars(item.trim(), 160));
        else if (item && typeof item === 'object' && typeof item.title === 'string' && item.title.trim()) {
          next.push(truncateChars(item.title.trim(), 160));
        }
      }
      plan = next;
      continue;
    }
    if (kind === 'run.finished' || kind === 'run.failed' || kind === 'run.cancelled') {
      if (terminalSeq === null) terminalSeq = event.seq;
      const requested = typeof data.status === 'string' ? data.status : '';
      if (kind === 'run.failed') {
        run.status = 'failed';
        run.message = typeof data.message === 'string' && data.message.trim()
          ? data.message.trim()
          : (typeof event.summary === 'string' ? event.summary : '');
        const good = data.lastGoodStep;
        if (typeof good === 'string' && good.trim()) run.lastGoodStep = good.trim();
        else if (good && typeof good === 'object') {
          const label = typeof good.id === 'string' ? good.id : (typeof good.title === 'string' ? good.title : '');
          if (label.trim()) run.lastGoodStep = label.trim();
        }
      } else if (kind === 'run.cancelled') {
        run.status = 'cancelled';
        if (typeof data.reason === 'string' && data.reason.trim()) run.message = data.reason.trim();
      } else {
        if (['done', 'failed', 'cancelled'].includes(requested)) run.status = requested;
        else run.status = 'done';
      }
      run.endedAt = event.ts || run.endedAt;
      continue;
    }
    if (kind === 'step.started') {
      const id = event.stepId;
      const step = ensureStep(id, event);
      const requestedKind = typeof data.kind === 'string' && STEP_KIND_SET.has(data.kind) ? data.kind : '';
      if (requestedKind) step.kind = requestedKind;
      else if (!step.kind) step.kind = 'plan';
      const requestedStatus = typeof event.status === 'string' && STEP_STATUS_SET.has(event.status) ? event.status : '';
      step.status = requestedStatus || (step.status === 'pending' ? 'active' : step.status || 'active');
      const target = data.target && typeof data.target === 'object' ? data.target : event.target;
      if (target) step.target = deepCopy(target);
      step.title = asTitle(data.title, step.title || asTitle(event.summary, titleForStep(step.kind, id)));
      if (typeof event.summary === 'string' && event.summary) step.summary = event.summary;
      if (event.ts && !step.startedAt) step.startedAt = event.ts;
      continue;
    }
    if (kind === 'step.finished') {
      const id = event.stepId;
      const step = ensureStep(id, event);
      if (!step.kind) step.kind = 'plan';
      const requestedStatus = typeof data.status === 'string' && STEP_STATUS_SET.has(data.status)
        ? data.status
        : (typeof event.status === 'string' && STEP_STATUS_SET.has(event.status) ? event.status : 'done');
      step.status = requestedStatus === 'active' || requestedStatus === 'pending' ? 'done' : requestedStatus;
      if (typeof data.summary === 'string' && data.summary) step.summary = data.summary;
      if (typeof event.summary === 'string' && event.summary) step.summary = event.summary;
      if (event.ts) step.endedAt = event.ts;
      if (data.evidence !== undefined && data.evidence !== null && !(typeof data.evidence === 'string' && !data.evidence.trim())) {
        cleanEvidence(step, {kind: 'step.finished', value: data.evidence, seq: event.seq});
      }
      continue;
    }
    if (kind === 'file.read' || kind === 'file.write') {
      const id = event.stepId;
      const step = ensureStep(id, event);
      const path = eventPath(event);
      const sensitive = data.sensitive === true || event.sensitive === true || createDefaultRedactor.isSensitivePath(path);
      currentTouchedPath = path;
      currentTouchedAction = kind === 'file.read' ? 'read' : (typeof data.action === 'string' && FILE_ACTION_SET.has(data.action) ? data.action : 'write');
      if (kind === 'file.read') {
        if (!step.kind) step.kind = 'read';
        const file = ensureFile(path, event);
        if (file) {
          file.reads += 1;
          if (!file.actions.includes('read')) file.actions.push('read');
          file.sensitive = file.sensitive || sensitive;
          file.lastSeq = Math.max(file.lastSeq, event.seq);
          if (data.bytes !== undefined) file.bytes = toNonNegativeInt(data.bytes);
          if (data.lines !== undefined) file.lines = toNonNegativeInt(data.lines);
          if (typeof data.language === 'string' && data.language) file.language = data.language.slice(0, 40);
          if (typeof data.revision === 'string' && data.revision) file.revision = data.revision.slice(0, 120);
        }
        edges.push({stepId: id, path, action: 'read', seq: event.seq});
        addTouch(step, {
          path,
          action: 'read',
          bytes: toNonNegativeInt(data.bytes),
          lines: toNonNegativeInt(data.lines),
          language: typeof data.language === 'string' ? data.language.slice(0, 40) : '',
          sensitive,
          revision: typeof data.revision === 'string' ? data.revision.slice(0, 120) : '',
          seq: event.seq
        });
        if (!step.target) step.target = {kind: 'file', path};
        if (!step.title) step.title = asTitle(event.summary, `Read ${path}`);
      } else {
        if (!step.kind) step.kind = 'write';
        const action = typeof data.action === 'string' && FILE_ACTION_SET.has(data.action) ? data.action : 'write';
        const file = ensureFile(path, event);
        const added = toNonNegativeInt(data.added);
        const removed = toNonNegativeInt(data.removed);
        if (file) {
          file.writes += 1;
          if (!file.actions.includes(action)) file.actions.push(action);
          file.sensitive = file.sensitive || sensitive;
          file.lastSeq = Math.max(file.lastSeq, event.seq);
          if (added !== null) file.added += added;
          if (removed !== null) file.removed += removed;
          if (data.bytes !== undefined) file.bytes = toNonNegativeInt(data.bytes);
          if (data.lines !== undefined) file.lines = toNonNegativeInt(data.lines);
          if (typeof data.language === 'string' && data.language) file.language = data.language.slice(0, 40);
          if (typeof data.revision === 'string' && data.revision) file.revision = data.revision.slice(0, 120);
        }
        edges.push({stepId: id, path, action: 'write', seq: event.seq});
        addTouch(step, {
          path,
          action,
          added,
          removed,
          bytes: toNonNegativeInt(data.bytes),
          lines: toNonNegativeInt(data.lines),
          language: typeof data.language === 'string' ? data.language.slice(0, 40) : '',
          sensitive,
          revision: typeof data.revision === 'string' ? data.revision.slice(0, 120) : '',
          seq: event.seq
        });
        if (!step.target) step.target = {kind: 'file', path};
        if (!step.title) step.title = asTitle(event.summary, `Write ${path}`);
      }
      continue;
    }
    if (kind === 'file.diff') {
      const id = event.stepId;
      const step = ensureStep(id, event);
      if (!step.kind) step.kind = 'write';
      const path = eventPath(event);
      if (!step.target) step.target = {kind: 'file', path};
      const sensitive = data.sensitive === true || event.sensitive === true || createDefaultRedactor.isSensitivePath(path);
      const diff = typeof data.diff === 'string' ? data.diff : (typeof data.text === 'string' ? data.text : '');
      if (diff && diff !== '[redacted diff]' && run.privacy === 'code' && !sensitive) {
        cleanEvidence(step, {kind: 'file.diff', path, diff, seq: event.seq});
      } else {
        cleanEvidence(step, {kind: 'file.diff', path, redacted: true, seq: event.seq});
      }
      continue;
    }
    if (kind === 'command.started') {
      const id = event.stepId;
      const step = ensureStep(id, event);
      if (!step.kind) step.kind = 'run';
      const command = typeof data.command === 'string' ? data.command : (event.summary || '');
      const cwd = typeof data.cwd === 'string' ? data.cwd : '';
      step.command = {...(step.command || {}), command, cwd, seq: step.command?.seq || event.seq};
      if (!step.title) step.title = asTitle(event.summary, command || `Run ${id}`);
      if (!step.target && command) step.target = {kind: 'command', path: ''};
      upsertCommand({stepId: id, command, exitCode: null, durationMs: null, seq: step.command.seq});
      continue;
    }
    if (kind === 'command.finished') {
      const id = event.stepId;
      const step = ensureStep(id, event);
      if (!step.kind) step.kind = 'run';
      const command = typeof data.command === 'string' ? data.command : (step.command?.command || event.summary || '');
      const exitCode = toInt(data.exitCode ?? data.exit_code ?? data.code);
      const durationMs = toFiniteNumber(data.durationMs ?? data.duration);
      step.command = {...(step.command || {}), command, exitCode, durationMs, seq: step.command?.seq || event.seq};
      if (!step.title) step.title = asTitle(event.summary, command || `Run ${id}`);
      if (exitCode !== null && exitCode !== 0) step.status = 'failed';
      cleanEvidence(step, {kind: 'command.finished', command, exitCode, durationMs, seq: event.seq});
      upsertCommand({stepId: id, command, exitCode, durationMs, seq: step.command.seq});
      continue;
    }
    if (kind === 'test.started') {
      const id = event.stepId;
      const step = ensureStep(id, event);
      if (!step.kind) step.kind = 'test';
      const suite = typeof data.suite === 'string' ? data.suite : (event.summary || '');
      const count = toNonNegativeInt(data.count ?? data.total);
      step.test = {...(step.test || {}), suite, count, seq: step.test?.seq || event.seq};
      if (!step.title) step.title = asTitle(event.summary, suite || `Test ${id}`);
      if (!step.target && event.target) step.target = deepCopy(event.target);
      continue;
    }
    if (kind === 'test.finished') {
      const id = event.stepId;
      const step = ensureStep(id, event);
      if (!step.kind) step.kind = 'test';
      const suite = typeof data.suite === 'string' ? data.suite : (step.test?.suite || '');
      const passed = toNonNegativeInt(data.passed) ?? 0;
      const failed = toNonNegativeInt(data.failed) ?? 0;
      const skipped = toNonNegativeInt(data.skipped) ?? 0;
      const durationMs = toFiniteNumber(data.durationMs ?? data.duration);
      const targetPath = event.target?.path || (typeof data.path === 'string' ? data.path : '');
      const status = failed > 0 || (passed === 0 && skipped === 0) ? 'fail' : 'pass';
      step.test = {...(step.test || {}), suite, passed, failed, skipped, durationMs, path: targetPath, status, seq: event.seq};
      if (status === 'fail') step.status = 'failed';
      else if (step.status !== 'failed') step.status = 'done';
      if (!step.title) step.title = asTitle(event.summary, suite || `Test ${id}`);
      if (!step.target && event.target) step.target = deepCopy(event.target);
      if (!step.target && targetPath) step.target = {kind: 'test', path: targetPath};
      cleanEvidence(step, {kind: 'test.finished', suite, passed, failed, skipped, durationMs, seq: event.seq});
      testResults.push({stepId: id, suite, path: targetPath, passed, failed, skipped, durationMs, status, seq: event.seq});
      if (targetPath) {
        const file = ensureFile(targetPath, event);
        if (file) {
          file.tests.count += passed + failed + skipped;
          file.tests.passed += passed;
          file.tests.failed += failed;
          file.tests.skipped += skipped;
          file.tests.status = status;
          file.sensitive = file.sensitive || createDefaultRedactor.isSensitivePath(targetPath) || event.sensitive === true || data.sensitive === true;
          file.lastSeq = Math.max(file.lastSeq, event.seq);
        }
      }
      continue;
    }
    if (kind === 'message.delta') {
      const id = event.stepId;
      const step = ensureStep(id, event);
      if (!step.kind) step.kind = 'summarize';
      const delta = typeof data.text === 'string' ? data.text : (typeof data.delta === 'string' ? data.delta : '');
      if (delta) {
        const next = step.message + delta;
        if (next.length > 4096) {
          step.message = truncateChars(next, 4096);
          step.redacted = true;
        } else step.message = next;
      }
      if (step.status === 'pending') step.status = 'active';
      continue;
    }
    if (kind === 'approval.requested') {
      const id = event.stepId;
      const step = ensureStep(id, event);
      if (!step.kind) step.kind = 'ask';
      const question = typeof data.question === 'string' ? data.question : (event.summary || '');
      const options = Array.isArray(data.options)
        ? data.options.slice(0, 20).map(item => typeof item === 'string' ? item : String(item?.label ?? item?.title ?? '')).filter(Boolean)
        : [];
      step.approval = {question, options, choice: step.approval?.choice || '', seq: event.seq};
      step.status = 'waiting';
      if (!step.title) step.title = asTitle(event.summary, question || `Question ${id}`);
      continue;
    }
    if (kind === 'approval.resolved') {
      const id = event.stepId;
      const step = ensureStep(id, event);
      if (!step.kind) step.kind = 'approve';
      const choice = typeof data.choice === 'string' ? data.choice : (event.summary || '');
      step.approval = {question: step.approval?.question || '', options: step.approval?.options || [], choice, seq: event.seq};
      step.status = 'done';
      if (event.ts) step.endedAt = event.ts;
      cleanEvidence(step, {kind: 'approval.resolved', choice, seq: event.seq});
      continue;
    }
    if (kind === 'summary.updated') {
      const id = event.stepId;
      const step = ensureStep(id, event);
      if (!step.kind) step.kind = 'summarize';
      addSummaryOverride(data);
      continue;
    }
    if (kind === 'error') {
      const id = event.stepId;
      const step = ensureStep(id, event);
      if (!step.kind) step.kind = 'error';
      const message = typeof data.message === 'string' ? data.message : (event.summary || 'Error');
      step.error = message;
      if (!step.title) step.title = asTitle(event.summary, `Error ${id}`);
      lastError = message;
      cleanEvidence(step, {kind: 'error', message, seq: event.seq});
      continue;
    }
  }

  // Steps are ordered by the first event that mentions them. The add order is
  // already sorted by seq, so the insertion order is deterministic.
  const orderedSteps = stepOrder.map(entry => stepMap.get(entry.id));
  orderedSteps.forEach((step, index) => {
    step.seq = index + 1;
    if (!step.kind) step.kind = 'plan';
    if (!step.title) step.title = asTitle(step.summary, titleForStep(step.kind, step.id));
    if (!step.target) step.target = null;
    delete step._firstSeq;
  });

  if (run.status === 'failed' && !run.lastGoodStep) {
    const good = orderedSteps.filter(step => step.status === 'done');
    if (good.length) run.lastGoodStep = good[good.length - 1].id;
  }

  const totalSteps = orderedSteps.length;
  const retainedSteps = totalSteps > MAX_STEPS ? orderedSteps.slice(totalSteps - MAX_STEPS) : orderedSteps;
  const collapsedSteps = Math.max(0, totalSteps - retainedSteps.length);
  applyEvidenceBudgets(retainedSteps);

  const allFiles = fileOrder.map(path => files.get(path));
  const fileMap = {
    files: allFiles.map(file => ({
      ...file,
      actions: [...file.actions],
      tests: {...file.tests}
    })),
    edges: edges.map(edge => ({...edge})),
    tests: testResults.map(test => ({...test}))
  };

  const currentFile = currentTouchedPath;
  const currentAction = currentTouchedAction;
  const filesRead = allFiles.filter(file => file.reads > 0 || file.actions.includes('read')).map(file => file.path);
  const filesWritten = allFiles.filter(file => file.writes > 0).map(file => file.path);
  const computedAdded = allFiles.reduce((sum, file) => sum + (Number.isFinite(file.added) ? file.added : 0), 0);
  const computedRemoved = allFiles.reduce((sum, file) => sum + (Number.isFinite(file.removed) ? file.removed : 0), 0);
  const commands = commandResults.map(item => ({...item}));
  const tests = testResults.map(item => ({...item}));

  const summary = {
    currentFile: typeof summaryOverrides.currentFile === 'string' ? summaryOverrides.currentFile : currentFile,
    currentAction: typeof summaryOverrides.currentAction === 'string' ? summaryOverrides.currentAction : currentAction,
    filesRead: Array.isArray(summaryOverrides.filesRead) ? [...summaryOverrides.filesRead] : filesRead,
    filesWritten: Array.isArray(summaryOverrides.filesWritten) ? [...summaryOverrides.filesWritten] : filesWritten,
    added: Number.isFinite(summaryOverrides.added) ? summaryOverrides.added : computedAdded,
    removed: Number.isFinite(summaryOverrides.removed) ? summaryOverrides.removed : computedRemoved,
    commands: Array.isArray(summaryOverrides.commands) ? summaryOverrides.commands.map(item => deepCopy(item)) : commands,
    tests: Array.isArray(summaryOverrides.tests) ? summaryOverrides.tests.map(item => deepCopy(item)) : tests,
    risk: typeof summaryOverrides.risk === 'string' ? summaryOverrides.risk : '',
    blocker: typeof summaryOverrides.blocker === 'string' ? summaryOverrides.blocker : (lastError || (run.status === 'failed' ? run.message : '')),
    nextHumanAction: typeof summaryOverrides.nextHumanAction === 'string' ? summaryOverrides.nextHumanAction : ''
  };

  let current = null;
  const terminal = ['done', 'failed', 'cancelled'].includes(run.status);
  if (terminal) {
    if (run.status === 'failed') {
      const failed = orderedSteps.filter(step => step.status === 'failed');
      current = failed.length ? failed[failed.length - 1] : (orderedSteps[orderedSteps.length - 1] || null);
    } else {
      // A finished run can close without a step.finished for every step (the
      // compact v1 example stream does). The Now card should show the last
      // work item, not an earlier step that never received its close event.
      current = orderedSteps[orderedSteps.length - 1] || null;
    }
  } else {
    const active = orderedSteps.filter(step => step.status === 'active');
    if (active.length) current = active[active.length - 1];
    else {
      const waiting = orderedSteps.filter(step => step.status === 'waiting');
      if (waiting.length) current = waiting[waiting.length - 1];
      else {
        const settled = orderedSteps.filter(step => step.status !== 'pending');
        current = settled.length ? settled[settled.length - 1] : (orderedSteps[orderedSteps.length - 1] || null);
      }
    }
  }

  return {
    run,
    plan,
    steps: retainedSteps,
    totalSteps,
    collapsedSteps,
    current,
    fileMap,
    summary,
    terminalSeq
  };
}

const createDefaultRedactor = createRedactor();

function gapsFrom(events, collapsedEvents) {
  if (!events.length) return [];
  const sorted = events.slice().sort((a, b) => a.seq - b.seq || a.id.localeCompare(b.id));
  const gaps = [];
  let expected = collapsedEvents > 0 ? sorted[0].seq : 1;
  for (const event of sorted) {
    if (event.seq > expected) {
      gaps.push({afterSeq: expected - 1, beforeSeq: event.seq, missing: event.seq - expected});
    }
    if (event.seq >= expected) expected = event.seq + 1;
  }
  return gaps;
}

export function createRunModel(options = {}) {
  const redactor = createRedactor(options);
  const fixedRunId = typeof options.runId === 'string' && options.runId.trim() ? options.runId.trim() : '';
  const initialPrivacy = options.privacy === 'code' ? 'code' : 'metadata';
  const initialDeclaredPrivacy = initialPrivacy === 'code' ? 'code' : '';
  let runId = fixedRunId;
  let rawEvents = [];
  let seenIds = new Set();
  let seenSeqs = new Map();
  let collapsedEvents = 0;
  let runsSeen = 0;
  let runMeta = null;
  let declaredPrivacy = initialDeclaredPrivacy;
  // A file.diff can arrive before the run.started event that declares code
  // privacy. Keep its code-privacy form hidden until the run declares privacy;
  // the visible event stays redacted and the hidden form is never exposed.
  const pendingDiffs = new Map();
  let projection = projectEvents([], null);

  function resetForRun(nextRunId) {
    runId = nextRunId;
    rawEvents = [];
    seenIds = new Set();
    seenSeqs = new Map();
    collapsedEvents = 0;
    runMeta = null;
    declaredPrivacy = initialDeclaredPrivacy;
    pendingDiffs.clear();
    projection = projectEvents([], null);
    runsSeen += 1;
  }

  function prunePending() {
    if (!pendingDiffs.size) return;
    const live = new Set(rawEvents.map(item => item.id));
    for (const id of [...pendingDiffs.keys()]) {
      if (!live.has(id)) pendingDiffs.delete(id);
    }
  }

  function redactStoredDiffs() {
    for (const item of rawEvents) {
      if (item.kind !== 'file.diff') continue;
      if (redactContentKeys(item.data || {}, '[redacted diff]')) item.redacted = true;
    }
  }

  function rebuild(runIdForProjection) {
    const sorted = rawEvents.slice().sort((a, b) => a.seq - b.seq || a.id.localeCompare(b.id));
    const projected = projectEvents(sorted, runMeta ? {...runMeta, id: runIdForProjection || runMeta.id} : {id: runIdForProjection, privacy: initialPrivacy});
    runMeta = projected.run;
    projection = projected;
    return projected;
  }

  function apply(raw) {
    let startedNewRun = false;
    let validated;
    let validationPrivacy = initialPrivacy;
    const rawRunId = isPlainObject(raw) && typeof raw.runId === 'string' ? raw.runId.trim() : '';
    const sameRun = !!rawRunId && rawRunId === runId;
    try {
      // Privacy from a completed run must not carry over to a new run's first
      // event before that run has declared its own privacy.
      if (sameRun) {
        if (declaredPrivacy === 'code') validationPrivacy = 'code';
        else if (declaredPrivacy === 'metadata') validationPrivacy = 'metadata';
      }
      validated = validateEvent(raw, {redactor, privacy: validationPrivacy});
    } catch {
      return {accepted: false, reason: 'invalid_event'};
    }
    if (!validated.ok) return {accepted: false, reason: validated.reason || 'invalid_event', detail: validated.detail};
    const event = validated.event;

    if (!runId) resetForRun(event.runId);
    else if (event.runId !== runId) {
      if (fixedRunId) return {accepted: false, reason: 'run_mismatch'};
      if (runMeta && ['done', 'failed', 'cancelled'].includes(runMeta.status)) {
        resetForRun(event.runId);
        startedNewRun = true;
      } else {
        return {accepted: false, reason: 'run_mismatch'};
      }
    }

    if (seenIds.has(event.id)) return {accepted: false, reason: 'duplicate', duplicate: true, id: event.id, seq: event.seq};
    if (seenSeqs.has(event.seq)) {
      const previous = seenSeqs.get(event.seq);
      if (previous === event.id) return {accepted: false, reason: 'duplicate', duplicate: true, id: event.id, seq: event.seq};
      return {accepted: false, reason: 'duplicate', duplicate: true, detail: 'Duplicate seq.', id: event.id, seq: event.seq};
    }
    if (projection.terminalSeq !== null && event.seq > projection.terminalSeq) {
      return {accepted: false, reason: 'after_finish', id: event.id, seq: event.seq};
    }

    seenIds.add(event.id);
    seenSeqs.set(event.seq, event.id);
    rawEvents.push(event);
    rawEvents.sort((a, b) => a.seq - b.seq || a.id.localeCompare(b.id));

    if (event.kind === 'file.diff' && validationPrivacy !== 'code' && declaredPrivacy !== 'metadata') {
      const hidden = validateEvent(raw, {redactor, privacy: 'code'});
      if (hidden.ok && hidden.event.kind === 'file.diff') pendingDiffs.set(event.id, hidden.event);
    }
    if (event.kind === 'run.started') {
      const rawDeclared = event.data?.privacy;
      declaredPrivacy = rawDeclared === 'code'
        ? 'code'
        : (rawDeclared === 'metadata' ? 'metadata' : (initialPrivacy === 'code' ? 'code' : 'metadata'));
      if (declaredPrivacy === 'code') {
        for (let index = 0; index < rawEvents.length; index++) {
          const hidden = pendingDiffs.get(rawEvents[index].id);
          if (hidden) rawEvents[index] = hidden;
        }
        pendingDiffs.clear();
      } else {
        pendingDiffs.clear();
        redactStoredDiffs();
      }
    }

    const newlyTerminal = TERMINAL_KINDS.has(event.kind) ? event.seq : null;
    if (newlyTerminal !== null && (projection.terminalSeq === null || newlyTerminal < projection.terminalSeq)) {
      // Events above a terminal seq that arrived earlier are dropped. They
      // happened after the run closed, so they never belong to the projection.
      rawEvents = rawEvents.filter(item => item.seq <= newlyTerminal);
    }
    while (rawEvents.length > MAX_EVENTS) {
      const dropped = rawEvents.shift();
      seenIds.delete(dropped.id);
      seenSeqs.delete(dropped.seq);
      pendingDiffs.delete(dropped.id);
      collapsedEvents += 1;
    }
    prunePending();
    rebuild(runId);
    // If a terminal event arrived out of order below an already accepted
    // event, remove the events above it from the retained window.
    if (projection.terminalSeq !== null && rawEvents.some(item => item.seq > projection.terminalSeq)) {
      rawEvents = rawEvents.filter(item => item.seq <= projection.terminalSeq);
      prunePending();
    }
    // Keep the seen maps aligned with the retained window so a replay of a
    // dropped id is not mistaken for a new event in this run.
    if (rawEvents.length !== seenIds.size) {
      seenIds = new Set(rawEvents.map(item => item.id));
      seenSeqs = new Map(rawEvents.map(item => [item.seq, item.id]));
    }
    return {accepted: true, id: event.id, seq: event.seq, ...(startedNewRun ? {newRun: true} : {})};
  }

  function applyAll(events) {
    if (!Array.isArray(events)) return [];
    const results = [];
    for (let index = 0; index < events.length; index++) {
      results.push({index, ...apply(events[index])});
    }
    return results;
  }

  function reset() {
    runId = fixedRunId;
    rawEvents = [];
    seenIds = new Set();
    seenSeqs = new Map();
    collapsedEvents = 0;
    runsSeen = 0;
    runMeta = null;
    declaredPrivacy = initialDeclaredPrivacy;
    pendingDiffs.clear();
    projection = projectEvents([], null);
  }

  return {
    apply,
    applyAll,
    reset,
    run() {
      return rawEvents.length && projection.run && runId ? deepCopy(projection.run) : null;
    },
    events() {
      return deepCopy(rawEvents);
    },
    plan() {
      return deepCopy(projection.plan);
    },
    steps() {
      return deepCopy(projection.steps);
    },
    currentStep() {
      return projection.current ? deepCopy(projection.current) : null;
    },
    fileMap() {
      return deepCopy(projection.fileMap);
    },
    summary() {
      return deepCopy(projection.summary);
    },
    gaps() {
      return deepCopy(gapsFrom(rawEvents, collapsedEvents));
    },
    collapsed() {
      return {events: collapsedEvents, steps: projection.collapsedSteps};
    },
    counts() {
      return {
        events: rawEvents.length,
        steps: projection.steps.length,
        totalSteps: projection.totalSteps,
        collapsedEvents,
        collapsedSteps: projection.collapsedSteps,
        runsSeen
      };
    },
    snapshot() {
      return {
        run: this.run(),
        plan: this.plan(),
        steps: this.steps(),
        currentStep: this.currentStep(),
        fileMap: this.fileMap(),
        summary: this.summary(),
        gaps: this.gaps(),
        collapsed: this.collapsed(),
        events: this.events()
      };
    }
  };
}

export function reduceRunEvents(events, options = {}) {
  const model = createRunModel(options);
  model.applyAll(events || []);
  return model.snapshot();
}
