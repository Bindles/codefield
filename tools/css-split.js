// Split responsive media blocks out of the desktop route stylesheet.
//
// The desktop variant keeps every rule that can apply on a 1280-1599px wide
// desktop window. The browser loads the full stylesheet instead when the
// viewport is narrower, wider, portrait, coarse, hoverless, or forced-colors.
// Both files come from the same purged CSS, so the full file keeps the exact
// source cascade while the desktop file drops unused blocks. Reduced-motion
// rules stay in both sheets.

export const DESKTOP_MIN_WIDTH = 1280;
export const DESKTOP_MAX_WIDTH = 1499;
export const RESPONSIVE_QUERY = '(max-width:1279px), (min-width:1500px), (orientation:portrait), (pointer:coarse), (hover:none), (forced-colors:active)';

function splitTopLevel(text, delimiter) {
  const parts = [];
  let depth = 0;
  let quote = '';
  let start = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quote) {
      if (ch === '\\') i += 1;
      else if (ch === quote) quote = '';
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; continue; }
    if (ch === '(') depth += 1;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    else if (depth === 0 && text.startsWith(delimiter, i)) {
      parts.push(text.slice(start, i));
      i += delimiter.length - 1;
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  return parts;
}

function splitMediaAnd(text) {
  const parts = [];
  let depth = 0;
  let quote = '';
  let start = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quote) {
      if (ch === '\\') i += 1;
      else if (ch === quote) quote = '';
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; continue; }
    if (ch === '(') depth += 1;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    else if (depth === 0 && text.slice(i, i + 3).toLowerCase() === 'and' && !/[a-z0-9_-]/i.test(text[i - 1] || '') && !/[a-z0-9_-]/i.test(text[i + 3] || '')) {
      parts.push(text.slice(start, i));
      start = i + 3;
      i += 2;
    }
  }
  parts.push(text.slice(start));
  return parts;
}

function mediaFeature(part) {
  const match = part.match(/^\(([a-z-]+)\s*:\s*([^)]+)\)$/);
  if (!match) return null;
  return { name: match[1].trim(), value: match[2].trim().replace(/\s+/g, ' ') };
}

function pxValue(raw) {
  const match = raw.match(/^(-?[0-9]*\.?[0-9]+)(px|em|rem)?$/);
  if (!match) return null;
  const value = Number(match[1]);
  if (!Number.isFinite(value)) return null;
  const unit = match[2] || 'px';
  return unit === 'px' ? value : value * 16;
}

function queryCanMatchDesktop(query) {
  const text = query.trim().toLowerCase();
  if (!text) return true;
  // Negated and range-syntax queries stay in the desktop sheet; keeping a
  // rule is always safe.
  if (/^not\b/.test(text) || text.includes('<') || text.includes('>')) return true;
  const parts = splitMediaAnd(text.replace(/^only\s+/, '').replace(/^and\s+|\s+and$/g, '')).map(part => part.trim()).filter(Boolean);
  let min = 0;
  let max = Infinity;
  for (const part of parts) {
    if (/^(?:screen|all)$/.test(part)) continue;
    // Print and unknown media types remain in the desktop sheet so printing
    // and unusual environments keep all of their rules.
    if (!part.startsWith('(')) return true;
    const feature = mediaFeature(part);
    if (!feature) return true;
    const { name, value } = feature;
    if (name === 'min-width') {
      const px = pxValue(value);
      if (px == null) return true;
      min = Math.max(min, px);
    } else if (name === 'max-width') {
      const px = pxValue(value);
      if (px == null) return true;
      max = Math.min(max, px);
    } else if (name === 'orientation') {
      // The full sheet loads for portrait screens, so portrait-only blocks
      // are not part of the desktop landscape sheet.
      if (value === 'portrait') return false;
      if (value !== 'landscape') return true;
    } else if (name === 'pointer') {
      if (value === 'coarse') return false;
      if (value !== 'fine') return true;
    } else if (name === 'hover') {
      if (value === 'none') return false;
      if (value !== 'hover') return true;
    } else if (name === 'forced-colors') {
      if (value === 'active') return false;
      if (value !== 'none') return true;
    }
  }
  // Unknown features (heights, color schemes, contrast, any-pointer, future
  // features, reduced motion) stay in the desktop sheet unless the width
  // condition alone excludes them.
  const widthMatches = Math.max(min, DESKTOP_MIN_WIDTH) <= Math.min(max, DESKTOP_MAX_WIDTH);
  return widthMatches;
}

export function mediaCanMatchDesktop(prelude) {
  const body = prelude.replace(/^@media\b/i, '').replace(/\/\*[\s\S]*?\*\//g, ' ').trim();
  return splitTopLevel(body, ',').some(queryCanMatchDesktop);
}

function skipString(css, index) {
  const quote = css[index];
  let i = index + 1;
  while (i < css.length) {
    if (css[i] === '\\') i += 2;
    else if (css[i] === quote) return i + 1;
    else i += 1;
  }
  return css.length;
}

function skipComment(css, index) {
  const end = css.indexOf('*/', index + 2);
  return end < 0 ? css.length : end + 2;
}

function readPrelude(css, start, limit) {
  let i = start;
  let depth = 0;
  while (i < limit) {
    const ch = css[i];
    if (ch === '"' || ch === "'") { i = skipString(css, i); continue; }
    if (ch === '/' && css[i + 1] === '*') { i = skipComment(css, i); continue; }
    if (ch === '(') depth += 1;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    else if (depth === 0 && (ch === '{' || ch === ';')) return { end: i, open: ch };
    i += 1;
  }
  return { end: limit, open: '' };
}

function matchingBrace(css, open, limit) {
  let depth = 1;
  let i = open + 1;
  while (i < limit) {
    const ch = css[i];
    if (ch === '"' || ch === "'") { i = skipString(css, i); continue; }
    if (ch === '/' && css[i + 1] === '*') { i = skipComment(css, i); continue; }
    if (ch === '{') depth += 1;
    else if (ch === '}') {
      depth -= 1;
      if (depth === 0) return i;
    }
    i += 1;
  }
  return limit - 1;
}

function filterRange(css, start, limit) {
  let out = '';
  let i = start;
  while (i < limit) {
    const ch = css[i];
    if (ch === ' ' || ch === '\n' || ch === '\r' || ch === '\t' || ch === '\f') {
      out += ch;
      i += 1;
      continue;
    }
    if (ch === '/' && css[i + 1] === '*') {
      const end = skipComment(css, i);
      out += css.slice(i, end);
      i = end;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const end = skipString(css, i);
      out += css.slice(i, end);
      i = end;
      continue;
    }
    if (ch === '@') {
      const prelude = readPrelude(css, i + 1, limit);
      if (prelude.open === ';') {
        out += css.slice(i, prelude.end + 1);
        i = prelude.end + 1;
        continue;
      }
      if (prelude.open !== '{') break;
      const preludeText = css.slice(i, prelude.end + 1);
      const close = matchingBrace(css, prelude.end, limit);
      const innerStart = prelude.end + 1;
      const innerEnd = close;
      const name = preludeText.slice(1).match(/^[-a-z]+/i)?.[0]?.toLowerCase() || '';
      if (name === 'media') {
        if (!mediaCanMatchDesktop(preludeText.slice(0, -1))) {
          i = close + 1;
          continue;
        }
        const inner = filterRange(css, innerStart, innerEnd);
        if (inner.trim()) out += preludeText + inner + '}';
        i = close + 1;
        continue;
      }
      if (['layer', 'supports', 'container', 'document', 'scope'].includes(name)) {
        const inner = filterRange(css, innerStart, innerEnd);
        if (inner.trim()) out += preludeText + inner + '}';
        i = close + 1;
        continue;
      }
      out += css.slice(i, close + 1);
      i = close + 1;
      continue;
    }
    // A qualified rule. Copy it verbatim; declaration blocks cannot contain
    // top-level media queries in the stylesheets this build writes.
    let j = i;
    let depth = 0;
    while (j < limit) {
      const c = css[j];
      if (c === '"' || c === "'") { j = skipString(css, j); continue; }
      if (c === '/' && css[j + 1] === '*') { j = skipComment(css, j); continue; }
      if (c === '(') depth += 1;
      else if (c === ')') depth = Math.max(0, depth - 1);
      else if (depth === 0 && c === '{') break;
      else if (c === '}') { j += 1; break; }
      j += 1;
    }
    if (j >= limit || css[j] !== '{') {
      out += css.slice(i, j);
      i = j;
      continue;
    }
    const close = matchingBrace(css, j, limit);
    out += css.slice(i, close + 1);
    i = close + 1;
  }
  return out;
}

export function desktopCss(css) {
  return filterRange(css, 0, css.length).trim();
}
