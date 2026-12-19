// Codefield strict review.
//
// The language compiler/runtime is still the authority on whether code is
// valid. This module is a second, deliberately conservative reader for habits
// that compile but still surprise learners: swallowed errors, loose equality,
// unawaited async work, unsafe APIs, shared mutable defaults, and so on.
//
// It is pure so every editor surface can share the same rules without a worker,
// model call, network request or DOM dependency.

export const SMART_ERROR_LIMIT = 24;
export const SMART_SOURCE_LIMIT = 120_000;
export const SMART_LINE_LIMIT = 2_500;
const SOURCE_LIMIT = SMART_SOURCE_LIMIT;
const LINE_LIMIT = SMART_LINE_LIMIT;
const EVIDENCE_LIMIT = 220;

const ALIASES = Object.freeze({
  'c++': 'cpp',
  'cplusplus': 'cpp',
  'c#': 'csharp',
  'cs': 'csharp',
  js: 'javascript',
  ts: 'javascript',
  typescript: 'javascript',
  rb: 'ruby',
  py: 'python',
  rs: 'rust',
  golang: 'go',
  crystal: 'crystal'
});

const C_LIKE = new Set(['javascript', 'rust', 'c', 'cpp', 'csharp', 'java', 'go']);
const HASH_COMMENT = new Set(['ruby', 'python', 'crystal', 'elixir']);
const SUPPORTED = new Set(['javascript', 'ruby', 'python', 'rust', 'c', 'cpp', 'csharp', 'java', 'crystal', 'go', 'elixir']);

const SEVERITY_RANK = Object.freeze({safety: 0, strict: 1, style: 2});

// A stable code makes a lesson referenceable ("we saw CF-S07 again").
const RULES = Object.freeze({
  unreachable: {code: 'CF-S01', severity: 'strict'},
  'self-comparison': {code: 'CF-S02', severity: 'strict'},
  'empty-handler': {code: 'CF-S03', severity: 'strict'},
  'unused-local': {code: 'CF-S04', severity: 'style'},
  todo: {code: 'CF-S05', severity: 'style'},
  'loose-equality': {code: 'CF-S06', severity: 'strict'},
  'var-declaration': {code: 'CF-S07', severity: 'style'},
  'for-in': {code: 'CF-S08', severity: 'style'},
  'floating-promise': {code: 'CF-S09', severity: 'strict'},
  'foreach-async': {code: 'CF-S10', severity: 'strict'},
  'length-index': {code: 'CF-S11', severity: 'strict'},
  'mutable-default': {code: 'CF-S12', severity: 'strict'},
  'bare-except': {code: 'CF-S13', severity: 'strict'},
  'is-literal': {code: 'CF-S14', severity: 'strict'},
  'none-equality': {code: 'CF-S15', severity: 'style'},
  'range-len': {code: 'CF-S16', severity: 'style'},
  'mutate-while-looping': {code: 'CF-S17', severity: 'strict'},
  'assignment-in-condition': {code: 'CF-S18', severity: 'strict'},
  'single-quote-interpolation': {code: 'CF-S19', severity: 'strict'},
  'rescue-exception': {code: 'CF-S20', severity: 'safety'},
  'for-loop': {code: 'CF-S21', severity: 'style'},
  'rust-unwrap': {code: 'CF-S22', severity: 'safety'},
  'rust-unsafe': {code: 'CF-S23', severity: 'safety'},
  'rust-placeholder': {code: 'CF-S24', severity: 'safety'},
  'go-ignored-result': {code: 'CF-S25', severity: 'style'},
  'go-panic': {code: 'CF-S26', severity: 'safety'},
  'go-type-assertion': {code: 'CF-S27', severity: 'safety'},
  'unsafe-c-api': {code: 'CF-S28', severity: 'safety'},
  'scanf-unbounded': {code: 'CF-S29', severity: 'safety'},
  'delete-mismatch': {code: 'CF-S30', severity: 'safety'},
  'using-namespace': {code: 'CF-S31', severity: 'style'},
  'java-string-equality': {code: 'CF-S32', severity: 'strict'},
  'java-new-string': {code: 'CF-S33', severity: 'style'},
  'csharp-async-void': {code: 'CF-S34', severity: 'safety'},
  'csharp-throw-ex': {code: 'CF-S35', severity: 'safety'},
  'crystal-not-nil': {code: 'CF-S36', severity: 'safety'},
  'elixir-to-atom': {code: 'CF-S37', severity: 'safety'},
  'elixir-enum-each': {code: 'CF-S38', severity: 'style'},
  'runaway-loop': {code: 'CF-S39', severity: 'safety'},
  'long-line': {code: 'CF-S40', severity: 'style'},
  'deep-nesting': {code: 'CF-S41', severity: 'style'}
});


export function normalizeSmartLanguage(value) {
  const text = String(value || '').trim().toLowerCase();
  return ALIASES[text] || text;
}



/**
 * Replace comments and string contents with spaces while preserving every
 * newline and character offset. Rules can then use ordinary regular expressions
 * without matching inside a comment or a quoted word.
 */
export function maskSmartSource(code, language, {maskStrings = true} = {}) {
  const source = String(code ?? '').replace(/\r\n?/g, '\n');
  const lang = normalizeSmartLanguage(language);
  const comments = [];
  const lineStarts = [0];
  for (let index = 0; index < source.length; index += 1) {
    if (source[index] === '\n') lineStarts.push(index + 1);
  }
  const lineAt = index => {
    let low = 0;
    let high = lineStarts.length - 1;
    while (low < high) {
      const middle = (low + high + 1) >> 1;
      if (lineStarts[middle] <= index) low = middle;
      else high = middle - 1;
    }
    return low + 1;
  };
  const blank = text => text.replace(/[^\n]/g, ' ');
  const recordComment = (text, start) => {
    if (!text) return;
    comments.push({text, line: lineAt(start)});
  };
  let output = '';
  let index = 0;
  const tripleQuote = lang === 'python' || lang === 'elixir';
  while (index < source.length) {
    const char = source[index];
    const next = source[index + 1];

    const lineComment = (C_LIKE.has(lang) && char === '/' && next === '/')
      || (HASH_COMMENT.has(lang) && char === '#');
    if (lineComment) {
      let end = source.indexOf('\n', index);
      if (end < 0) end = source.length;
      const text = source.slice(index, end);
      recordComment(text, index);
      output += blank(text);
      index = end;
      continue;
    }

    if (C_LIKE.has(lang) && char === '/' && next === '*') {
      const closing = source.indexOf('*/', index + 2);
      const end = closing < 0 ? source.length : closing + 2;
      const text = source.slice(index, end);
      recordComment(text, index);
      output += blank(text);
      index = end;
      continue;
    }

    // In Rust, `'a` is a lifetime, not an unterminated character literal.
    if (lang === 'rust' && char === "'" && /[A-Za-z_]/.test(next || '') && source[index + 2] !== "'") {
      output += char;
      index += 1;
      continue;
    }

    if (char === '"' || char === "'" || (lang === 'javascript' && char === '`')) {
      const delimiter = tripleQuote && source.startsWith(char.repeat(3), index) ? char.repeat(3) : char;
      const multiline = delimiter.length === 3 || char === '`';
      let cursor = index + delimiter.length;
      let closed = false;
      while (cursor < source.length) {
        if (source[cursor] === '\\') {
          cursor += 2;
          continue;
        }
        if (source.startsWith(delimiter, cursor)) {
          cursor += delimiter.length;
          closed = true;
          break;
        }
        if (source[cursor] === '\n' && !multiline) break;
        cursor += 1;
      }
      if (!closed) cursor = Math.min(source.length, cursor);
      const text = source.slice(index, cursor);
      // Usage counting keeps string contents so an interpolated name counts as
      // a real use; structural rules keep them blanked.
      output += maskStrings ? blank(text) : text;
      index = cursor;
      continue;
    }

    output += char;
    index += 1;
  }

  return {
    language: lang,
    source,
    masked: output,
    comments,
    lineStarts,
    lineAt
  };
}

function escapeRegExp(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function lineColumn(source, index) {
  const before = source.slice(0, Math.max(0, index));
  const line = (before.match(/\n/g) || []).length + 1;
  const last = before.lastIndexOf('\n');
  return {line, column: index - last};
}

function lineIndent(text) {
  return (String(text).match(/^[\t ]*/) || [''])[0].length;
}

function isMeaningful(line) {
  return String(line || '').trim().length > 0;
}

function nextMeaningful(lines, from) {
  for (let index = from; index < lines.length; index += 1) {
    if (isMeaningful(lines[index])) return index;
  }
  return -1;
}

function rawLine(lines, line) {
  return String(lines[line - 1] || '').slice(0, EVIDENCE_LIMIT);
}

function createCollector(source, findings) {
  return {source, findings};
}

function report(collector, rule, line, column, title, message, fix, learn) {
  const normalizedLine = Number(line);
  if (!Number.isInteger(normalizedLine) || normalizedLine < 1) return;
  const normalizedColumn = Number.isInteger(column) && column > 0 ? column : 1;
  const key = rule + ':' + normalizedLine;
  if (collector.findings.some(item => item.rule === rule && item.line === normalizedLine)) return;
  const meta = RULES[rule] || {code: 'CF-S00', severity: 'style'};
  collector.findings.push({
    rule,
    code: meta.code,
    severity: meta.severity,
    title,
    message,
    fix,
    learn,
    line: normalizedLine,
    column: normalizedColumn,
    sourceLine: rawLine(collector.source.split('\n'), normalizedLine)
  });
}

function scanUnreachable(collector, maskedLines) {
  const terminators = /^(?:return|throw|raise|break|continue|next|redo|retry)\b/;
  const closers = /^(?:[}\])]|end\b|else\b|elsif\b|elseif\b|catch\b|finally\b|rescue\b|when\b|case\b|default\b|except\b)/;
  for (let index = 0; index < maskedLines.length; index += 1) {
    const line = maskedLines[index];
    const trimmed = line.trim();
    if (!terminators.test(trimmed)) continue;
    if (/\b(?:if|unless|while)\b/.test(trimmed)) continue;
    const indent = lineIndent(line);
    const at = nextMeaningful(maskedLines, index + 1);
    if (at < 0) continue;
    const next = maskedLines[at].trim();
    if (closers.test(next)) continue;
    if (lineIndent(maskedLines[at]) !== indent) continue;
    report(
      collector,
      'unreachable',
      at + 1,
      lineIndent(maskedLines[at]) + 1,
      'This line can never run',
      'The previous statement always leaves this block, so execution never reaches this line.',
      'Move this step before the return/break/raise, or delete it if it was only part of an earlier plan.',
      'Unreachable code is a map of a plan that changed. Finding it early keeps you from debugging a line the computer never reads.'
    );
  }
}

function scanSelfComparisons(collector, masked) {
  const pattern = /\b([A-Za-z_$][\w$]*)\s*(===|!==|==|!=|<>)\s*\1\b/g;
  for (const match of masked.matchAll(pattern)) {
    const at = lineColumn(masked, match.index);
    const name = match[1];
    const nan = name === 'NaN';
    report(
      collector,
      'self-comparison',
      at.line,
      at.column,
      'This compares a value with itself',
      nan
        ? `\`${name} ${match[2]} ${name}\` is not a reliable NaN check; use \`Number.isNaN(${name})\` instead.`
        : `\`${name} ${match[2]} ${name}\` can only compare the same value. It cannot reveal whether two different things are equal.`,
      nan ? 'Use Number.isNaN(value) for numbers.' : 'Compare the two values you actually mean, or remove the condition if it is always true.',
      'Self-comparison often survives a rename: the intended second variable changed, but one side did not. Read the expression as a sentence before trusting it.'
    );
  }
}

function onlySlashComments(text) {
  return /^\s*(?:(?:\/\/[^\n]*|\/\*[\s\S]*?\*\/)\s*)+$/.test(String(text || ''));
}

function onlyHashComments(text) {
  return /^\s*(?:#[^\n]*\s*)+$/.test(String(text || ''));
}

function scanEmptyHandlers(collector, language, masked, maskedLines, rawSource) {
  if (['javascript', 'c', 'cpp', 'csharp', 'java'].includes(language)) {
    const catchPattern = /catch\s*(?:\([^)]*\))?\s*\{\s*\}/g;
    for (const match of masked.matchAll(catchPattern)) {
      const open = masked.indexOf('{', match.index);
      const close = open >= 0 ? masked.indexOf('}', open + 1) : -1;
      if (open >= 0 && close >= 0 && onlySlashComments(rawSource.slice(open + 1, close))) continue;
      const at = lineColumn(masked, match.index);
      report(
        collector,
        'empty-handler',
        at.line,
        at.column,
        'This error handler hides the failure',
        'The catch block has no code, so the program continues as if nothing went wrong.',
        'Log the error, return a useful fallback, or rethrow it. If ignoring it is deliberate, write a comment explaining why.',
        'A swallowed error removes the clue that explains the next failure. Handling starts with making the failure visible.'
      );
    }
  }
  if (language === 'python') {
    const exceptPattern = /except\s+[^:\n]+:\s*pass\b/g;
    for (const match of masked.matchAll(exceptPattern)) {
      const at = lineColumn(masked, match.index);
      const passAt = String(rawSource || '').indexOf('pass', match.index);
      const passEnd = passAt >= 0 ? String(rawSource).indexOf('\n', passAt) : -1;
      if (passAt >= 0 && /#/.test(String(rawSource).slice(passAt, passEnd < 0 ? undefined : passEnd))) continue;
      report(
        collector,
        'empty-handler',
        at.line,
        at.column,
        'This except block hides the failure',
        'The block catches an exception and immediately ignores it.',
        'Log or handle the exception, or use a narrower exception type with a useful fallback.',
        'Silent exception handling moves the symptom far away from the cause. Keep enough information to explain what happened.'
      );
    }
  }
  if (['ruby', 'crystal', 'elixir'].includes(language)) {
    const rawLines = String(rawSource || '').split('\n');
    for (let index = 0; index < maskedLines.length; index += 1) {
      const line = maskedLines[index];
      const trimmed = line.trim();
      if (!/^rescue\b/.test(trimmed)) continue;
      if (/\bend\b/.test(trimmed)) {
        if (/#/.test(rawLines[index] || '')) continue;
        report(
          collector,
          'empty-handler',
          index + 1,
          lineIndent(line) + 1,
          'This rescue block hides the failure',
          'The rescue has no recovery steps before it ends.',
          'Handle or log the exception; if a fallback is intentional, make that fallback explicit.',
          'A rescue that does nothing makes a failure look like success. Keep the message or return a deliberate default.'
        );
        continue;
      }
      const at = nextMeaningful(maskedLines, index + 1);
      if (at >= 0 && /^end\b/.test(maskedLines[at].trim())) {
        const body = rawLines.slice(index + 1, at).join('\n');
        if (/#/.test(rawLines[index] || '') || onlyHashComments(body)) continue;
        report(
          collector,
          'empty-handler',
          index + 1,
          lineIndent(line) + 1,
          'This rescue block hides the failure',
          'The rescue has no recovery steps before it ends.',
          'Handle or log the exception; if a fallback is intentional, make that fallback explicit.',
          'A rescue that does nothing makes a failure look like success. Keep the message or return a deliberate default.'
        );
      }
    }
  }
}

function bracketDepthAt(lines, at) {
  let depth = 0;
  for (let index = 0; index < at; index += 1) {
    for (const char of lines[index]) {
      if (char === '(' || char === '[' || char === '{') depth += 1;
      else if (char === ')' || char === ']' || char === '}') depth = Math.max(0, depth - 1);
    }
  }
  return depth;
}

function scanUnusedLocals(collector, language, masked, maskedLines) {
  if (!['javascript', 'python', 'ruby', 'crystal'].includes(language)) return;
  for (let index = 0; index < maskedLines.length; index += 1) {
    const line = maskedLines[index];
    // A keyword argument or object literal can look like an assignment when
    // the call spans lines. Only declarations at statement level count.
    if (bracketDepthAt(maskedLines, index) > 0) continue;
    if (line.trim().endsWith(',')) continue;
    let match = null;
    if (language === 'javascript') {
      match = /^\s*(?:let|const|var)\s+([A-Za-z_$][\w$]*)\s*=/.exec(line);
    } else if (language === 'python') {
      match = /^\s*([A-Za-z_]\w*)\s*(?::\s*[^=\n]+)?\s*=\s*(?!=)/.exec(line);
    } else {
      match = /^\s*([a-z_]\w*)\s*=\s*(?!=)/.exec(line);
    }
    if (!match) continue;
    const name = match[1];
    if (!name || name === '_' || name === 'self' || name === 'this') continue;
    if (name.startsWith('_')) continue;
    // The declaration plus every ordinary use. Masked strings/comments do not
    // count, which is what we want: mentioning a name is not using it.
    const uses = masked.match(new RegExp(`\\b${escapeRegExp(name)}\\b`, 'g'))?.length || 0;
    if (uses !== 1) continue;
    report(
      collector,
      'unused-local',
      index + 1,
      line.indexOf(name) + 1,
      `\`${name}\` is never used`,
      `\`${name}\` is created here but never read afterwards.`,
      `Use \`${name}\` in the next step, log it for inspection, or remove the declaration. Prefix intentionally unused values with an underscore.`,
      'An unused local usually marks a step that was planned but not connected. Following the value forward often reveals the missing line.'
    );
  }
}

function scanLongLines(collector, rawLines) {
  for (let index = 0; index < rawLines.length; index += 1) {
    const line = rawLines[index];
    if (line.length <= 140) continue;
    report(
      collector,
      'long-line',
      index + 1,
      1,
      'This line is too long to scan',
      `This line is ${line.length} characters. Long lines hide the value that changed and make errors harder to locate.`,
      'Split it at a comma or operator, or name the intermediate value on its own line.',
      'Short lines give the compiler and your eyes fewer places to hide a mistake.'
    );
  }
}

function scanDeepNesting(collector, maskedLines) {
  let depth = 0;
  for (let index = 0; index < maskedLines.length; index += 1) {
    let peak = depth;
    for (const char of maskedLines[index]) {
      if (char === '(' || char === '[' || char === '{') depth += 1;
      else if (char === ')' || char === ']' || char === '}') depth = Math.max(0, depth - 1);
      peak = Math.max(peak, depth);
    }
    if (peak >= 5) {
      report(
        collector,
        'deep-nesting',
        index + 1,
        lineIndent(maskedLines[index]) + 1,
        'This block is nested five levels deep',
        'The reader has to hold several conditions and containers in mind at once.',
        'Name one inner step as a function, or return early so the happy path stays flat.',
        'Flat code is easier to trace: each line has fewer live assumptions to remember.'
      );
      break;
    }
  }
}

function scanRunawayLoops(collector, language, maskedLines) {
  for (let index = 0; index < maskedLines.length; index += 1) {
    const line = maskedLines[index];
    let looksEndless = false;
    if (language === 'python') looksEndless = /^\s*while\s+True\s*:/.test(line);
    else if (language === 'ruby' || language === 'crystal') looksEndless = /^\s*(?:while\s+true|loop\s+do)\b/.test(line);
    else if (language === 'rust' || language === 'go') looksEndless = /^\s*loop\s*\{/.test(line) || /^\s*for\s*\{/.test(line);
    else looksEndless = /^\s*(?:while\s*\(\s*(?:true|1)\s*\)|for\s*\(\s*;\s*;\s*\))/.test(line);
    if (!looksEndless) continue;
    const window = maskedLines.slice(index, index + 26).join('\n');
    if (/\b(break|return|throw|raise|exit)\b/.test(window)) continue;
    report(
      collector,
      'runaway-loop',
      index + 1,
      lineIndent(line) + 1,
      'This loop has no visible exit nearby',
      'The next 25 lines do not show a break, return, throw or raise, so this loop may never stop.',
      'Add the condition that ends the loop, or a reachable break that exits it.',
      'A loop needs a visible exit before you run it. If the exit is buried in another function, make it obvious at the loop.'
    );
  }
}

function scanTodoComments(collector, comments) {
  const pattern = /\b(TODO|FIXME|HACK|XXX)\b/i;
  const seen = new Set();
  for (const comment of comments) {
    const lines = String(comment.text || '').split('\n');
    for (let offset = 0; offset < lines.length; offset += 1) {
      const match = pattern.exec(lines[offset]);
      if (!match) continue;
      const line = comment.line + offset;
      if (seen.has(line)) continue;
      seen.add(line);
      report(
        collector,
        'todo',
        line,
        1,
        'An unfinished note is still here',
        `This comment is marked ${match[1].toUpperCase()}, so the code may not represent the final plan.`,
        'Finish the step, write down the exact remaining question, or remove the note if the work is complete.',
        'A TODO is useful only while it is specific. “Fix this” ages badly; “handle an empty list before indexing” stays actionable.'
      );
    }
  }
}

function scanJavaScript(collector, masked, maskedLines) {
  // Loose equality.
  for (let index = 0; index < maskedLines.length; index += 1) {
    const line = maskedLines[index];
    const pattern = /(^|[^=!<>])(==|!=)(?!=)/g;
    let match;
    while ((match = pattern.exec(line))) {
      report(
        collector,
        'loose-equality',
        index + 1,
        match.index + match[1].length + 1,
        'This comparison converts types first',
        `\`${match[2]}\` coerces both sides before comparing. For example, \`0 == ""\` is true.`,
        `Use \`${match[2] === '==' ? '===' : '!=='}\` unless you specifically need JavaScript's coercion rules.`,
        'Strict equality keeps the type visible. Coercion is useful at boundaries, but it is dangerous when it happens invisibly inside a condition.'
      );
      break;
    }
  }

  for (let index = 0; index < maskedLines.length; index += 1) {
    const line = maskedLines[index];
    const condition = /^\s*(?:if|while)\s*\((.*)\)\s*\{?\s*$/.exec(line);
    if (condition) {
      const assignment = /(^|[^=!<>~:])=(?!=|~|>)/.exec(condition[1]);
      if (assignment) {
        report(
          collector,
          'assignment-in-condition',
          index + 1,
          line.indexOf('=') + 1,
          'This assignment is inside the condition',
          'The condition stores a value with `=`, then tests that assigned value. A comparison may have lost an equals sign.',
          'Use `===` to compare. If assignment is intentional, move it above the condition and test the variable.',
          'A condition should answer a yes/no question. Assignment has a value, so it can look true even when the comparison was the point.'
        );
      }
    }
    const varMatch = /\bvar\s+([A-Za-z_$][\w$]*)/.exec(line);
    if (varMatch) {
      report(
        collector,
        'var-declaration',
        index + 1,
        line.indexOf('var') + 1,
        '`var` escapes the block it looks like it belongs to',
        `\`${varMatch[1]}\` is function-scoped rather than block-scoped, and \`var\` can be redeclared without an error.`,
        'Use `const` for a binding that never changes, or `let` when it must be reassigned.',
        'Block scope is how a reader knows where a name lives. `var` makes that boundary invisible.'
      );
    }
    const forIn = /\bfor\s*\(\s*(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s+in\s+([^)]*)/.exec(line);
    if (forIn) {
      report(
        collector,
        'for-in',
        index + 1,
        line.indexOf('for') + 1,
        '`for...in` walks property names',
        `\`${forIn[1]}\` is a string key here, not an array value. On an array this yields "0", "1", ... rather than the elements.`,
        `Use \`for...of\` for array values, or \`Object.keys(...)\` when you really mean an object's keys.`,
        'JavaScript has two nearby loops with different data: `in` is keys, `of` is values. Naming the kind of data you expect prevents the wrong one.'
      );
    }
    const lengthLoop = /\bfor\s*\([^;]*;\s*[^;]*<=\s*[A-Za-z_$][\w$]*(?:\.[\w$]+)*\.length\b/.exec(line);
    const directLength = /\b([A-Za-z_$][\w$]*)\[\s*\1\.length\s*\]/.exec(line);
    if (lengthLoop || directLength) {
      report(
        collector,
        'length-index',
        index + 1,
        line.indexOf('length') + 1,
        'This reaches one past the last item',
        'A collection of length `n` has valid indexes `0` through `n - 1`. Using `length` as an index is outside it.',
        lengthLoop ? 'Use `< length`, not `<= length`, in the loop condition.' : 'Use `collection.length - 1` when you mean the final item.',
        'The length is a count, while an index is an offset. Mixing the two is one of the most common “off by one” bugs.'
      );
    }
  }

  // Async functions defined in this file. Only a direct, un-awaited statement
  // is reported, which keeps the check conservative.
  const asyncNames = new Set();
  for (const match of masked.matchAll(/\basync\s+function\s+([A-Za-z_$][\w$]*)/g)) asyncNames.add(match[1]);
  for (const match of masked.matchAll(/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*async\b/g)) asyncNames.add(match[1]);
  for (const match of masked.matchAll(/\basync\s+([A-Za-z_$][\w$]*)\s*\(/g)) asyncNames.add(match[1]);

  for (let index = 0; index < maskedLines.length; index += 1) {
    const line = maskedLines[index];
    const call = /^\s*([A-Za-z_$][\w$]*)\s*\(/.exec(line);
    if (call && asyncNames.has(call[1])) {
      report(
        collector,
        'floating-promise',
        index + 1,
        line.indexOf(call[1]) + 1,
        `\`${call[1]}()\` is not awaited`,
        'This call starts asynchronous work, but the next line runs immediately. Its result or failure may arrive later.',
        `Await it, return it, or prefix it with \`void\` and a comment if “start it and continue” is intentional.`,
        'Async work is a second timeline. If you do not connect it back with `await`, errors and ordering become invisible.'
      );
    }
    const forEach = /\.forEach\s*\(\s*async\b/.exec(line);
    if (forEach) {
      report(
        collector,
        'foreach-async',
        index + 1,
        forEach.index + 1,
        '`forEach` will not wait for this callback',
        'An async callback returns a Promise that `forEach` ignores, so the loop finishes before the work does.',
        'Use `for...of` with `await`, or collect the Promises and `await Promise.all(...)` when concurrency is intended.',
        '`forEach` is a synchronous visitor. There is no hook for it to await the callback; choosing a for loop makes the sequencing explicit.'
      );
    }
  }
}

function scanPython(collector, language, masked, maskedLines) {
  const mutable = /\bdef\s+([A-Za-z_]\w*)\s*\([^)]*=\s*(?:\[\]|\{\}|set\(\))/.exec(masked);
  if (mutable) {
    const at = lineColumn(masked, mutable.index);
    report(
      collector,
      'mutable-default',
      at.line,
      (masked.slice(0, mutable.index + mutable[0].indexOf(mutable[1])).split('\n').at(-1).length || 0) + 1,
      'This default list is shared between calls',
      `The default for \`${mutable[1]}\` is created once when the function is defined, not each time it is called.`,
      'Use `None` as the default and create a fresh list or dict inside the function when it is None.',
      'Python evaluates default expressions at definition time. A mutable default is therefore persistent state hiding in a function signature.'
    );
  }

  for (let index = 0; index < maskedLines.length; index += 1) {
    const line = maskedLines[index];
    if (/^\s*except\s*:/.test(line)) {
      report(
        collector,
        'bare-except',
        index + 1,
        line.indexOf('except') + 1,
        'This except catches everything',
        'A bare except also catches KeyboardInterrupt and SystemExit, which should normally reach the program that started it.',
        'Catch the specific exception you expect, or at least `except Exception as error:` and handle it.',
        'Catching more than you expect hides bugs you did not anticipate.'
      );
    }
    const none = /(?:==|!=)\s*None\b|\bNone\s*(?:==|!=)/.exec(line);
    if (none) {
      report(
        collector,
        'none-equality',
        index + 1,
        none.index + 1,
        'Use `is None` for None',
        '`== None` calls equality; `is None` checks the singleton directly.',
        'Replace `== None` with `is None`, and `!= None` with `is not None`.',
        'Identity is the right question for `None`: there is only one None object, and custom equality should not be involved.'
      );
    }
    const rangeLen = /\bfor\s+[^:\n]+\s+in\s+range\s*\(\s*len\s*\(/.exec(line);
    if (rangeLen) {
      report(
        collector,
        'range-len',
        index + 1,
        rangeLen.index + 1,
        '`range(len(...))` hides the item',
        'This loops over indexes when the collection already knows how to give you values and their positions.',
        'Use `for item in items:` when you only need values, or `for index, item in enumerate(items):` when you need both.',
        'Index-first loops make the reader reconstruct the item. `enumerate` names both pieces of data at once.'
      );
    }
  }

  // A direct body mutation changes the collection being iterated. Only simple
  // `for x in name:` loops are considered; a copy or method call is left alone.
  for (let index = 0; index < maskedLines.length; index += 1) {
    const match = /^(\s*)for\s+([A-Za-z_]\w*)\s+in\s+([A-Za-z_]\w*)\s*:\s*$/.exec(maskedLines[index]);
    if (!match) continue;
    const [, baseIndent, , collection] = match;
    const base = baseIndent.length;
    for (let cursor = index + 1; cursor < maskedLines.length; cursor += 1) {
      const line = maskedLines[cursor];
      if (!line.trim()) continue;
      if (lineIndent(line) <= base) break;
      const mutation = new RegExp(`\\b${escapeRegExp(collection)}\\s*\\.\\s*(?:append|extend|insert|remove|pop|clear|sort|reverse)\\s*\\(|\\b${escapeRegExp(collection)}\\s*(?:\\+=|-=)`).exec(line);
      if (!mutation) continue;
      report(
        collector,
        'mutate-while-looping',
        cursor + 1,
        line.indexOf(collection) + 1,
        'The collection changes while it is being looped',
        `\`${collection}\` is being iterated and modified in the same loop. The loop may skip items, repeat items, or never end.`,
        `Loop over a copy (\`for item in ${collection}[:]:\`) or build a new result list instead of editing the source collection.`,
        'A loop assumes the collection it is walking. Mutation changes the ground underneath that assumption.'
      );
    }
  }
}

function scanPythonLiteralIdentity(collector, language, maskedLines, rawLines) {
  if (language !== 'python') return;
  for (let index = 0; index < maskedLines.length; index += 1) {
    const maskedLine = maskedLines[index];
    if (!/\bis\b/.test(maskedLine)) continue;
    const raw = rawLines[index];
    const match = /\bis\s+(?!not\b)(?:True\b|False\b|\d+(?:\.\d+)?\b|"[^"\n]*"|'[^'\n]*')/.exec(raw);
    if (!match) continue;
    report(
      collector,
      'is-literal',
      index + 1,
      match.index + 1,
      '`is` checks identity, not equality',
      '`is` asks whether two expressions are the same object. For numbers, strings and booleans, equal values are not guaranteed to share identity.',
      'Use `==` for value comparison; keep `is` for `None`, or when object identity is genuinely the question.',
      'Identity answers “the same object”; equality answers “the same value”. Python is explicit about the difference.'
    );
  }
}

function scanRubyLike(collector, language, masked, maskedLines, rawLines) {
  for (let index = 0; index < maskedLines.length; index += 1) {
    const line = maskedLines[index];
    const condition = /^\s*(if|unless|while|until)\b(.*)$/.exec(line);
    if (condition) {
      const expression = condition[2];
      const assignment = /(^|[^=!<>~:])=(?![=~>])/.exec(expression);
      if (assignment) {
        report(
          collector,
          'assignment-in-condition',
          index + 1,
          line.indexOf('=') + 1,
          'This assignment is inside the condition',
          `The condition stores a value with \`=\`, then tests that assigned value. It is almost always a comparison that lost one equals sign.`,
          'Use `==` to compare. If assignment is intentional (for example reading until nil), put it on its own line first.',
          'A condition should answer a yes/no question. Assignment has a value, so it can look true even when the comparison was the point.'
        );
      }
    }
    const rescueException = /\brescue\s+Exception\b/.exec(line);
    if (rescueException) {
      report(
        collector,
        'rescue-exception',
        index + 1,
        rescueException.index + 1,
        'This rescues every exception',
        '`Exception` is the root of ordinary runtime failures, so this catches far more than the specific failure you expect.',
        'Rescue the narrowest class that can actually occur, such as `ArgumentError` or `IOError`.',
        'Specific rescue clauses are documentation: they state which failures the code knows how to recover from.'
      );
    }
    if (/^\s*for\s+[A-Za-z_]\w*\s+in\b/.test(line)) {
      report(
        collector,
        'for-loop',
        index + 1,
        line.indexOf('for') + 1,
        'Prefer `each` for Ruby iteration',
        'A `for` loop leaks its loop variable into the surrounding scope; the block form does not.',
        'Use `collection.each do |item| ... end`, or another Enumerable method that names the transformation.',
        'Ruby blocks define a clear scope and compose with `map`, `select` and friends. `for` does neither.'
      );
    }
    if (language === 'ruby' && !line.trim().startsWith('#')) {
      const singleQuoted = /'(?:\\.|[^'\\])*#\{[^}\n]*\}(?:\\.|[^'\\])*'/.exec(rawLines[index]);
      if (singleQuoted) {
        report(
          collector,
          'single-quote-interpolation',
          index + 1,
          singleQuoted.index + 1,
          '`#{}` does not interpolate in single quotes',
          'Single-quoted Ruby strings keep their characters literally, so this interpolation is just text.',
          'Use double quotes for interpolation, or build the string with concatenation if literal output is intended.',
          'Quotes carry semantics in Ruby. Double quotes interpolate; single quotes preserve exactly what is written.'
        );
      }
    }
  }
}

function scanRust(collector, masked, maskedLines) {
  for (let index = 0; index < maskedLines.length; index += 1) {
    const line = maskedLines[index];
    const unwrap = /\.unwrap\s*\(\s*\)/.exec(line);
    if (unwrap) {
      report(
        collector,
        'rust-unwrap',
        index + 1,
        unwrap.index + 1,
        '`unwrap()` can panic',
        'If the `Option` is `None` or the `Result` is `Err`, `unwrap()` stops the program immediately.',
        'Handle the case with `match`, `if let`, `unwrap_or`, or propagate the error with `?`.',
        'Rust makes failure explicit in the type. `unwrap` throws that information away at the exact moment it matters.'
      );
    }
    const unsafe = /\bunsafe\s*\{/.exec(line);
    if (unsafe) {
      report(
        collector,
        'rust-unsafe',
        index + 1,
        unsafe.index + 1,
        '`unsafe` turns off Rust’s guarantees',
        'Inside this block the compiler can no longer check aliasing, bounds or initialization for you.',
        'Keep the unsafe block as small as possible and write a comment naming the invariant that makes it sound.',
        'Safe Rust is not a style; it is a proof. `unsafe` means you are taking over part of that proof.'
      );
    }
    const placeholder = /\b(?:todo|unimplemented)!\s*\(/.exec(line);
    if (placeholder) {
      report(
        collector,
        'rust-placeholder',
        index + 1,
        placeholder.index + 1,
        'This placeholder will panic',
        `\`${placeholder[0].trim()}\` is an explicit “not written yet” trap that stops the program at runtime.`,
        'Implement the branch, return a deliberate error, or keep this out of the runnable path until it is ready.',
        'Marking unfinished work is useful; forgetting that it panics is not. A placeholder is a promise with a deadline.'
      );
    }
  }
}

function scanGo(collector, masked, maskedLines) {
  for (let index = 0; index < maskedLines.length; index += 1) {
    const line = maskedLines[index];
    const ignored = /^\s*_\s*=\s*([A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*)\s*\(/.exec(line);
    if (ignored) {
      report(
        collector,
        'go-ignored-result',
        index + 1,
        line.indexOf('_') + 1,
        'This call’s result is thrown away',
        `\`${ignored[1]}\` may return a value or an error, but \`_\` discards it.`,
        'Handle the returned error or value. If discarding is intentional, write a comment saying why.',
        'Go makes errors ordinary values so callers decide what to do. `_` is a decision—make it an explicit one.'
      );
    }
    const panic = /\bpanic\s*\(/.exec(line);
    if (panic) {
      report(
        collector,
        'go-panic',
        index + 1,
        panic.index + 1,
        '`panic` stops the program',
        'A panic unwinds the current goroutine and is meant for unrecoverable programmer errors, not ordinary failures.',
        'Return an `error` to the caller when the situation can be recovered or reported.',
        'Go’s error values are part of the function signature. Panicking removes that contract and makes recovery much harder.'
      );
    }
    const assertion = /^\s*[A-Za-z_]\w*\s*:?=\s*[A-Za-z_]\w*\.\([^)]+\)\s*$/.exec(line);
    if (assertion) {
      report(
        collector,
        'go-type-assertion',
        index + 1,
        line.indexOf(':=') >= 0 ? line.indexOf(':=') + 1 : line.indexOf('=') + 1,
        'A failed type assertion panics',
        'The single-value form asserts the concrete type and panics when the value has a different type.',
        'Use the comma-ok form: `value, ok := anything.(Type)` and handle `ok` before using `value`.',
        'A type assertion is a question with a possible “no”. The comma-ok form lets you answer that possibility instead of crashing.'
      );
    }
  }
}

function scanC(collector, language, masked, maskedLines, rawLines) {
  if (language === 'c' || language === 'cpp') {
    for (let index = 0; index < maskedLines.length; index += 1) {
      const line = maskedLines[index];
      if (line.trim().startsWith('#')) continue;
      const unsafe = /\b(gets|strcpy|strcat|sprintf)\s*\(/.exec(line);
      if (unsafe) {
        const replacements = {gets: 'fgets', strcpy: 'strncpy', strcat: 'strncat', sprintf: 'snprintf'};
        report(
          collector,
          'unsafe-c-api',
          index + 1,
          unsafe.index + 1,
          `\`${unsafe[1]}\` has no destination limit`,
          'This function writes without knowing how much room the destination has, so a long input can overwrite memory.',
          `Use \`${replacements[unsafe[1]]}\` and pass the destination size; check the returned value.`,
          'In C, the buffer size is part of the contract. A function that cannot see the size cannot keep the contract.'
        );
      }
      if (/\bscanf\s*\(/.test(line)) {
        const raw = rawLines[index];
        if (/%s/.test(raw) && !/%\d+s/.test(raw)) {
          report(
            collector,
            'scanf-unbounded',
            index + 1,
            line.indexOf('scanf') + 1,
            '`%s` has no width limit',
            '`scanf("%s", buffer)` can read more characters than the buffer can hold.',
            'Put a width in the conversion, such as `%31s` for a 32-byte buffer, or read a bounded line and parse it.',
            'A format string is executable input. The width is the part that keeps the write inside the buffer.'
          );
        }
      }
      const condition = /^\s*(?:if|while)\s*\(/.exec(line);
      if (condition) {
        const assignment = /(^|[^=!<>~:])=(?!=|~|>)/.exec(line.slice(condition[0].length));
        if (assignment) {
          report(
            collector,
            'assignment-in-condition',
            index + 1,
            condition[0].length + assignment.index + 1,
            'This assignment is inside the condition',
            'The condition stores a value with `=`, then tests that value. A comparison may have lost an equals sign.',
            'Use `==` for comparison. If assignment is intentional, move it above the condition and test the variable.',
            'Conditions are questions. Assignment is an action with a value; mixing them hides both the action and the question.'
          );
        }
      }
      const using = /\busing\s+namespace\s+std\s*;/.exec(line);
      if (using && language === 'cpp') {
        report(
          collector,
          'using-namespace',
          index + 1,
          using.index + 1,
          '`using namespace std` hides where names come from',
          'It pulls every standard-library name into this scope, which can create ambiguous overloads and surprising lookups.',
          'Prefer `std::` at the use site, or import the specific names you need.',
          'Names are a map. Pulling in an entire namespace erases the part of the map that tells you where a function came from.'
        );
      }
    }
  }
  if (language === 'cpp') {
    const arrays = new Set();
    const scalars = new Set();
    for (const line of maskedLines) {
      const news = /\b([A-Za-z_]\w*)\s*=\s*new\s+([^;\n]+)/g;
      let match;
      while ((match = news.exec(line))) {
        const rest = match[2];
        if (/\[/.test(rest)) arrays.add(match[1]);
        else scalars.add(match[1]);
      }
    }
    for (let index = 0; index < maskedLines.length; index += 1) {
      const line = maskedLines[index];
      const plainDelete = /\bdelete\s+([A-Za-z_]\w*)\s*;/.exec(line);
      if (plainDelete && arrays.has(plainDelete[1])) {
        report(
          collector,
          'delete-mismatch',
          index + 1,
          line.indexOf('delete') + 1,
          '`delete` does not match `new[]`',
          `\`${plainDelete[1]}\` was allocated with \`new[]\`, so deleting it with scalar \`delete\` is undefined behavior.`,
          `Use \`delete[] ${plainDelete[1]};\`, or manage the allocation with a standard container or smart pointer.`,
          'Allocation and deallocation must agree. C++ trusts you to remember the pair; containers make that trust unnecessary.'
        );
      }
      const arrayDelete = /\bdelete\s*\[\s*\]\s*([A-Za-z_]\w*)\s*;/.exec(line);
      if (arrayDelete && scalars.has(arrayDelete[1])) {
        report(
          collector,
          'delete-mismatch',
          index + 1,
          line.indexOf('delete') + 1,
          '`delete[]` does not match `new`',
          `\`${arrayDelete[1]}\` was allocated as a single object, so \`delete[]\` is undefined behavior.`,
          `Use scalar \`delete ${arrayDelete[1]};\`, or manage the object with a smart pointer.`,
          'The shape of the allocation determines the shape of the cleanup. Mismatching them corrupts memory in ways the compiler cannot see.'
        );
      }
    }
  }
}

function scanJava(collector, maskedLines, rawLines) {
  for (let index = 0; index < maskedLines.length; index += 1) {
    const raw = rawLines[index];
    const maskedLine = maskedLines[index];
    if (!raw || !/(?:==|!=)/.test(maskedLine)) continue;
    const literal = /(")(?:\\.|(?!\1).)*\1/g;
    let literalMatch;
    while ((literalMatch = literal.exec(raw))) {
      const after = raw.slice(literalMatch.index + literalMatch[0].length).search(/(?:==|!=)/);
      const before = raw.slice(0, literalMatch.index).match(/(?:==|!=)(?!=)\s*$/);
      if (after >= 0 && after < 40) {
        report(
          collector,
          'java-string-equality',
          index + 1,
          literalMatch.index + literalMatch[0].length + after + 1,
          '`==` checks the object, not the text',
          'Two equal strings can be different objects, so `==` may be false even when the characters match.',
          'Use `.equals(...)` for text, or `Objects.equals(a, b)` when either side may be null.',
          'In Java, `==` compares references. The value you care about lives inside the object, so call the value comparison explicitly.'
        );
        break;
      }
      if (before) {
        report(
          collector,
          'java-string-equality',
          index + 1,
          literalMatch.index + 1,
          '`==` checks the object, not the text',
          'Two equal strings can be different objects, so `==` may be false even when the characters match.',
          'Use `.equals(...)` for text, or `Objects.equals(a, b)` when either side may be null.',
          'In Java, `==` compares references. The value you care about lives inside the object, so call the value comparison explicitly.'
        );
        break;
      }
    }
    const newString = /\bnew\s+String\s*\(/.exec(raw);
    if (newString) {
      report(
        collector,
        'java-new-string',
        index + 1,
        newString.index + 1,
        'This copies a String unnecessarily',
        '`new String("text")` creates a second object instead of using the interned literal.',
        'Use the string literal directly.',
        'Strings are immutable, so copying one adds an object without adding safety or independence.'
      );
    }
  }
}

function scanCSharp(collector, maskedLines, rawLines) {
  for (let index = 0; index < maskedLines.length; index += 1) {
    const line = maskedLines[index];
    const asyncVoid = /\basync\s+void\s+([A-Za-z_]\w*)\s*\(/.exec(line);
    if (asyncVoid) {
      report(
        collector,
        'csharp-async-void',
        index + 1,
        asyncVoid.index + 1,
        'An `async void` method cannot be awaited',
        `Callers cannot wait for \`${asyncVoid[1]}\`, and an exception that escapes it can terminate the process.`,
        'Return `Task` (or `Task<T>`) and await it. Keep `async void` only for an event handler that must match a void delegate.',
        'Async methods are composable because they return a Task. `void` breaks that connection at the call site.'
      );
    }
    const throwEx = /\bthrow\s+([A-Za-z_]\w*)\s*;/.exec(line);
    if (throwEx && !/^(?:this|base)$/.test(throwEx[1])) {
      report(
        collector,
        'csharp-throw-ex',
        index + 1,
        throwEx.index + 1,
        'This rethrow resets the stack trace',
        `\`throw ${throwEx[1]};\` throws the same object but starts a new trace at this line.`,
        'Use a bare `throw;` inside the catch block to preserve the original stack trace.',
        'The stack trace is the error’s history. Rethrowing with an expression erases the part that says where it first failed.'
      );
    }
  }
}

function scanCrystal(collector, maskedLines) {
  for (let index = 0; index < maskedLines.length; index += 1) {
    const notNil = /\.not_nil!/.exec(maskedLines[index]);
    if (!notNil) continue;
    report(
      collector,
      'crystal-not-nil',
      index + 1,
      notNil.index + 1,
      '`not_nil!` raises on nil',
      'This asserts that the value is present and raises `NilAssertionError` when it is not.',
      'Use `if value = maybe_value` or `value.try` to handle the nil branch before using the value.',
      'A nil assertion is a promise to the compiler. The runtime still checks whether the promise was true.'
    );
  }
}

function scanElixir(collector, maskedLines) {
  for (let index = 0; index < maskedLines.length; index += 1) {
    const line = maskedLines[index];
    const toAtom = /String\.to_atom\s*\(/.exec(line);
    if (toAtom) {
      report(
        collector,
        'elixir-to-atom',
        index + 1,
        toAtom.index + 1,
        'This can create unlimited atoms',
        'Atoms are not garbage-collected. Converting arbitrary input with `String.to_atom/1` can exhaust the atom table.',
        'Use `String.to_existing_atom/1` for a known set, or keep the value as a string and compare it explicitly.',
        'Atoms are identifiers, not ordinary data. The VM keeps every one for the life of the node.'
      );
    }
    const each = /\b[A-Za-z_]\w*\s*=\s*Enum\.each\s*\(/.exec(line);
    if (each) {
      report(
        collector,
        'elixir-enum-each',
        index + 1,
        line.indexOf('Enum.each') + 1,
        '`Enum.each` returns `:ok`, not the transformed list',
        '`Enum.each` is for side effects. Assigning its result keeps `:ok` rather than a collection.',
        'Use `Enum.map/2` when you need transformed values, and keep `Enum.each/2` for logging or other side effects.',
        'The function name states the intent. `map` produces values; `each` performs effects.'
      );
    }
  }
}

function dedupeAndSort(findings) {
  const seen = new Set();
  return findings
    .filter(item => {
      const key = item.rule + ':' + item.line;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((left, right) => {
      const rank = (SEVERITY_RANK[left.severity] ?? 9) - (SEVERITY_RANK[right.severity] ?? 9);
      if (rank) return rank;
      if (left.line !== right.line) return left.line - right.line;
      return left.code.localeCompare(right.code);
    });
}

/**
 * Analyze source for learner-facing strict checks.
 * @param {{code?: string, language?: string}} input
 * @returns {{findings: object[], language: string, limited: boolean, checkedLines: number}}
 */
export function analyzeCode({code = '', language = 'ruby'} = {}) {
  const normalized = normalizeSmartLanguage(language);
  const source = String(code ?? '').replace(/\r\n?/g, '\n');
  if (!source.trim() || !SUPPORTED.has(normalized)) {
    return {findings: [], language: normalized, limited: false, capped: false, checkedLines: 0, total: 0};
  }
  const bounded = source.slice(0, SOURCE_LIMIT);
  const lines = bounded.split('\n');
  const limited = bounded.length < source.length || lines.length > LINE_LIMIT;
  const checkedLines = Math.min(lines.length, LINE_LIMIT);
  const scanSource = lines.slice(0, LINE_LIMIT).join('\n');
  const maskedData = maskSmartSource(scanSource, normalized);
  const maskedLines = maskedData.masked.split('\n');
  const rawLines = scanSource.split('\n');
  const findings = [];
  const collector = createCollector(scanSource, findings);

  scanUnreachable(collector, maskedLines);
  scanSelfComparisons(collector, maskedData.masked);
  scanEmptyHandlers(collector, normalized, maskedData.masked, maskedLines, scanSource);
  const usageMask = ['javascript', 'python', 'ruby', 'crystal'].includes(normalized)
    ? maskSmartSource(scanSource, normalized, {maskStrings: false}).masked
    : maskedData.masked;
  scanUnusedLocals(collector, normalized, usageMask, maskedLines);
  scanTodoComments(collector, maskedData.comments);
  scanLongLines(collector, rawLines);
  scanDeepNesting(collector, maskedLines);
  scanRunawayLoops(collector, normalized, maskedLines);

  if (normalized === 'javascript') scanJavaScript(collector, maskedData.masked, maskedLines);
  if (normalized === 'python') {
    scanPython(collector, normalized, maskedData.masked, maskedLines);
    scanPythonLiteralIdentity(collector, normalized, maskedLines, rawLines);
  }
  if (normalized === 'ruby' || normalized === 'crystal') {
    scanRubyLike(collector, normalized, maskedData.masked, maskedLines, rawLines);
  }
  if (normalized === 'rust') scanRust(collector, maskedData.masked, maskedLines);
  if (normalized === 'go') scanGo(collector, maskedData.masked, maskedLines);
  if (normalized === 'c' || normalized === 'cpp') scanC(collector, normalized, maskedData.masked, maskedLines, rawLines);
  if (normalized === 'java') scanJava(collector, maskedLines, rawLines);
  if (normalized === 'csharp') scanCSharp(collector, maskedLines, rawLines);
  if (normalized === 'crystal') scanCrystal(collector, maskedLines);
  if (normalized === 'elixir') scanElixir(collector, maskedLines);

  const sorted = dedupeAndSort(findings);
  const capped = sorted.length > SMART_ERROR_LIMIT;
  return {
    findings: sorted.slice(0, SMART_ERROR_LIMIT),
    language: normalized,
    // `limited` means the source itself was shortened. The 24-finding cap is a
    // separate fact; a short file with many notes is not a large file.
    limited,
    capped,
    checkedLines,
    total: sorted.length
  };
}

export function summarizeSmartErrors(findings = []) {
  const counts = {safety: 0, strict: 0, style: 0, total: 0};
  for (const finding of Array.isArray(findings) ? findings : []) {
    if (!finding || !(finding.severity in counts)) continue;
    counts[finding.severity] += 1;
    counts.total += 1;
  }
  return counts;
}

export function smartSeverityLabel(severity) {
  return ({safety: 'SAFETY', strict: 'STRICT', style: 'STYLE'})[severity] || 'STYLE';
}

/**
 * Pick the strict notes that belong beside a standard error. The compiler is
 * still the authority; this is the extra reader that looks at the same line.
 */
export function strictFindingsNear(findings = [], line, {within = 1, limit = 2, fallback = true} = {}) {
  const ordered = (Array.isArray(findings) ? findings : []).filter(item => item && Number.isInteger(item.line) && item.line > 0);
  const nearby = Number.isInteger(line)
    ? ordered.filter(item => Math.abs(item.line - line) <= within)
    : [];
  if (nearby.length) return nearby.slice(0, Math.max(1, limit));
  return fallback ? ordered.slice(0, Math.max(1, limit)) : [];
}
