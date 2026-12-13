// Deterministic reverse translation for the Algorithm Studio.
//
// The studio's base language is structured, integer-array pseudocode. This
// module recognizes the same constructs emitted by generateAlgorithm() (plus
// the conventional equivalents used by hand-written implementations) and
// rebuilds base code. It is intentionally a parser for a small, explicit
// subset: no model call, no network request, no guessed code.

import {parseAlgorithm} from './pseudocode.js';

export const translatableLanguages = ['javascript', 'python', 'ruby', 'rust', 'cpp', 'csharp', 'crystal', 'java'];
export const translatableLanguageNames = {
  javascript: 'JavaScript',
  python: 'Python',
  ruby: 'Ruby',
  rust: 'Rust',
  cpp: 'C++',
  csharp: 'C#',
  crystal: 'Crystal',
  java: 'Java'
};

const python = 'python';
const rubyFamily = new Set(['ruby', 'crystal']);
const braceLanguages = new Set(['javascript', 'rust', 'cpp', 'csharp', 'java']);

export function convertCodeToBase(source, language) {
  if(!translatableLanguages.includes(language)){
    const errors=['Select a supported source language.'];
    return {source:'',ast:{rows:[],errors},errors,warnings:[]};
  }
  const lang = language;
  const cleaned = stripComments(String(source ?? ''), lang);
  const events = python === lang ? pythonEvents(cleaned)
    : rubyFamily.has(lang) ? rubyEvents(cleaned, lang)
      : braceEvents(cleaned, lang);
  const built = eventsToBase(events, lang);
  if (built.errors.length) {
    return {source: built.source, ast: {rows: [], errors: built.errors}, errors: built.errors, warnings: []};
  }
  if (!built.source.trim()) {
    const errors = ['No implementation was found. Paste one function first.'];
    return {source: built.source, ast: {rows: [], errors}, errors, warnings: []};
  }
  const ast = parseAlgorithm(built.source);
  if (!ast.errors.length) return {source: built.source, ast, errors: [], warnings: []};
  const errors = ast.errors.map(error => {
    const match = /^Line (\d+) · (.+)$/.exec(error);
    if (!match) return error;
    const sourceLine = built.lineMap[Number(match[1]) - 1] || match[1];
    return 'Line ' + sourceLine + ' · ' + match[2];
  });
  return {source: built.source, ast, errors, warnings: []};
}

function stripComments(source, language) {
  const text = source.replace(/\r\n?/g, '\n');
  const hashComments = language === 'python' || rubyFamily.has(language);
  let result = '';
  let quote = '';
  let escaped = false;
  let block = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const next = text[index + 1];
    if (block) {
      if (char === '*' && next === '/') {
        block = false;
        index += 1;
      } else if (char === '\n') {
        result += '\n';
      }
      continue;
    }
    if (quote) {
      result += char;
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === quote) quote = '';
      continue;
    }
    if (char === '"' || char === "'" || (language === 'javascript' && char === '`')) {
      quote = char;
      result += char;
      continue;
    }
    if (char === '/' && next === '/') {
      while (index < text.length && text[index] !== '\n') index += 1;
      result += '\n';
      continue;
    }
    if (char === '/' && next === '*') {
      block = true;
      index += 1;
      continue;
    }
    if (hashComments && char === '#') {
      while (index < text.length && text[index] !== '\n') index += 1;
      result += '\n';
      continue;
    }
    result += char;
  }
  return result;
}

function braceEvents(source, language) {
  const events = [];
  const lines = source.split('\n');
  let pendingHeader = null;
  let pendingClose = null;

  function emitBody(body, line) {
    let text = String(body || '').trim();
    let closes = 0;
    let balance = 0;
    for (const char of text) {
      if (char === '{') balance += 1;
      else if (char === '}') balance -= 1;
    }
    while (text && balance < 0 && /}\s*;?$/.test(text)) {
      text = text.replace(/}\s*;?$/, '').trim();
      closes += 1;
      balance += 1;
    }
    for (const statement of text.split(';')) {
      if (statement.trim()) events.push({type: 'stmt', text: statement.trim(), line});
    }
    for (let index = 0; index < closes; index += 1) events.push({type: 'close', line});
  }

  function processElse(rest, line) {
    const brace = rest.indexOf('{');
    const head = (brace >= 0 ? rest.slice(0, brace) : rest).trim();
    const header = headerFor(head, language);
    if (!header || (header.kind !== 'else' && header.kind !== 'elseif')) {
      events.push({type: 'error', line, message: 'Expected ELSE after this block.'});
      return;
    }
    if (brace >= 0) {
      events.push({type: 'header', ...header, line});
      emitBody(rest.slice(brace + 1), line);
    } else {
      pendingHeader = {type: 'header', ...header, line};
    }
  }

  for (let index = 0; index < lines.length; index += 1) {
    let text = lines[index].trim();
    const line = index + 1;
    if (!text) continue;

    if (pendingClose) {
      if (/^else\b/i.test(text)) {
        pendingClose = null;
      } else {
        events.push({type: 'close', line: pendingClose.line});
        pendingClose = null;
      }
    }

    if (pendingHeader) {
      if (!text.startsWith('{')) {
        events.push({type: 'error', line: pendingHeader.line, message: 'Expected { after this ' + (pendingHeader.kind === 'function' ? 'function' : 'block') + '.'});
        pendingHeader = null;
        continue;
      }
      events.push(pendingHeader);
      pendingHeader = null;
      text = text.slice(1).trim();
      if (!text) continue;
    }

    if (text.startsWith('}')) {
      const rest = text.slice(1).trim();
      if (/^else\b/i.test(rest)) {
        processElse(rest, line);
        continue;
      }
      if (!rest || rest === ';') {
        pendingClose = {line};
        continue;
      }
      events.push({type: 'close', line});
      text = rest;
    }

    const brace = text.indexOf('{');
    const head = (brace >= 0 ? text.slice(0, brace) : text).trim();
    const header = headerFor(head, language);
    if (header) {
      if (brace >= 0) {
        events.push({type: 'header', ...header, line});
        emitBody(text.slice(brace + 1), line);
      } else {
        pendingHeader = {type: 'header', ...header, line};
      }
      continue;
    }

    if (brace >= 0) {
      // A brace inside a statement (an object/array literal) is not a block.
      emitBody(text, line);
      continue;
    }
    emitBody(text, line);
  }

  if (pendingClose) events.push({type: 'close', line: pendingClose.line});
  if (pendingHeader) events.push({type: 'error', line: pendingHeader.line, message: 'Expected { after this block.'});
  return events;
}

// PRINT is the one output statement the plan supports. Only simple values are
// read back, so a string literal still gives the usual expression error.
function printValue(text, language) {
  if (language === 'javascript') {
    const call = /^console\.log\s*\((.*)\)$/.exec(text);
    return call ? call[1].trim() : null;
  }
  if (language === 'python') {
    const call = /^print\s*\((.*)\)$/.exec(text);
    return call ? call[1].trim() : null;
  }
  if (rubyFamily.has(language)) {
    const call = /^(?:puts|p)\s*\((.*)\)$/.exec(text);
    if (call) return call[1].trim();
    const bare = /^(?:puts|p)\s+(.+)$/.exec(text);
    return bare ? bare[1].trim() : null;
  }
  if (language === 'cpp') {
    const line = /^std::cout\s*<<\s*(.+?)\s*<<\s*std::endl$/.exec(text);
    return line ? line[1].trim() : null;
  }
  if (language === 'java') {
    const call = /^System\.out\.println\s*\((.*)\)$/.exec(text);
    return call ? call[1].trim() : null;
  }
  if (language === 'csharp') {
    const call = /^Console\.WriteLine\s*\((.*)\)$/.exec(text);
    return call ? call[1].trim() : null;
  }
  if (language === 'rust') {
    const call = /^println!\s*\(\s*"\{:?\}"\s*,\s*(.*)\)$/.exec(text);
    return call ? call[1].trim() : null;
  }
  return null;
}

function headerFor(text, language) {
  const head = text.trim();
  if (/^else\s+if\b/i.test(head)) {
    return {kind: 'elseif', text: head.replace(/^else\s+if\s*/i, '').trim()};
  }
  if (/^else\b/i.test(head)) return {kind: 'else'};
  if (/^if\b/i.test(head)) return {kind: 'if', text: head.replace(/^if\s*/i, '').trim()};
  if (/^(?:for|foreach)\b/i.test(head)) return {kind: 'for', text: head};
  if (/^while\b/i.test(head)) return {kind: 'while', text: head};
  if (isFunctionHeader(head, language)) return {kind: 'function', text: head};
  return null;
}

function isFunctionHeader(text, language) {
  if (language === 'javascript') return /^function\s+[A-Za-z_]\w*\s*\([^)]*\)\s*$/.test(text);
  if (language === 'rust') return /^fn\s+[A-Za-z_]\w*\s*\([^)]*\)(?:\s*->\s*[^\{]+)?$/.test(text);
  return /^(?!return\b|if\b|for\b|foreach\b|while\b|else\b|switch\b|catch\b|try\b|do\b)([A-Za-z_][\w:<>,\[\]\s*&]*?)\s+[A-Za-z_]\w*\s*\([^)]*\)\s*$/.test(text);
}

function pythonEvents(source) {
  const events = [];
  const stack = [];
  const lines = source.split('\n');
  for (let index = 0; index < lines.length; index += 1) {
    const raw = lines[index].replace(/\t/g, '    ');
    const text = raw.trim();
    const line = index + 1;
    if (!text) continue;
    const indent = raw.length - raw.trimStart().length;
    const elseLine = /^(?:else|elif)\b/.test(text);
    while (stack.length) {
      const top = stack.at(-1);
      const closesForElse = elseLine && top.kind === 'if' && indent === top.headerIndent;
      if (closesForElse) break;
      if (indent <= top.headerIndent) {
        stack.pop();
        events.push({type: 'close', line});
      } else break;
    }
    if (/^elif\b/.test(text)) {
      const top = stack.at(-1);
      if (!top || top.kind !== 'if' || indent !== top.headerIndent) {
        events.push({type: 'error', line, message: 'ELIF must follow an IF at the same indentation.'});
      } else {
        events.push({type: 'header', kind: 'elseif', text: text.replace(/^elif\s*/i, '').replace(/:\s*$/, ''), line});
      }
      continue;
    }
    if (/^else\s*:?\s*$/.test(text)) {
      const top = stack.at(-1);
      if (!top || top.kind !== 'if' || indent !== top.headerIndent) {
        events.push({type: 'error', line, message: 'ELSE must follow an IF at the same indentation.'});
      } else {
        events.push({type: 'header', kind: 'else', line});
      }
      continue;
    }
    if (/^def\b/.test(text)) {
      events.push({type: 'header', kind: 'function', text: text.replace(/:\s*$/, ''), line});
      stack.push({kind: 'function', headerIndent: indent, line});
      continue;
    }
    if (/^if\b/.test(text)) {
      events.push({type: 'header', kind: 'if', text: text.replace(/^if\s*/i, '').replace(/:\s*$/, ''), line});
      stack.push({kind: 'if', headerIndent: indent, line});
      continue;
    }
    if (/^for\b/.test(text)) {
      events.push({type: 'header', kind: 'for', text: text.replace(/:\s*$/, ''), line});
      stack.push({kind: 'for', headerIndent: indent, line});
      continue;
    }
    if (/^while\b/.test(text)) {
      events.push({type: 'header', kind: 'while', text, line});
      continue;
    }
    events.push({type: 'stmt', text, line});
  }
  while (stack.length) {
    stack.pop();
    events.push({type: 'close', line: Math.max(1, lines.length)});
  }
  return events;
}

function rubyEvents(source, language) {
  const events = [];
  const lines = source.split('\n');
  for (let index = 0; index < lines.length; index += 1) {
    const text = lines[index].trim();
    const line = index + 1;
    if (!text) continue;
    if (/^end\b/i.test(text)) {
      events.push({type: 'close', line});
      continue;
    }
    if (/^elsif\b/i.test(text)) {
      events.push({type: 'header', kind: 'elseif', text: text.replace(/^elsif\s*/i, ''), line});
      continue;
    }
    if (/^else\b/i.test(text)) {
      events.push({type: 'header', kind: 'else', line});
      continue;
    }
    if (/^def\b/i.test(text)) {
      events.push({type: 'header', kind: 'function', text, line});
      continue;
    }
    if (/^if\b/i.test(text)) {
      events.push({type: 'header', kind: 'if', text: text.replace(/^if\s*/i, '').replace(/\s+then\s*$/i, ''), line});
      continue;
    }
    if (/\.each_with_index\s+do\b/i.test(text)) {
      events.push({type: 'header', kind: 'for', text, line});
      continue;
    }
    if (/\.each\s+do\b/i.test(text)) {
      events.push({type: 'header', kind: 'for', text, line});
      continue;
    }
    if (/^while\b/i.test(text)) {
      events.push({type: 'header', kind: 'while', text, line});
      continue;
    }
    events.push({type: 'stmt', text, line});
  }
  return events;
}

function eventsToBase(events, language) {
  const lines = [];
  const lineMap = [];
  const errors = [];
  const stack = [];
  const maps = new Set();
  let pendingLoop = null;
  let closedFunction = false;

  function fail(line, message) {
    errors.push('Line ' + line + ' · ' + message);
  }

  function add(depth, text, line) {
    lines.push('  '.repeat(depth) + text);
    lineMap.push(line);
  }

  function pushFunction(text, line) {
    if (stack.length) {
      fail(line, 'Only one top-level function is supported.');
      return;
    }
    if (closedFunction) {
      fail(line, 'Only one top-level function is supported.');
      return;
    }
    let signature;
    try {
      signature = parseFunctionHeader(text, language);
    } catch (error) {
      fail(line, error.message);
      return;
    }
    add(0, 'FUNCTION ' + signature.name + '(' + signature.params.join(', ') + ')', line);
    stack.push({kind: 'function', line});
  }

  function pushLoop(loop, line) {
    if (!stack.length) {
      fail(line, 'A loop must be inside the function.');
      return;
    }
    if (loop.kind === 'each') {
      add(stack.length, 'FOR EACH ' + loop.value + ' IN ' + loop.collection, line);
      stack.push({kind: 'for', line});
      return;
    }
    if (loop.needAlias) {
      pendingLoop = {...loop, line};
      return;
    }
    add(stack.length, 'FOR EACH ' + loop.value + ' AND ' + loop.index + ' IN ' + loop.collection, line);
    stack.push({kind: 'indexed', line, index: loop.index});
  }

  function consumeStatement(text, line) {
    if (pendingLoop) {
      const alias = parseLoopAlias(text);
      if (!alias || alias.collection !== pendingLoop.collection || alias.index !== pendingLoop.index) {
        fail(pendingLoop.line, 'Could not read the loop value declared inside this loop.');
        return;
      }
      add(stack.length, 'FOR EACH ' + alias.value + ' AND ' + pendingLoop.index + ' IN ' + pendingLoop.collection, pendingLoop.line);
      stack.push({kind: 'indexed', line: pendingLoop.line, index: pendingLoop.index});
      pendingLoop = null;
      return;
    }
    if (!stack.length) {
      fail(line, 'Statements must be inside the function.');
      return;
    }

    const cleaned = stripSemicolon(text);
    const mapCreated = simpleMapCreation(cleaned) || parseMapCreation(cleaned);
    if (mapCreated) {
      add(stack.length, 'CREATE empty map called ' + mapCreated, line);
      maps.add(mapCreated);
      return;
    }

    const printed = printValue(cleaned, language);
    if (printed !== null) {
      add(stack.length, 'PRINT ' + normalizeExpression(printed), line);
      return;
    }

    const stored = parseMapStore(cleaned);
    if (stored) {
      if (!maps.has(stored.map)) {
        fail(line, 'Array indexing is not supported by base code; create a map with CREATE empty map called ' + stored.map + '.');
        return;
      }
      add(stack.length, 'STORE ' + normalizeExpression(stored.key) + ' and ' + normalizeExpression(stored.value) + ' IN ' + stored.map, line);
      return;
    }

    if (/^return\b/i.test(cleaned)) {
      const value = cleaned.replace(/^return\b/i, '').trim();
      if (!value) {
        fail(line, 'A return needs a value.');
        return;
      }
      if (isEmptyReturn(value)) {
        add(stack.length, 'RETURN empty result', line);
        return;
      }
      const pair = parsePairReturn(value, activeLoopIndex(stack), maps);
      if (pair?.error) {
        fail(line, pair.error);
        return;
      }
      if (pair?.matched) {
        add(stack.length, 'RETURN matching index, current index', line);
        return;
      }
      add(stack.length, 'RETURN ' + normalizeExpression(value), line);
      return;
    }

    let assignment = cleaned;
    const compound = /^([A-Za-z_]\w*)\s*([+\-*/%])=\s*(.+)$/.exec(assignment);
    if (compound) assignment = compound[1] + ' = ' + compound[1] + ' ' + compound[2] + ' ' + compound[3];
    assignment = stripDeclaration(assignment);
    const set = /^([A-Za-z_]\w*)\s*=\s*(.+)$/.exec(assignment);
    if (set) {
      add(stack.length, 'SET ' + set[1] + ' = ' + normalizeExpression(set[2]), line);
      return;
    }
    fail(line, 'Unsupported statement. Base code supports assignments, maps, loops, conditions and returns over integer arrays.');
  }

  for (const event of events) {
    if (errors.length) break;
    if (event.type === 'error') {
      fail(event.line, event.message);
      break;
    }
    if (event.type === 'header') {
      if (pendingLoop) {
        fail(pendingLoop.line, 'Could not read the loop value declared inside this loop.');
        break;
      }
      if (event.kind === 'function') {
        pushFunction(event.text, event.line);
        continue;
      }
      if (!stack.length) {
        fail(event.line, 'Start with one FUNCTION declaration.');
        break;
      }
      if (event.kind === 'if' || event.kind === 'elseif') {
        const contains = parseMapContains(event.text);
        const depth = event.kind === 'elseif' ? Math.max(0, stack.length - 1) : stack.length;
        if (contains) {
          if (!maps.has(contains.map)) {
            fail(event.line, 'Unknown map ' + contains.map + '.');
            break;
          }
          add(depth, (event.kind === 'elseif' ? 'ELSE IF ' : 'IF ') + contains.map + ' contains ' + normalizeExpression(contains.key), event.line);
        } else {
          add(depth, (event.kind === 'elseif' ? 'ELSE IF ' : 'IF ') + normalizeExpression(event.text), event.line);
        }
        if (event.kind === 'if') stack.push({kind: 'if', line: event.line});
        else if (stack.at(-1)?.kind !== 'if') {
          fail(event.line, 'ELSE IF must follow IF.');
          break;
        }
        continue;
      }
      if (event.kind === 'else') {
        if (stack.at(-1)?.kind !== 'if') {
          fail(event.line, 'ELSE must follow IF.');
          break;
        }
        add(stack.length - 1, 'ELSE', event.line);
        continue;
      }
      if (event.kind === 'for') {
        const loop = parseLoopHeader(event.text, language);
        if (!loop) {
          fail(event.line, 'Unsupported loop. Base code supports FOR EACH loops and indexed loops over one array.');
          break;
        }
        pushLoop(loop, event.line);
        continue;
      }
      if (event.kind === 'while') {
        fail(event.line, 'While loops are not supported by base code yet.');
        break;
      }
      fail(event.line, 'Unsupported block.');
      continue;
    }
    if (event.type === 'close') {
      if (pendingLoop) {
        fail(pendingLoop.line, 'Could not read the loop value declared inside this loop.');
        break;
      }
      if (!stack.length) {
        fail(event.line, 'Unexpected END.');
        break;
      }
      const block = stack.pop();
      add(stack.length, block.kind === 'function' ? 'END FUNCTION' : block.kind === 'if' ? 'END IF' : 'END FOR', event.line);
      if (block.kind === 'function') closedFunction = true;
      continue;
    }
    if (event.type === 'stmt') {
      if (!stack.length && isPrelude(event.text)) continue;
      consumeStatement(event.text, event.line);
    }
  }

  if (!errors.length && pendingLoop) fail(pendingLoop.line, 'Could not read the loop value declared inside this loop.');
  if (!errors.length && stack.length) fail(stack.at(-1).line, 'Missing END for this block.');
  return {source: lines.join('\n'), lineMap, errors};
}

function isPrelude(text) {
  return /^#\s*include\b/.test(text)
    || /^using\s+(?:namespace\b|static\b|[A-Z][\w.]*\s*;|[\w:<>]+\s*;)/.test(text)
    || /^use\s+[\w:]+/.test(text)
    || /^import\s+/.test(text)
    || /^from\s+\w+\s+import\b/.test(text)
    || /^package\s+[\w.]+\s*;?$/.test(text)
    || /^require(?:_relative)?\s+/.test(text);
}

function parseFunctionHeader(text, language) {
  let match;
  if (language === 'javascript') match = /^function\s+([A-Za-z_]\w*)\s*\(/.exec(text);
  else if (language === 'rust') match = /^fn\s+([A-Za-z_]\w*)\s*\(/.exec(text);
  else if (language === 'python' || rubyFamily.has(language)) match = /^def\s+([A-Za-z_]\w*)\s*\(/.exec(text);
  else {
    const all = [...text.matchAll(/([A-Za-z_]\w*)\s*\(/g)];
    match = all.at(-1);
  }
  if (!match) throw Error('Could not read the function signature.');
  const open = text.indexOf('(', match.index + match[0].length - 1);
  const close = matchingParen(text, open);
  if (close < 0) throw Error('The function signature has an unclosed parenthesis.');
  const params = splitParams(text.slice(open + 1, close)).map(paramName).filter(Boolean);
  if (!params.length) throw Error('Base code needs at least one array parameter.');
  if (params.length > 2) throw Error('Base code supports at most two parameters.');
  return {name: match[1], params};
}

function matchingParen(text, open) {
  let depth = 0;
  for (let index = open; index < text.length; index += 1) {
    if (text[index] === '(') depth += 1;
    else if (text[index] === ')') {
      depth -= 1;
      if (!depth) return index;
    }
  }
  return -1;
}

function splitParams(text) {
  const parts = [];
  let depth = 0;
  let angle = 0;
  let quote = '';
  let start = 0;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quote) {
      if (char === '\\') index += 1;
      else if (char === quote) quote = '';
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }
    if (char === '(' || char === '[' || char === '{') depth += 1;
    else if (char === ')' || char === ']' || char === '}') depth -= 1;
    else if (char === '<') angle += 1;
    else if (char === '>' && angle) angle -= 1;
    else if (char === ',' && depth === 0 && angle === 0) {
      parts.push(text.slice(start, index).trim());
      start = index + 1;
    }
  }
  parts.push(text.slice(start).trim());
  return parts.filter(Boolean);
}

function paramName(parameter) {
  let value = parameter.trim().replace(/=.*$/, '').trim();
  const colon = value.indexOf(':');
  if (colon >= 0 && value[colon + 1] !== ':' && value[colon - 1] !== ':') value = value.slice(0, colon).trim();
  value = value.replace(/\[\s*\]/g, ' ').replace(/[&*]/g, ' ');
  const names = value.match(/[A-Za-z_]\w*/g) || [];
  return names.at(-1) || '';
}

function parseLoopHeader(text, language) {
  const raw = stripSemicolon(text).trim();
  let match;
  match = /^for\s*\(\s*(?:const|let|var)\s*\[\s*([A-Za-z_]\w*)\s*,\s*([A-Za-z_]\w*)\s*\]\s+of\s+([A-Za-z_]\w*)\.entries\(\)\s*\)\s*$/.exec(raw);
  if (match) return {kind: 'indexed', index: match[1], value: match[2], collection: match[3]};

  match = /^for\s+([A-Za-z_]\w*)\s*,\s*([A-Za-z_]\w*)\s+in\s+enumerate\(\s*([A-Za-z_]\w*)\s*\)\s*:?$/.exec(raw);
  if (match) return {kind: 'indexed', index: match[1], value: match[2], collection: match[3]};

  match = /^([A-Za-z_]\w*)\.each_with_index\s+do\s+\|([A-Za-z_]\w*)\s*,\s*([A-Za-z_]\w*)\|$/.exec(raw);
  if (match) return {kind: 'indexed', collection: match[1], value: match[2], index: match[3]};

  match = /^for\s*\(\s*([A-Za-z_]\w*)\s*,\s*&?\s*([A-Za-z_]\w*)\s*\)\s+in\s+([A-Za-z_]\w*)\.iter\(\)\.enumerate\(\)$/.exec(raw);
  if (match) return {kind: 'indexed', index: match[1], value: match[2], collection: match[3]};

  match = /^for\s*\(\s*(?:const|let|var)\s+([A-Za-z_]\w*)\s+of\s+([A-Za-z_]\w*)\s*\)$/.exec(raw);
  if (match) return {kind: 'each', value: match[1], collection: match[2]};

  const inside = /^for\s*\((.*)\)$/.exec(raw);
  if (inside) {
    match = /^(?:int|let|var|auto|size_t)?\s*([A-Za-z_]\w*)\s*=\s*0\s*;\s*\1\s*<\s*([A-Za-z_]\w*)(?:\.[A-Za-z_]\w*(?:\(\))?)?\s*;\s*(?:\+\+\s*\1|\1\s*\+\+)\s*$/.exec(inside[1].trim());
    if (match) return {kind: 'indexed', index: match[1], collection: match[2], needAlias: true};
    match = /^(?:int|let|var|auto|const\s+int|final)\s+([A-Za-z_]\w*)\s*:\s*([A-Za-z_]\w*)$/.exec(inside[1].trim());
    if (match) return {kind: 'each', value: match[1], collection: match[2]};
    return null;
  }

  match = /^foreach\s*\(\s*(?:int|var|auto|let|final)\s+([A-Za-z_]\w*)\s+in\s+([A-Za-z_]\w*)\s*\)$/.exec(raw);
  if (match) return {kind: 'each', value: match[1], collection: match[2]};

  match = /^([A-Za-z_]\w*)\.each\s+do\s+\|([A-Za-z_]\w*)\|$/.exec(raw);
  if (match) return {kind: 'each', collection: match[1], value: match[2]};

  match = /^for\s+([A-Za-z_]\w*)\s+in\s+([A-Za-z_]\w*)\s*:?$/.exec(raw);
  if (match) return {kind: 'each', value: match[1], collection: match[2]};

  match = /^for\s*\(\s*(?:const|let|var)\s+([A-Za-z_]\w*)\s+of\s+([A-Za-z_]\w*)\s*\)$/.exec(raw);
  if (match) return {kind: 'each', value: match[1], collection: match[2]};

  match = /^for\s+&?([A-Za-z_]\w*)\s+in\s+&?([A-Za-z_]\w*)$/.exec(raw);
  if (match) return {kind: 'each', value: match[1], collection: match[2]};

  return null;
}

function parseLoopAlias(text) {
  const match = /^(?:int|let|const|var|auto|final)?\s*([A-Za-z_]\w*)\s*=\s*([A-Za-z_]\w*)\s*\[\s*([A-Za-z_]\w*)\s*\]$/.exec(stripSemicolon(text));
  return match ? {value: match[1], collection: match[2], index: match[3]} : null;
}

function simpleMapCreation(text) {
  let match = /^(?:(?:const|let|var|final|static|auto)\s+)?([A-Za-z_]\w*)\s*=\s*new\s+Map\s*\(\s*\)$/.exec(text);
  if (match) return match[1];
  match = /^(?:(?:const|let|var|final|static|auto)\s+)?([A-Za-z_]\w*)\s*=\s*new\s+.*(?:HashMap|Dictionary|Map)\b.*\(\s*\)$/.exec(text);
  if (match) return match[1];
  return null;
}

function parseMapCreation(text) {
  const declaration = '(?:(?:const|let|var|final|static|auto)\s+)?';
  let match = new RegExp('^' + declaration + '([A-Za-z_]\\w*)\\s*=\\s*\\{\\s*\\}(?:\\s+of\\s+.+)?$').exec(text);
  if (match) return match[1];
  match = new RegExp('^' + declaration + '([A-Za-z_]\\w*)\\s*=\\s*new\\s+Map\\s*\\(\\s*\\)$').exec(text);
  if (match) return match[1];
  match = new RegExp('^' + declaration + '([A-Za-z_]\\w*)\\s*=\\s*new\\s+.*(?:HashMap|Dictionary|Map)\\b.*\\(\\s*\\)$').exec(text);
  if (match) return match[1];
  match = /^(?:let\s+)?(?:mut\s+)?([A-Za-z_]\w*)\s*=\s*.*(?:HashMap|Dictionary)::new\(\)$/.exec(text);
  if (match) return match[1];
  match = /^(?:std::)?(?:unordered_)?map\s*<.*>\s+([A-Za-z_]\w*)$/i.exec(text);
  if (match) return match[1];
  match = /^(?:std::)?unordered_map\s*<.*>\s+([A-Za-z_]\w*)$/i.exec(text);
  if (match) return match[1];
  match = /^(?:HashMap|Dictionary)\s*<.*>\s+([A-Za-z_]\w*)(?:\s*=.*)?$/.exec(text);
  if (match) return match[1];
  return null;
}

function parseMapContains(text) {
  let value = stripOuter(stripSemicolon(text));
  let match = /^([A-Za-z_]\w*)\s*\.\s*(?:has_key\?|key\?|has|contains_key|ContainsKey|containsKey|count)\s*\(\s*(.+?)\s*\)$/.exec(value);
  if (match) return {map: match[1], key: match[2].replace(/^&/, '')};
  match = /^(.+?)\s+in\s+([A-Za-z_]\w*)$/.exec(value);
  if (match) return {map: match[2], key: match[1]};
  return null;
}

function parseMapStore(text) {
  let match = /^([A-Za-z_]\w*)\s*\[\s*(.+?)\s*\]\s*=\s*(.+)$/.exec(text);
  if (match) return {map: match[1], key: match[2], value: match[3]};
  match = /^([A-Za-z_]\w*)\s*\.\s*(?:insert|set|put)\s*\(\s*(.*?)\s*\)$/.exec(text);
  if (!match) return null;
  const args = splitTopLevel(match[2]);
  if (args.length !== 2) return null;
  return {map: match[1], key: args[0], value: args[1]};
}

function isEmptyReturn(value) {
  return /^(?:\[\s*\]|\{\s*\}|new\s+int\s*\[\s*\]\s*\{\s*\}|vec!\s*\[\s*\]|\[\s*\]\s+of\s+\w+)$/.test(stripOuter(value.trim()));
}

function activeLoopIndex(stack) {
  for (let index = stack.length - 1; index >= 0; index -= 1) {
    if (stack[index].kind === 'indexed') return stack[index].index;
  }
  return null;
}

function parsePairReturn(value, expectedIndex, maps) {
  let text = stripOuter(value.trim().replace(/;$/, ''));
  if (/^new\s+int\s*\[\s*\]\s*\{/.test(text)) text = text.replace(/^new\s+int\s*\[\s*\]\s*\{/, '').replace(/\}$/, '');
  else if (/^vec!\s*\[/.test(text)) text = text.replace(/^vec!\s*\[/, '').replace(/\]$/, '');
  else if (text.startsWith('[') && text.endsWith(']')) text = text.slice(1, -1);
  else if (text.startsWith('{') && text.endsWith('}')) text = text.slice(1, -1);
  else if (!text.includes(',')) return null;
  const parts = splitTopLevel(text);
  if (parts.length !== 2) return null;
  const cleaned = parts.map(part => stripOuter(part.replace(/\s+as\s+\w+/g, '').trim()));
  const lookup = cleaned.map(part => {
    const bracket = /^([A-Za-z_]\w*)\s*\[\s*.+?\s*\]$/.exec(part);
    if (bracket) return maps.has(bracket[1]);
    const getter = /^([A-Za-z_]\w*)\s*\.\s*get\s*\(.+?\)$/.exec(part);
    return Boolean(getter && maps.has(getter[1]));
  });
  if (!lookup[0] && !lookup[1]) return null;
  if (!lookup[0]) return {error: 'A two-value map return must put the map lookup first, before the loop index.'};
  if (!expectedIndex) return {error: 'A two-value map return needs an active indexed loop so the second value can be its index.'};
  if (!/^[A-Za-z_]\w*$/.test(cleaned[1]) || cleaned[1] !== expectedIndex) {
    return {error: 'The second value of a two-value map return must be the active loop index (' + expectedIndex + ').'};
  }
  return {matched: true};
}

function splitTopLevel(text) {
  const parts = [];
  let depth = 0;
  let angle = 0;
  let quote = '';
  let start = 0;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quote) {
      if (char === '\\') index += 1;
      else if (char === quote) quote = '';
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }
    if (char === '(' || char === '[' || char === '{') depth += 1;
    else if (char === ')' || char === ']' || char === '}') depth -= 1;
    else if (char === '<') angle += 1;
    else if (char === '>' && angle) angle -= 1;
    else if (char === ',' && depth === 0 && angle === 0) {
      parts.push(text.slice(start, index).trim());
      start = index + 1;
    }
  }
  parts.push(text.slice(start).trim());
  return parts.filter(Boolean);
}

function stripDeclaration(text) {
  let value = text.trim();
  let previous;
  do {
    previous = value;
    value = value.replace(/^(?:const|let|var|final|static|readonly|public|private|protected|mut|ref)\s+/i, '');
    value = value.replace(/^(?:int|long|short|double|float|bool|boolean|char|string|String|auto|var|size_t|u?int\d*|i32|i64|usize)\s+/i, '');
  } while (value !== previous);
  return value.replace(/^([A-Za-z_]\w*)\s*:\s*[^=]+=/,'$1 =').trim();
}

function stripSemicolon(text) {
  return String(text ?? '').trim().replace(/;$/, '').trim();
}

function normalizeExpression(text) {
  let value = stripOuter(String(text ?? '').trim().replace(/;$/, ''));
  value = value.replace(/\s+as\s+\w+/g, '');
  value = value.replace(/===/g, '==').replace(/!==/g, '!=');
  value = value.replace(/&(?=[A-Za-z_])/g, '');
  return value.trim();
}

function stripOuter(text) {
  let value = text.trim();
  while (value.startsWith('(') && value.endsWith(')')) {
    let depth = 0;
    let closesAtEnd = true;
    for (let index = 0; index < value.length; index += 1) {
      if (value[index] === '(') depth += 1;
      else if (value[index] === ')') depth -= 1;
      if (depth === 0 && index < value.length - 1) {
        closesAtEnd = false;
        break;
      }
    }
    if (!closesAtEnd) break;
    value = value.slice(1, -1).trim();
  }
  return value;
}
