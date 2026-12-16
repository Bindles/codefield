// Pure, linear editor painting. The editor owns the DOM; this module turns
// source, tokens and decoration ranges into one HTML string per line so the
// editor can patch only the lines that changed.

const FALLBACK_TOKEN = /([A-Za-z_$][\w$]*)|([+*/%=!<>|&^~?:-]+)|([(){}\[\],.;])/g;
const VALID_TYPE = /^[a-z-]+$/;
const CONSTANT_NAME = /^[A-Z][A-Z0-9_]*$/;
const UPPER_START = /^[A-Z]/;
const SPACE = /\s/;
const HTML_SPECIAL = /[&<>]/g;
const HTML_ESCAPE = { '&': '&amp;', '<': '&lt;', '>': '&gt;' };

const escapeHtml = text => text.replace(HTML_SPECIAL, char => HTML_ESCAPE[char]);

export function countLines(source) {
  let count = 1;
  for (let at = source.indexOf('\n'); at !== -1; at = source.indexOf('\n', at + 1)) count += 1;
  return count;
}

export function lineNumberAt(source, index) {
  let line = 1;
  const end = Math.min(source.length, Math.max(0, index));
  for (let at = source.indexOf('\n'); at !== -1 && at < end; at = source.indexOf('\n', at + 1)) line += 1;
  return line;
}

export function paintGutter(lineCount, hideEven = false) {
  let text = '';
  for (let line = 1; line <= lineCount; line += 1) {
    if (line > 1) text += '\n';
    if (!hideEven || line % 2 === 1) text += line;
  }
  return text;
}

function paintPlain(out, text) {
  let cursor = 0;
  let previous = '';
  FALLBACK_TOKEN.lastIndex = 0;
  for (const match of text.matchAll(FALLBACK_TOKEN)) {
    const index = match.index;
    if (index > cursor) {
      const gap = text.slice(cursor, index);
      out.push(escapeHtml(gap));
      const trimmed = gap.trimEnd();
      if (trimmed) previous = trimmed[trimmed.length - 1];
    }
    const part = match[0];
    const end = index + part.length;
    let next = end;
    while (next < text.length && SPACE.test(text[next])) next += 1;
    const after = text[next] || '';
    let kind = 'punctuation';
    if (match[1] !== undefined) {
      if (part.length > 1 && CONSTANT_NAME.test(part)) kind = 'constant';
      else if (previous === '.' && after === '(') kind = 'function';
      else if (previous === '.') kind = 'property';
      else if (after === '(') kind = 'function';
      else if (UPPER_START.test(part)) kind = 'type';
      else kind = 'identifier';
    } else if (match[2] !== undefined) {
      kind = 'operator';
    }
    out.push(`<span class="code-token-${kind}">${escapeHtml(part)}</span>`);
    previous = part[part.length - 1];
    cursor = end;
  }
  if (cursor < text.length) out.push(escapeHtml(text.slice(cursor)));
}

function paintSegment(out, text, type, decoration) {
  const safeType = type && VALID_TYPE.test(type) ? type : '';
  if (decoration) {
    const className = (safeType ? `code-token-${safeType} ` : '') + decoration;
    out.push(`<span class="${className}">${escapeHtml(text)}</span>`);
  } else if (safeType) {
    out.push(`<span class="code-token-${safeType}">${escapeHtml(text)}</span>`);
  } else if (!type) {
    paintPlain(out, text);
  } else {
    out.push(escapeHtml(text));
  }
}

function lineIndexAt(lineStarts, position) {
  let low = 0;
  let high = lineStarts.length - 1;
  while (low < high) {
    const middle = (low + high + 1) >> 1;
    if (lineStarts[middle] <= position) low = middle;
    else high = middle - 1;
  }
  return low;
}

export function paintEditorLines(source, tokens, decorations = []) {
  const lineTexts = source.split('\n');
  const lineStarts = new Array(lineTexts.length);
  let offset = 0;
  for (let line = 0; line < lineTexts.length; line += 1) {
    lineStarts[line] = offset;
    offset += lineTexts[line].length + 1;
  }
  const rangesByLine = lineTexts.map(() => []);
  const ranges = (Array.isArray(decorations) ? decorations : [])
    .filter(range => range && range.end > range.start && range.end > 0 && range.start < source.length)
    .sort((left, right) => left.start - right.start);
  for (const range of ranges) {
    let line = lineIndexAt(lineStarts, Math.max(0, range.start));
    while (line < lineTexts.length) {
      const lineStart = lineStarts[line];
      const lineEnd = lineStart + lineTexts[line].length;
      const start = Math.max(range.start, lineStart);
      const end = Math.min(range.end, lineEnd);
      if (end > start) rangesByLine[line].push({ start: start - lineStart, end: end - lineStart, className: range.className });
      if (range.end <= lineEnd + 1) break;
      line += 1;
    }
  }
  const segmentsByLine = lineTexts.map(() => []);
  let line = 0;
  let tokenOffset = 0;
  for (const token of tokens) {
    const text = token?.text;
    if (!text) continue;
    let cursor = 0;
    while (cursor < text.length) {
      const newline = text.indexOf('\n', cursor);
      const end = newline === -1 ? text.length : newline;
      if (end > cursor) segmentsByLine[line].push({ text: text.slice(cursor, end), type: token.type, start: tokenOffset + cursor });
      if (newline === -1) break;
      line += 1;
      cursor = newline + 1;
    }
    tokenOffset += text.length;
  }
  return lineTexts.map((text, index) => {
    const segments = segmentsByLine[index];
    if (!segments.length) return '';
    const localRanges = rangesByLine[index];
    const lineStart = lineStarts[index];
    const out = [];
    for (const segment of segments) {
      if (!localRanges.length) {
        paintSegment(out, segment.text, segment.type, null);
        continue;
      }
      const segmentStart = segment.start - lineStart;
      const segmentEnd = segmentStart + segment.text.length;
      let cursor = segmentStart;
      for (const range of localRanges) {
        if (range.end <= segmentStart) continue;
        if (range.start >= segmentEnd) break;
        const from = Math.max(segmentStart, range.start);
        const to = Math.min(segmentEnd, range.end);
        if (to <= from) continue;
        if (from > cursor) paintSegment(out, segment.text.slice(cursor - segmentStart, from - segmentStart), segment.type, null);
        paintSegment(out, segment.text.slice(from - segmentStart, to - segmentStart), segment.type, range.className);
        cursor = Math.max(cursor, to);
      }
      if (cursor < segmentEnd) paintSegment(out, segment.text.slice(cursor - segmentStart), segment.type, null);
    }
    return out.join('');
  });
}
