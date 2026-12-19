// File-operation source for the AI work view (AW13).
//
// Turns a Files workspace read or write into metadata only: path, action,
// byte count, line count, language, sensitive flag and revision. File content
// never enters the payload. The source is off unless the experimental hook is
// explicitly enabled on globalThis.__codefieldAiWork.

const FILE_ACTIONS = new Set(['read', 'write', 'create', 'delete', 'rename']);

// Keep this check local so the file source does not pull the full run model
// into the Files workspace bundle. It matches the model's sensitive-path rules.
function isSensitivePath(rawPath) {
  const path = cleanPath(rawPath).toLowerCase();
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

function cleanText(value, max = 160) {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  if (text.length <= max) return text;
  return text.slice(0, Math.max(0, max - 1)).trimEnd() + '…';
}

function cleanPath(value) {
  return String(value ?? '')
    .trim()
    .replace(/\\/g, '/')
    .replace(/\/{2,}/g, '/')
    .slice(0, 240);
}

function byteLength(value) {
  const text = String(value ?? '');
  try {
    return new TextEncoder().encode(text).length;
  } catch {
    return text.length;
  }
}

function lineCount(value) {
  const text = String(value ?? '');
  if (!text) return 0;
  return text.split(/\r?\n/).length;
}

export function fileOperationPayload(operation = {}) {
  const source = operation && typeof operation === 'object' ? operation : {};
  const path = cleanPath(source.path);
  if (!path) return null;
  const action = FILE_ACTIONS.has(source.action) ? source.action : 'read';
  const code = typeof source.code === 'string' ? source.code : '';
  const bytes = typeof source.bytes === 'number' && Number.isFinite(source.bytes)
    ? Math.max(0, Math.trunc(source.bytes))
    : byteLength(code);
  const lines = typeof source.lines === 'number' && Number.isFinite(source.lines)
    ? Math.max(0, Math.trunc(source.lines))
    : lineCount(code);
  const language = cleanText(source.language, 40);
  const revision = cleanText(source.revision, 120);
  const sensitive = source.sensitive === true || isSensitivePath(path);
  return {path, action, bytes, lines, language, sensitive, revision};
}

export function isFileSourceEnabled() {
  return globalThis.__codefieldAiWork?.enabled === true;
}

export function emitFileOperation(operation) {
  if (!isFileSourceEnabled()) return null;
  const payload = fileOperationPayload(operation);
  if (!payload) return null;
  const hook = globalThis.__codefieldAiWork;
  if (!hook || typeof hook.emit !== 'function') return null;
  const kind = payload.action === 'read' ? 'file.read' : 'file.write';
  const event = {
    kind,
    target: {kind: 'file', path: payload.path},
    data: {...payload},
    ...payload
  };
  try {
    hook.emit(event);
  } catch {
    return null;
  }
  return event;
}
