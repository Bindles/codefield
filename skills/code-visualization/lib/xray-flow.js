// Pure static flow analysis for the X-Ray code view.
//
// This is a reading aid, not a parser or an execution trace. It masks strings
// and comments, then records which tracked values are written or read on each
// line and which tracked values feed which. The source is never evaluated and
// no identifier outside the supplied list is added.

const MAX_SCAN_LINES = 500;
const ASSIGNMENT = /(^|[^A-Za-z0-9_$.])(?:(?:const|let|var|local|val|auto|final)\s+)?([A-Za-z_$][\w$]*)\s*(\+=|-=|\*=|\/=|%=|&&=|\|\|=|\?\?=|=)(?!=|>)/g;
const FOR_OF = /\bfor\s*\(\s*(?:(?:const|let|var)\s+)?(\[[^\]]*\]|\{[^}]*\}|[A-Za-z_$][\w$]*)\s+of\s+([^;)]+)/g;
const FOR_IN = /\bfor\s+(?:(?:const|let|var)\s+)?(\[[^\]]*\]|\{[^}]*\}|[A-Za-z_$][\w$]*(?:\s*,\s*[A-Za-z_$][\w$]*)*)\s+in\s+([^:;{]+)/g;
const UPDATE = /(?:\+\+|--)\s*([A-Za-z_$][\w$]*)|([A-Za-z_$][\w$]*)\s*(?:\+\+|--)/g;
const ARROW = /(?:\(([^()]*)\)|([A-Za-z_$][\w$]*))\s*=>/g;
const BLOCK_LOOP = /\b([A-Za-z_$][\w$]*(?:\s*\.\s*[A-Za-z_$][\w$!?]*)*)\s*\.\s*(each(?:_with_index|_with_object|_char|_byte|_line|_index|_key|_value)?|map|flat_map|select|filter|reject|reduce|inject|times|upto|downto|step|forEach|collect)\b[^\n]*?(?:\bdo\s*\|([^|]+)\||\{\s*\|([^|]+)\|)/g;
const SIGNATURE = /\b(?:function|def|fn)\s+[A-Za-z_$][\w$]*\s*\(([^)]*)\)/g;

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function pythonFStringPrefix(quote, offset, whole) {
  if (quote !== '"' && quote !== "'") return false;
  const before = whole.slice(0, offset);
  return /(?:^|[^A-Za-z0-9_])(?:[rR][fF]|[fF][rR]?)$/.test(before);
}

function maskSource(text) {
  return String(text ?? '').replace(
    /(["'\u0060])(?:\\.|(?!\1)[^\\\n])*\1?|\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*/g,
    (match, quote, offset, whole) => {
      const chars = match.split('').map(char => (char === '\n' ? '\n' : ' '));
      const pythonF = pythonFStringPrefix(quote, offset, whole);
      // Keep interpolation expressions visible while the literal text around
      // them stays masked: JS template literals, Ruby double quotes, and
      // Python f-strings.
      const marker = quote === '\u0060' ? ('$' + '{') : pythonF ? '{' : quote === '"' ? '#{' : null;
      if (marker) {
        let index = 0;
        while (index < match.length) {
          const start = match.indexOf(marker, index);
          if (start < 0) break;
          // Python f-strings escape literal braces as {{ and }}.
          if (pythonF && match[start + 1] === '{') { index = start + 2; continue; }
          if (pythonF && start > 0 && match[start - 1] === '{') { index = start + 1; continue; }
          let depth = 0;
          let cursor = pythonF ? start : start + 1;
          for (; cursor < match.length; cursor += 1) {
            if (match[cursor] === '{') depth += 1;
            else if (match[cursor] === '}') {
              depth -= 1;
              if (depth === 0) break;
            }
          }
          const expressionStart = pythonF ? start + 1 : start + 2;
          const expressionEnd = depth === 0 ? cursor : match.length;
          let copyEnd = expressionEnd;
          if (pythonF) {
            // Hide a format spec or conversion so {total:.2f} still reads total.
            let nested = 0;
            for (let at = expressionStart; at < expressionEnd; at += 1) {
              const char = match[at];
              if ('([{'.includes(char)) nested += 1;
              else if (')]}'.includes(char)) nested = Math.max(0, nested - 1);
              else if (nested === 0 && (char === ':' || char === '!')) { copyEnd = at; break; }
            }
          }
          for (let at = expressionStart; at < copyEnd; at += 1) chars[at] = match[at];
          index = depth === 0 ? cursor + 1 : match.length;
        }
      }
      return chars.join('');
    }
  );
}

function trackedNames(variables) {
  const order = [];
  const seen = new Set();
  for (const item of Array.isArray(variables) ? variables : []) {
    const name = typeof item === 'string' ? item : item?.name;
    if (typeof name !== 'string' || !name || seen.has(name)) continue;
    seen.add(name);
    order.push(name);
  }
  return order;
}

function identifierPattern(name) {
  return new RegExp('(^|[^A-Za-z0-9_$])' + escapeRegex(name) + '(?![A-Za-z0-9_$])', 'g');
}

function isMemberOrKey(text, start, end) {
  let before = start - 1;
  while (before >= 0 && /\s/.test(text[before])) before -= 1;
  if (before >= 0 && text[before] === '.') return true;
  let after = end;
  while (after < text.length && /\s/.test(text[after])) after += 1;
  if (after < text.length && text[after] === ':' && text[after + 1] !== ':') {
    if (before < 0 || text[before] === '{' || text[before] === ',') return true;
  }
  return false;
}

function trackedMatches(text, order) {
  const found = [];
  for (const name of order) {
    for (const match of text.matchAll(identifierPattern(name))) {
      const start = match.index + match[1].length;
      const end = start + name.length;
      if (isMemberOrKey(text, start, end)) continue;
      found.push({name, start, end});
    }
  }
  return found.sort((a, b) => a.start - b.start || b.name.length - a.name.length);
}

function splitTopLevel(text) {
  const parts = [];
  let depth = 0;
  let current = '';
  for (const char of String(text ?? '')) {
    if ('([{'.includes(char)) depth += 1;
    else if (')]}'.includes(char)) depth = Math.max(0, depth - 1);
    if (char === ',' && depth === 0) {
      parts.push(current);
      current = '';
    } else current += char;
  }
  parts.push(current);
  return parts;
}

function patternNames(raw) {
  const text = String(raw ?? '').trim();
  if (!text) return [];
  if (text.startsWith('{') && text.endsWith('}')) {
    const names = [];
    for (const part of splitTopLevel(text.slice(1, -1))) {
      const piece = part.trim();
      if (!piece) continue;
      const colon = piece.indexOf(':');
      const target = colon >= 0 ? piece.slice(colon + 1).trim() : piece;
      const name = (target.replace(/^\.\.\./, '').match(/^[A-Za-z_$][\w$]*/) || [])[0];
      if (name) names.push(name);
    }
    return names;
  }
  if (text.startsWith('[') && text.endsWith(']')) {
    return splitTopLevel(text.slice(1, -1))
      .map(part => (part.trim().replace(/^\.\.\./, '').match(/^[A-Za-z_$][\w$]*/) || [])[0])
      .filter(Boolean);
  }
  const name = (text.replace(/^\.\.\./, '').match(/^[A-Za-z_$][\w$]*/) || [])[0];
  return name ? [name] : [];
}

function bindingNames(raw) {
  const text = String(raw ?? '').trim();
  if (!text) return [];
  if (text.startsWith('{') || text.startsWith('[')) return patternNames(text);
  return splitTopLevel(text).flatMap(part => patternNames(part));
}

export function xrayBindingNames(raw) {
  return bindingNames(raw);
}

function extractParamNames(text) {
  const names = [];
  for (const raw of splitTopLevel(text)) {
    names.push(...bindingNames(raw.trim()));
  }
  return names;
}

/**
 * Analyze causal read/write flow for the tracked names in a source snippet.
 *
 * @param {string} source
 * @param {Array<{name:string}>} variables
 * @returns {{byName: Record<string, {writes:number[], reads:number[], sources:string[], dependents:string[]}>, edges: Array<{from:string, to:string, line:number, kind:string}>}}
 */
export function analyzeXrayFlow(source, variables) {
  const order = trackedNames(variables);
  const state = new Map(order.map(name => [name, {
    writes: new Set(),
    reads: new Set(),
    sources: [],
    dependents: []
  }]));
  const edges = [];
  const edgeKeys = new Set();
  if (!order.length) return {byName: {}, edges};

  const addEdge = (from, to, line, kind) => {
    if (from === to || !state.has(from) || !state.has(to)) return;
    const key = from + '\u0000' + to + '\u0000' + line + '\u0000' + kind;
    if (edgeKeys.has(key)) return;
    edgeKeys.add(key);
    edges.push({from, to, line, kind});
    const target = state.get(to);
    const origin = state.get(from);
    if (!target.sources.includes(from)) target.sources.push(from);
    if (!origin.dependents.includes(to)) origin.dependents.push(to);
  };
  const addReads = (text, line) => {
    for (const hit of trackedMatches(text, order)) state.get(hit.name).reads.add(line);
  };

  const maskedSource = maskSource(source);
  const lines = maskedSource.split('\n').slice(0, MAX_SCAN_LINES);
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const lineNumber = index + 1;
    if (!line.trim()) continue;
    const excluded = [];

    // Loop headers bind loop variables (including tuple and destructured
    // patterns) to tracked collection expressions.
    for (const matcher of [FOR_OF, FOR_IN]) {
      matcher.lastIndex = 0;
      for (const match of line.matchAll(matcher)) {
        const rawTarget = match[1];
        const collection = match[2].trim();
        const collectionHits = trackedMatches(collection, order);
        addReads(collection, lineNumber);
        const targetBase = match.index + match[0].indexOf(rawTarget);
        let searchFrom = 0;
        for (const target of bindingNames(rawTarget)) {
          if (!state.has(target)) continue;
          state.get(target).writes.add(lineNumber);
          for (const sourceHit of collectionHits) addEdge(sourceHit.name, target, lineNumber, 'loop');
          const relative = rawTarget.indexOf(target, searchFrom);
          const at = targetBase + (relative >= 0 ? relative : rawTarget.indexOf(target));
          if (at >= targetBase) {
            excluded.push([at, at + target.length]);
            if (relative >= 0) searchFrom = relative + target.length;
          }
        }
      }
    }
    BLOCK_LOOP.lastIndex = 0;
    for (const match of line.matchAll(BLOCK_LOOP)) {
      const receiver = match[1];
      const params = (match[3] || match[4] || '').split(',').map(part => (part.trim().match(/^[A-Za-z_$][\w$]*/) || [])[0]).filter(Boolean);
      addReads(receiver, lineNumber);
      const receiverHits = trackedMatches(receiver, order);
      const openPipe = match[0].indexOf('|');
      const closePipe = openPipe >= 0 ? match[0].indexOf('|', openPipe + 1) : -1;
      const listStart = match.index + openPipe + 1;
      const listEnd = match.index + closePipe;
      let cursor = listStart;
      for (const param of params) {
        if (!state.has(param)) continue;
        state.get(param).writes.add(lineNumber);
        for (const sourceHit of receiverHits) addEdge(sourceHit.name, param, lineNumber, 'loop');
        const at = closePipe > openPipe ? line.indexOf(param, cursor) : -1;
        if (at >= 0 && at < listEnd) {
          excluded.push([at, at + param.length]);
          cursor = at + param.length;
        }
      }
    }

    // Function and arrow parameters are definitions for tracked names, not
    // reads. Destructured parameters are unpacked the same way.
    SIGNATURE.lastIndex = 0;
    for (const match of line.matchAll(SIGNATURE)) {
      const paramsText = match[1];
      let cursor = 0;
      for (const param of extractParamNames(paramsText)) {
        if (!state.has(param)) continue;
        state.get(param).writes.add(lineNumber);
        const relative = paramsText.indexOf(param, cursor);
        if (relative >= 0) {
          const at = match.index + match[0].indexOf('(') + 1 + relative;
          excluded.push([at, at + param.length]);
          cursor = relative + param.length;
        }
      }
    }
    ARROW.lastIndex = 0;
    for (const match of line.matchAll(ARROW)) {
      const paramsText = match[1] ?? match[2] ?? '';
      const arrowAt = match.index + match[0].indexOf('=>');
      let cursor = match.index;
      for (const param of extractParamNames(paramsText)) {
        if (!state.has(param)) continue;
        state.get(param).writes.add(lineNumber);
        const at = line.indexOf(param, cursor);
        if (at >= 0 && at < arrowAt) {
          excluded.push([at, at + param.length]);
          cursor = at + param.length;
        }
      }
    }

    // Increment and decrement read and write the target.
    UPDATE.lastIndex = 0;
    for (const match of line.matchAll(UPDATE)) {
      const target = match[1] || match[2] || '';
      if (!state.has(target)) continue;
      const targetAt = match.index + match[0].lastIndexOf(target);
      if (isMemberOrKey(line, targetAt, targetAt + target.length)) continue;
      const afterTarget = line[targetAt + target.length] || '';
      if (afterTarget === '.') continue;
      state.get(target).writes.add(lineNumber);
      state.get(target).reads.add(lineNumber);
      excluded.push([targetAt, targetAt + target.length]);
    }

    // Assignments and compound updates: writes on the left, reads on the right.
    const assignments = [...line.matchAll(ASSIGNMENT)];
    for (let at = 0; at < assignments.length; at += 1) {
      const match = assignments[at];
      const target = match[2];
      const operator = match[3];
      const targetStart = match.index + match[1].length + match[0].slice(match[1].length).indexOf(target);
      const rhsStart = match.index + match[0].length;
      const rhsEnd = at + 1 < assignments.length ? assignments[at + 1].index : line.length;
      const rhs = line.slice(rhsStart, Math.max(rhsStart, rhsEnd));
      const rhsHits = trackedMatches(rhs, order)
        .map(hit => ({...hit, start: rhsStart + hit.start, end: rhsStart + hit.end}))
        .filter(hit => !excluded.some(([start, end]) => hit.start >= start && hit.start < end));
      const trackedTarget = state.has(target);
      if (trackedTarget) {
        state.get(target).writes.add(lineNumber);
        if (operator !== '=') state.get(target).reads.add(lineNumber);
        excluded.push([targetStart, targetStart + target.length]);
        for (const hit of rhsHits) {
          state.get(hit.name).reads.add(lineNumber);
          if (hit.name !== target) addEdge(hit.name, target, lineNumber, operator === '=' ? 'assign' : 'update');
        }
      } else {
        for (const hit of rhsHits) state.get(hit.name).reads.add(lineNumber);
      }
    }

    // Any remaining identifier occurrence is a read.
    for (const hit of trackedMatches(line, order)) {
      if (excluded.some(([start, end]) => hit.start >= start && hit.start < end)) continue;
      state.get(hit.name).reads.add(lineNumber);
    }
  }

  const sortNames = list => [...list].sort((a, b) => order.indexOf(a) - order.indexOf(b));
  const byName = {};
  for (const name of order) {
    const entry = state.get(name);
    byName[name] = {
      writes: [...entry.writes].sort((a, b) => a - b),
      reads: [...entry.reads].sort((a, b) => a - b),
      sources: sortNames(new Set(entry.sources)),
      dependents: sortNames(new Set(entry.dependents))
    };
  }
  edges.sort((a, b) => a.line - b.line
    || order.indexOf(a.from) - order.indexOf(b.from)
    || order.indexOf(a.to) - order.indexOf(b.to)
    || a.kind.localeCompare(b.kind));
  return {byName, edges};
}
