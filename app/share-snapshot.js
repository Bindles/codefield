// Read-only snapshot links for the Playground.
//
// A snapshot holds one language, one piece of source and, when a trace was on
// screen, the step the learner was looking at. The payload goes in the URL
// hash, so it never reaches a server. It is compressed with deflate-raw when
// the browser has CompressionStream and falls back to plain base64url.
//
// The payload is data, never markup. The viewer writes every value with
// textContent.

export const SNAPSHOT_VERSION = 1;
export const MAX_PAYLOAD_CHARS = 32 * 1024;
export const MAX_DECODED_BYTES = 256 * 1024;
const LANGUAGE = /^[a-z+#]{1,24}$/;

function bytesToBase64Url(bytes) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

function base64UrlToBytes(text) {
  if (!/^[A-Za-z0-9_-]+$/.test(text)) throw new Error('bad base64');
  const padded = text.replaceAll('-', '+').replaceAll('_', '/') + '==='.slice((text.length + 3) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, letter => letter.charCodeAt(0));
}

async function deflate(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function inflate(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  const reader = stream.getReader();
  const chunks = [];
  let total = 0;
  for (;;) {
    const {value, done} = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_DECODED_BYTES) {
      await reader.cancel().catch(() => {});
      throw new Error('This snapshot expands past the size limit.');
    }
    chunks.push(value);
  }
  const output = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { output.set(chunk, offset); offset += chunk.byteLength; }
  return output;
}

/** Check and normalise one snapshot. Throws a message a learner can read. */
export function cleanSnapshot(value) {
  const source = value && typeof value === 'object' ? value : {};
  if (source.v !== SNAPSHOT_VERSION) throw new Error('This snapshot link uses a version this page does not know.');
  const language = String(source.language ?? '');
  if (!LANGUAGE.test(language)) throw new Error('This snapshot does not name a language.');
  if (typeof source.code !== 'string') throw new Error('This snapshot has no code.');
  if (source.code.length > MAX_PAYLOAD_CHARS) throw new Error('This snapshot is too large to share as a link.');
  const rawStep = source.step;
  const step = rawStep && Number.isInteger(rawStep.index) && rawStep.index >= 0
    ? {
        index: rawStep.index,
        total: Number.isInteger(rawStep.total) && rawStep.total > 0 ? rawStep.total : null,
        line: Number.isInteger(rawStep.line) && rawStep.line > 0 ? rawStep.line : null
      }
    : null;
  return {
    v: SNAPSHOT_VERSION,
    language,
    code: source.code,
    step,
    at: typeof source.at === 'string' ? source.at.slice(0, 40) : ''
  };
}

/** Build the URL hash payload. `compress: false` is for tests and old clients. */
export async function encodeSnapshot(snapshot, {compress = true} = {}) {
  const clean = cleanSnapshot(snapshot);
  const bytes = new TextEncoder().encode(JSON.stringify(clean));
  let prefix = 'p';
  let packed = bytes;
  if (compress && typeof CompressionStream === 'function') {
    try {
      packed = await deflate(bytes);
      prefix = 'd';
    } catch {
      prefix = 'p';
      packed = bytes;
    }
  }
  const payload = prefix + bytesToBase64Url(packed);
  if (payload.length > MAX_PAYLOAD_CHARS) throw new Error('This snapshot is too large to share as a link.');
  return payload;
}

/** Read one payload from a hash or a bare string. */
export async function decodeSnapshot(payload) {
  const text = String(payload ?? '').replace(/^#/, '').trim();
  if (!text) throw new Error('This snapshot link is empty.');
  if (text.length > MAX_PAYLOAD_CHARS) throw new Error('This snapshot link is too large.');
  const prefix = text[0];
  const body = text.slice(1);
  if ((prefix !== 'd' && prefix !== 'p') || !body) throw new Error('This snapshot link is not valid.');
  let bytes;
  try {
    bytes = base64UrlToBytes(body);
  } catch {
    throw new Error('This snapshot link is not valid.');
  }
  if (prefix === 'd') {
    try {
      bytes = await inflate(bytes);
    } catch (error) {
      if (/size limit/i.test(error.message)) throw error;
      throw new Error('This snapshot link could not be opened.');
    }
  }
  let value;
  try {
    value = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw new Error('This snapshot link is not valid.');
  }
  return cleanSnapshot(value);
}

const ESCAPES = {'&': '&amp;', '"': '&quot;', '<': '&lt;', '>': '&gt;'};
const escapeAttribute = text => String(text).replace(/[&"<>]/g, letter => ESCAPES[letter]);

/** The same snapshot, in the compact read-only layout for an iframe. */
export function embedUrl(url) {
  const link = new URL(url);
  link.searchParams.set('embed', '1');
  return link.href;
}

/** The iframe HTML an author pastes into a page. */
export function embedSnippet(url, {title = 'Codefield snapshot', height = 420} = {}) {
  const tall = Math.min(1200, Math.max(240, Math.round(Number(height) || 420)));
  return '<iframe src="' + escapeAttribute(embedUrl(url)) + '" title="' + escapeAttribute(title)
    + '" width="100%" height="' + tall + '" loading="lazy" style="border:0;border-radius:12px;max-width:100%" referrerpolicy="no-referrer"></iframe>';
}

/** One label for the viewer. The id stays the source of truth. */
export const LANGUAGE_LABELS = {
  ruby: 'Ruby', javascript: 'JavaScript', rust: 'Rust', c: 'C', cpp: 'C++',
  python: 'Python', csharp: 'C#', java: 'Java', crystal: 'Crystal', go: 'Go', elixir: 'Elixir'
};
