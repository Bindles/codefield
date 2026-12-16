import { codeMask, isCodeAt } from './lexical.js';

// Openers that begin a block on the next line. The colon is excluded when it is
// part of `::` or a ternary, so a Rust path does not indent the next line.
const openers = /(?:\{|\[|\(|=>|->|\bdo(?:\s*\|[^|\n]*\|)?|\bthen|\bbegin|\belse|\belsif|\brescue|\bensure|\btry|\bfinally|\bcase|\bwhen|\bdefault|<-|(?<!:):)[ \t]*$/;
// Ruby and Crystal open a block with a leading keyword instead of a trailing
// bracket, so `def greet` and `if ready` must indent the next line too.
const blockStarts = {
  ruby: /^\s*(?:def|class|module|if|unless|while|until|for|case|when|begin|rescue|ensure|elsif|else)\b/,
  crystal: /^\s*(?:def|class|module|struct|enum|lib|if|unless|while|until|for|case|when|begin|rescue|ensure|elsif|else|select|macro|annotation)\b/
};
// Ruby permits a block keyword after an assignment or an opening bracket:
// `result = if ready` and `value = (case kind` both indent their body.
const assignedBlockStarts = {
  ruby: /(?:^|[=(\[]\s*)(?:if|unless|case|begin|while|until)\b/,
  crystal: /(?:^|[=(\[]\s*)(?:if|unless|case|begin|while|until)\b/
};
// Brace-less control statements in C-family languages still own the next line.
const braceLessStarts = {
  javascript: /^\s*(?:if|for|while|else)\b/,
  c: /^\s*(?:if|for|while|else)\b/,
  cpp: /^\s*(?:if|for|while|else)\b/,
  csharp: /^\s*(?:if|for|while|else)\b/,
  java: /^\s*(?:if|for|while|else)\b/
};

// Indentation helpers run on every Enter and selection edit with the same
// source text. Cache only immutable string/number results in a small LRU so
// large documents are never retained indefinitely.
const INDENT_CACHE_LIMIT = 32;
const INDENT_CACHE_CHARS = 65536;
const INDENT_KEY_CHARS = 8192;
const widthCache = new Map();
const unitCache = new Map();
const cacheChars = new WeakMap();
function cached(cache, key, produce) {
  if (cache.has(key)) {
    const value = cache.get(key);
    cache.delete(key);
    cache.set(key, value);
    return value;
  }
  const value = produce();
  if (key.length > INDENT_KEY_CHARS) return value;
  cache.set(key, value);
  cacheChars.set(cache, (cacheChars.get(cache) || 0) + key.length);
  while (cache.size > INDENT_CACHE_LIMIT || (cacheChars.get(cache) || 0) > INDENT_CACHE_CHARS) {
    const oldest = cache.keys().next().value;
    if (oldest === undefined) break;
    cacheChars.set(cache, Math.max(0, (cacheChars.get(cache) || 0) - oldest.length));
    cache.delete(oldest);
  }
  return value;
}

/** Smallest space indentation used by the document, capped for sanity. */
export function spaceIndentWidth(value = '') {
  const text = String(value);
  return cached(widthCache, text, () => {
    let width = Infinity;
    for (const line of text.split('\n')) {
      const match = line.match(/^( +)\S/);
      if (match) width = Math.min(width, match[1].length);
    }
    return width === Infinity ? 2 : Math.min(width, 8);
  });
}

/** The indentation unit already used by this document. */
export function indentUnit(value = '') {
  const text = String(value);
  return cached(unitCache, text, () => {
    let tabs = 0;
    let spaces = 0;
    for (const line of text.split('\n')) {
      const match = line.match(/^([ \t]+)\S/);
      if (!match) continue;
      if (match[1].includes('\t')) tabs += 1;
      else spaces += 1;
    }
    if (!tabs && !spaces) return '  ';
    if (tabs > spaces) return '\t';
    return ' '.repeat(spaceIndentWidth(text));
  });
}

/** The next indentation unit, matched to the line being edited when possible. */
export function indentStepFor(value = '', base = '') {
  if (String(base).startsWith('\t')) return '\t';
  const unit = indentUnit(value);
  return unit === '\t' ? ' '.repeat(spaceIndentWidth(value)) : unit;
}

function dedent(base, unit) {
  if (!base) return '';
  if (unit === '\t') return base.startsWith('\t') ? base.slice(1) : '';
  const spaces = (base.match(/ +$/) || [''])[0].length;
  return base.slice(0, Math.max(0, base.length - Math.min(spaces, unit.length)));
}

// The end of the line that is still code; strings and comments never open blocks.
function codeTail(line, language) {
  const mask = codeMask(line, language);
  let end = line.length;
  while (end > 0 && (line[end - 1] === ' ' || line[end - 1] === '\t' || mask[end - 1] === 0)) end -= 1;
  return line.slice(0, end);
}

// Replace string and comment contents with spaces so keyword checks cannot be
// fooled by text such as `puts "if ready"`.
function maskSymbols(text, language) {
  if (language !== 'ruby' && language !== 'crystal') return text;
  // `:do`, `:else` and friends are values, not block keywords.
  return text.replace(/(?<!:):[A-Za-z_]\w*[!?=]?/g, match => ' '.repeat(match.length));
}

function codeOnlyAt(line, mask, offset, language) {
  let text = '';
  for (let index = 0; index < line.length; index += 1) text += mask[offset + index] ? line[index] : ' ';
  return maskSymbols(text, language);
}

function codeOnly(line, language) {
  return codeOnlyAt(line, codeMask(line, language), 0, language);
}

/** Indentation for the line created by pressing Enter at `cursor`. */
const closerWords = new Set(['end', 'fi', 'done', 'esac', '}']);
const keywordClosers = new Set(['end', 'fi', 'done', 'esac']);
const keywordLanguages = new Set(['ruby', 'crystal', 'elixir', 'bash', 'shell']);
const braceLanguages = new Set(['javascript', 'ruby', 'crystal', 'elixir', 'rust', 'c', 'cpp', 'csharp', 'java', 'go']);

// Branch keywords align with the statement that owns them. They are not
// closers, but leaving them at body indentation is just as visibly wrong.
const branchWords = {
  ruby: new Set(['else', 'elsif', 'when', 'rescue', 'ensure']),
  crystal: new Set(['else', 'elsif', 'when', 'rescue', 'ensure']),
  elixir: new Set(['else', 'rescue', 'catch', 'after']),
  bash: new Set(['else', 'elif']),
  shell: new Set(['else', 'elif']),
  javascript: new Set(['else', 'catch', 'finally', 'case', 'default']),
  java: new Set(['else', 'catch', 'finally', 'case', 'default']),
  csharp: new Set(['else', 'catch', 'finally', 'case', 'default']),
  cpp: new Set(['else', 'catch', 'finally', 'case', 'default']),
  c: new Set(['else', 'case', 'default']),
  rust: new Set(['else']),
  go: new Set(['else', 'case', 'default']),
  python: new Set(['else', 'elif', 'except', 'finally', 'case'])
};

// `case` and `default` sit one level inside their switch/match owner, unlike
// `else`, which aligns with the if that owns it.
const caseBranchLanguages = new Set(['javascript', 'java', 'csharp', 'cpp', 'c', 'go', 'python']);
function isCaseBranch(word, language) {
  return (word === 'case' || word === 'default') && caseBranchLanguages.has(language);
}

function isBlockOpener(code, language) {
  if (!code) return false;
  if (/(?:\bend|\})\s*;?\s*$/.test(code)) return false;
  if ((language === 'ruby' || language === 'crystal') && /^\s*def\b[^#\n]*\s=\s*\S/.test(code)) return false;
  const braceLess = !!braceLessStarts[language]?.test(code) && !/;\s*$/.test(code);
  return openers.test(code) || braceLess || !!blockStarts[language]?.test(code) || !!assignedBlockStarts[language]?.test(code);
}

// Find the opener that owns this line. Scanning backwards lets a correctly
// indented nested `else`/`end` stay put while a body-indented one moves to the
// opener's column. Closed inner blocks are skipped before their opener is used.
function precedingOpener(value, lineStart, base, language, mask) {
  if (!lineStart) return null;
  mask ??= codeMask(value, language);
  const closed = new Set();
  let cursor = lineStart;
  while (cursor > 0) {
    const lineEnd = cursor - 1;
    const start = value.lastIndexOf('\n', Math.max(0, lineEnd - 1)) + 1;
    const line = value.slice(start, lineEnd);
    cursor = start;
    if (!line.trim()) continue;
    const first = line.search(/\S/);
    if (first < 0 || !isCodeAt(mask, start + first)) continue;
    const indent = (line.match(/^[\t ]*/) || [''])[0];
    if (indent.length > base.length) continue;
    const code = codeOnlyAt(line, mask, start, language).trim();
    if (!code) continue;
    const firstWord = (code.match(/^([A-Za-z_]\w*)/) || [])[1] || '';
    if (closerWords.has(firstWord) || code.startsWith('}')) {
      // `} catch` / `} finally` / `} while` continue the same owner; they do
      // not close the try/do statement for a later branch. `} else if` keeps
      // the same conditional open for the final `else` too.
      const continued = code.replace(/^\}\s*/, '');
      const reopens = /^else\s+if\b/.test(continued);
      if (!reopens && !/^(?:catch|finally|while)\b/.test(continued)) closed.add(indent.length);
      continue;
    }
    if (branchWords[language]?.has(firstWord)) {
      if (/^else\s+if\b/.test(code)) closed.delete(indent.length);
      continue;
    }
    if (!isBlockOpener(code, language)) continue;
    if (closed.has(indent.length)) {
      closed.delete(indent.length);
      continue;
    }
    return {indent, word: firstWord};
  }
  return null;
}

function loneCloserBefore(value, lineStart, mask) {
  let end = lineStart - 1;
  while (end >= 0) {
    const start = value.lastIndexOf('\n', Math.max(0, end - 1)) + 1;
    const line = value.slice(start, end);
    if (line.trim()) {
      const first = line.search(/\S/);
      if (first < 0 || !isCodeAt(mask, start + first)) return null;
      const match = /^([ \t]*)\}\s*(?:(?:\/\/|#).*)?$/.exec(line);
      return match ? {start, base: match[1]} : null;
    }
    if (start === 0) break;
    end = start - 1;
  }
  return null;
}

function closerEdit(value, cursor, language, lineStart, line, base, branch = '') {
  // Strings, heredocs and comments are content, not indentation structure.
  const first = line.search(/\S/);
  const mask = codeMask(value, language);
  if (first < 0 || !isCodeAt(mask, lineStart + first)) return null;
  let opener = precedingOpener(value, lineStart, base, language, mask);
  // JavaScript/C-family Allman style: an `else` after a lone `}` belongs to
  // the if that the `}` ended, not to an outer statement.
  if (branch && /^(?:else|catch|finally)$/.test(branch) && braceLanguages.has(language)) {
    const previous = loneCloserBefore(value, lineStart, mask);
    if (previous && previous.base.length <= base.length) {
      const owner = precedingOpener(value, previous.start, previous.base, language, mask);
      if (owner) opener = owner;
    }
  }
  let next = opener?.indent ?? dedent(base, indentStepFor(value, base));
  // A switch's case labels are one step inside the switch, not level with it.
  if (isCaseBranch(branch, language) && ['switch', 'match'].includes(opener?.word)) {
    next = opener.indent + indentStepFor(value, opener.indent);
  }
  // A method-level rescue/ensure aligns with the method body, not `def`.
  if ((branch === 'rescue' || branch === 'ensure') && opener?.word === 'def') {
    next = opener.indent + indentStepFor(value, opener.indent);
  }
  if (next === base) return null;
  return {
    from: lineStart,
    to: lineStart + base.length,
    text: next,
    caret: cursor - (base.length - next.length)
  };
}

/**
 * Return the edit that moves a closing keyword back to its opener. This runs
 * when the closer is typed, so a correctly placed nested closer stays put and
 * an over-indented one aligns immediately.
 */
export function closerLineEdit(value, cursor, language = '') {
  const lineStart = value.lastIndexOf('\n', Math.max(0, cursor - 1)) + 1;
  const lineEnd = value.indexOf('\n', cursor);
  const line = value.slice(lineStart, lineEnd < 0 ? value.length : lineEnd);
  const chained = /^([ \t]*)\}\s*(?:else|catch|finally|while)\b/.exec(line);
  if (chained && braceLanguages.has(language)) {
    return closerEdit(value, cursor, language, lineStart, line, chained[1]);
  }
  // A closing brace can carry the rest of the statement (`});`, `},`, `}]`).
  // It still belongs to the opener that began the block.
  const match = /^([ \t]+)(end|fi|done|esac|\})([ \t]*[)\]},;]*[ \t]*(?:#.*)?)$/.exec(line);
  if (match && closerWords.has(match[2])) {
    const closer = match[2];
    if (keywordClosers.has(closer) ? !keywordLanguages.has(language) : !braceLanguages.has(language)) return null;
    return closerEdit(value, cursor, language, lineStart, line, match[1]);
  }
  const branch = /^([ \t]+)([A-Za-z_]\w*)(?=[\s:(#]|$)(.*)$/.exec(line);
  if (branch && branchWords[language]?.has(branch[2])) {
    return closerEdit(value, cursor, language, lineStart, line, branch[1], branch[2]);
  }
  return null;
}

export function nextLineIndent(value, cursor, language = '') {
  const lineStart = value.lastIndexOf('\n', Math.max(0, cursor - 1)) + 1;
  const beforeCursor = value.slice(lineStart, cursor);
  const base = (beforeCursor.match(/^[\t ]*/) || [''])[0];
  // The cursor is inside the indentation: keep what has been typed so far.
  if (!beforeCursor.trim()) return base;
  const lineEnd = value.indexOf('\n', cursor);
  const line = value.slice(lineStart, lineEnd < 0 ? value.length : lineEnd);
  const afterLine = value.slice(cursor, lineEnd < 0 ? value.length : lineEnd);
  // Lines inside a block comment or multiline string never open a block.
  const first = line.search(/\S/);
  if (first >= 0 && !isCodeAt(codeMask(value, language), lineStart + first)) return base;
  // Only the text before the caret can open a block; text after it stays put.
  const tail = codeTail(beforeCursor, language);
  if (!tail.trim()) return base;
  const code = codeOnly(tail, language);
  const unit = indentStepFor(value, base);
  // A line that closes its block again (`if x then y end`, `{}`) opens nothing.
  const closedOnLine = /(?:\bend|\})\s*;?\s*$/.test(tail);
  // `def value = 1` is a complete endless method, not a block opener.
  const endlessDef = (language === 'ruby' || language === 'crystal') && /^\s*def\b[^#\n]*\s=\s*\S/.test(code);
  const braceLess = !!braceLessStarts[language]?.test(code) && !/;\s*$/.test(code);
  const opens = !closedOnLine && !endlessDef && (
    openers.test(code) ||
    braceLess ||
    !!blockStarts[language]?.test(code) ||
    !!assignedBlockStarts[language]?.test(code)
  );
  // A correctly typed closer already sits at its block's base indent; the
  // following line starts at that same indent. `} else {` also reopens a body.
  let indent = base;
  if (opens) indent += unit;
  // A closing bracket already on the next line stays at the block's base indent.
  if (/^[ \t]*[)\]}]/.test(afterLine) && opens) indent = base;
  return indent;
}
