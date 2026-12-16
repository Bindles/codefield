import { copyText } from './clipboard.js';
import { indentUnit } from '../src/indent.js';
import { codeMask } from '../src/lexical.js';

// Lexical review hints. This module never executes the learner's code.
const TODO = /\b(TODO|FIXME|HACK|XXX)\b/i;
const FUNCTION = /\b(?:def|function|fn|func|fun|sub|proc|method)\s+[A-Za-z_]\w*/g;
const ARROW = /=>/g;
const LOOP = /\b(?:for|while|until|loop)\b|\.(?:each|times|upto|downto|map|select|filter|reduce|inject)\b/g;
const BRANCH = /\b(?:if|elsif|else|unless|case|when|switch|match)\b/g;
const RETURN = /\breturn\b/g;

function make(tag, text, cls) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}

function countMatches(source, pattern) {
  return source.match(pattern)?.length || 0;
}

function linePosition(source, line) {
  const lines = source.split('\n');
  const n = Math.max(1, Math.min(Number(line) || 1, lines.length));
  return lines.slice(0, n - 1).reduce((sum, item) => sum + item.length + 1, 0);
}

export function jumpToLine(editor, line) {
  if (!editor) return;
  const position = linePosition(editor.getValue(), line);
  editor.selectRange(position, position);
  editor.focus();
}

// A 4-space file can contain 2-space continuation lines. The most common
// indent width is a better depth unit than the smallest one.
function dominantIndentWidth(source, fallback) {
  const counts = new Map();
  for (const line of source.split('\n')) {
    const match = line.match(/^( +)\S/);
    if (match) counts.set(match[1].length, (counts.get(match[1].length) || 0) + 1);
  }
  let best = fallback;
  let bestCount = 0;
  for (const [width, count] of counts) {
    if (count > bestCount || (count === bestCount && width < best)) {
      best = width;
      bestCount = count;
    }
  }
  return best;
}

export function analyzeOverview(source, language, inferred = []) {
  const lines = source.split('\n');
  const total = lines.length;
  const mask = codeMask(source, language);
  const maskedSource = Array.from(source, (char, index) => mask[index] ? char : char === '\n' ? '\n' : ' ').join('');
  const unit = indentUnit(source);
  const unitSize = unit === '\t' ? 1 : dominantIndentWidth(source, unit.length);
  let codeLines = 0;
  let commentLines = 0;
  let blankLines = 0;
  let firstCodeLine = 0;
  let longest = { length: 0, line: 1, text: '' };
  let maxDepth = 0;
  let maxDepthLine = 1;
  const todos = [];
  const duplicates = [];
  const seen = new Map();
  let offset = 0;

  lines.forEach((line, index) => {
    const lineNumber = index + 1;
    const trimmed = line.trim();
    const lineMask = mask.subarray(offset, offset + line.length);
    const hasCode = lineMask.includes(1);
    const startsLikeCode = /^(?:["'`]|[\[({]|\d)/.test(trimmed);
    offset += line.length + 1;
    if (!trimmed) {
      blankLines++;
      return;
    }
    if (TODO.test(line)) todos.push({ line: lineNumber, text: trimmed });
    if (!hasCode && !startsLikeCode) {
      commentLines++;
      return;
    }
    codeLines++;
    if (!firstCodeLine) firstCodeLine = lineNumber;
    if (line.length > longest.length) longest = { length: line.length, line: lineNumber, text: trimmed };
    const indent = line.match(/^[ \t]*/)[0];
    const depth = indent.includes('\t')
      ? indent.split('\t').length - 1
      : Math.floor(indent.length / unitSize);
    if (depth > maxDepth) {
      maxDepth = depth;
      maxDepthLine = lineNumber;
    }
    if (trimmed.length >= 8) {
      if (seen.has(trimmed)) duplicates.push({ line: lineNumber, firstLine: seen.get(trimmed), text: trimmed });
      else seen.set(trimmed, lineNumber);
    }
  });

  const chars = lines.reduce((sum, line) => sum + line.length, 0);
  const averageLine = Math.round(chars / Math.max(1, total));
  const functions = countMatches(maskedSource, FUNCTION) + countMatches(maskedSource, ARROW);
  const loops = countMatches(maskedSource, LOOP);
  const branches = countMatches(maskedSource, BRANCH);
  const returns = countMatches(maskedSource, RETURN);
  const bindings = inferred.length;
  const types = new Map();
  for (const [, type] of inferred) types.set(type, (types.get(type) || 0) + 1);

  let score = 100;
  if (longest.length > 120) score -= 12;
  else if (longest.length > 100) score -= 8;
  else if (longest.length > 80) score -= 4;
  if (maxDepth >= 5) score -= 12;
  else if (maxDepth >= 4) score -= 8;
  else if (maxDepth >= 3) score -= 4;
  score -= Math.min(12, todos.length * 4);
  score -= Math.min(12, duplicates.length * 4);
  if (codeLines > 12 && commentLines === 0) score -= 8;
  if (averageLine > 80) score -= 6;
  else if (averageLine > 60) score -= 3;
  score = Math.max(0, Math.min(100, score));

  const grade = score >= 85
    ? { label: 'Clear', tone: 'good' }
    : score >= 70
      ? { label: 'Good', tone: 'good' }
      : score >= 50
        ? { label: 'Watch', tone: 'warn' }
        : { label: 'Needs attention', tone: 'bad' };

  const signals = [];
  if (longest.length > 100) {
    signals.push({
      tone: 'warn',
      title: 'Long line',
      detail: `Line ${longest.line} is ${longest.length} characters. Break it into smaller steps.`,
      line: longest.line,
      action: 'Go to line'
    });
  }
  if (maxDepth >= 4) {
    signals.push({
      tone: 'warn',
      title: 'Deep nesting',
      detail: `Line ${maxDepthLine} is ${maxDepth} levels deep. Extract a helper or return early.`,
      line: maxDepthLine,
      action: 'Go to line'
    });
  }
  if (todos.length) {
    signals.push({
      tone: 'info',
      title: 'Notes in code',
      detail: `${todos.length} TODO/FIXME note${todos.length === 1 ? '' : 's'} left.`,
      line: todos[0].line,
      action: 'Go to note'
    });
  }
  if (duplicates.length) {
    signals.push({
      tone: 'warn',
      title: 'Repeated lines',
      detail: `Line ${duplicates[0].line} repeats line ${duplicates[0].firstLine}.`,
      line: duplicates[0].line,
      action: 'Go to line'
    });
  }
  if (codeLines > 12 && commentLines === 0) {
    signals.push({
      tone: 'info',
      title: 'No comments',
      detail: 'Add one comment to explain the main step.',
      line: firstCodeLine || 1,
      action: 'Go to code'
    });
  }
  if (averageLine > 80) {
    signals.push({
      tone: 'info',
      title: 'Wide lines',
      detail: `Average line is ${averageLine} characters.`,
      line: longest.line,
      action: 'Go to line'
    });
  }
  if (!signals.length) {
    signals.push({
      tone: 'good',
      title: 'No obvious warnings',
      detail: 'The code is compact and readable. Keep it small.',
      line: 1,
      action: 'Go to top'
    });
  }

  return {
    language,
    lines: total,
    codeLines,
    commentLines,
    blankLines,
    commentRatio: commentLines / Math.max(1, total),
    chars,
    averageLine,
    longest,
    maxDepth,
    maxDepthLine,
    functions,
    loops,
    branches,
    returns,
    todos,
    duplicates,
    bindings,
    types,
    score,
    grade,
    signals
  };
}

function signalRow(signal, editor) {
  const row = make('div', undefined, 'io-signal');
  row.dataset.tone = signal.tone;
  const dot = make('span', undefined, 'io-signal-dot');
  const copy = make('div', undefined, 'io-signal-copy');
  copy.append(make('strong', signal.title), make('small', signal.detail));
  const action = make('button', signal.action || 'Go', undefined);
  action.type = 'button';
  action.onclick = () => jumpToLine(editor, signal.line);
  row.append(dot, copy, action);
  return row;
}

export function overviewDashboard({ editor, analysis, focus }) {
  const fragment = document.createDocumentFragment();
  const hero = make('section', undefined, 'io-hero');
  const ring = make('div', undefined, 'io-health');
  ring.style.background = `conic-gradient(#9fe9d1 0 ${analysis.score}%, #22343a ${analysis.score}% 100%)`;
  ring.setAttribute('role', 'img');
  ring.setAttribute('aria-label', `Code health ${analysis.score} out of 100`);
  const inner = make('span', String(analysis.score));
  inner.append(make('small', analysis.grade.label));
  ring.append(inner);

  const copy = make('div', undefined, 'io-hero-copy');
  copy.append(make('strong', `${analysis.grade.label} · ${analysis.score}/100`));
  copy.append(make('p', `${analysis.lines} lines · ${analysis.codeLines} code · ${analysis.commentLines} comments · ${analysis.bindings} bindings`));
  const bar = make('div', undefined, 'io-composition');
  const total = Math.max(1, analysis.lines);
  for (const [count, color] of [[analysis.codeLines, '#9fe9d1'], [analysis.commentLines, '#c9b8ff'], [analysis.blankLines, '#3a4a50']]) {
    const segment = make('i');
    segment.style.width = `${(count / total) * 100}%`;
    segment.style.background = color;
    bar.append(segment);
  }
  const legend = make('div', undefined, 'io-composition-legend');
  for (const [name, count, color] of [['Code', analysis.codeLines, '#9fe9d1'], ['Comments', analysis.commentLines, '#c9b8ff'], ['Blank', analysis.blankLines, '#3a4a50']]) {
    const item = make('span');
    const dot = make('b');
    dot.style.background = color;
    item.append(dot, `${name} ${count}`);
    legend.append(item);
  }
  copy.append(bar, legend);
  hero.append(ring, copy);
  fragment.append(hero);

  const stats = make('div', undefined, 'io-stats');
  const cards = [
    ['Lines', analysis.lines, 'total'],
    ['Code', analysis.codeLines, 'non-blank'],
    ['Comments', analysis.commentLines, `${Math.round(analysis.commentRatio * 100)}%`],
    ['Bindings', analysis.bindings, 'inferred'],
    ['Functions', analysis.functions, 'named + arrows'],
    ['Loops', analysis.loops, 'keywords + methods'],
    ['Branches', analysis.branches, 'if / case / match'],
    ['Returns', analysis.returns, 'return statements'],
    ['Max depth', analysis.maxDepth, `line ${analysis.maxDepthLine}`],
    ['Longest', analysis.longest.length, `line ${analysis.longest.line}`],
    ['Chars', analysis.chars, 'source characters']
  ];
  for (const [label, value, hint] of cards) {
    const card = make('div', undefined, 'io-stat');
    card.append(make('strong', String(value)), make('span', label), make('small', hint));
    stats.append(card);
  }
  fragment.append(stats);

  const section = make('section', undefined, 'io-section');
  const head = make('div', undefined, 'io-section-head');
  head.append(make('strong', 'Signals'), make('span', `${analysis.signals.length} found`));
  section.append(head);
  const list = make('div', undefined, 'io-signals');
  for (const signal of analysis.signals.slice(0, 3)) list.append(signalRow(signal, editor));
  section.append(list);
  fragment.append(section);

  if (focus) {
    const wrap = make('div', undefined, 'io-focus');
    wrap.append(focus);
    fragment.append(wrap);
  }

  if (analysis.types.size) {
    const bindings = make('section', undefined, 'io-section');
    const bindingHead = make('div', undefined, 'io-section-head');
    bindingHead.append(make('strong', 'Inferred types'), make('span', `${analysis.bindings} bindings`));
    bindings.append(bindingHead);
    const bars = make('div', undefined, 'io-bindings');
    const max = Math.max(...analysis.types.values());
    for (const [type, count] of analysis.types) {
      const row = make('div', undefined, 'io-binding');
      const bar = make('i');
      bar.style.width = `${(100 * count) / max}%`;
      row.append(make('span', type), bar, make('b', String(count)));
      bars.append(row);
    }
    bindings.append(bars);
    fragment.append(bindings);
  }

  fragment.append(make('p', 'Heuristic overview from source text. It does not execute the program.', 'io-note'));
  return fragment;
}

export function signalsView({ editor, analysis }) {
  const fragment = document.createDocumentFragment();
  const head = make('div', undefined, 'io-section-head');
  head.append(make('strong', 'All signals'), make('span', `${analysis.signals.length} found`));
  fragment.append(head);
  const list = make('div', undefined, 'io-signals');
  for (const signal of analysis.signals) list.append(signalRow(signal, editor));
  fragment.append(list);
  const copy = make('button', 'Copy summary', 'io-copy');
  copy.type = 'button';
  copy.onclick = async () => {
    if (await copyText(overviewSummary(analysis))) {
      copy.textContent = 'Copied';
      setTimeout(() => { copy.textContent = 'Copy summary'; }, 1200);
    } else {
      copy.textContent = 'Copy failed';
    }
  };
  fragment.append(copy);
  fragment.append(make('p', 'Signals are lexical hints, not errors. Use them as a short review checklist.', 'io-note'));
  return fragment;
}

export function overviewSummary(analysis) {
  const lineWord = analysis.lines === 1 ? 'line' : 'lines';
  const commentWord = analysis.commentLines === 1 ? 'comment' : 'comments';
  const signals = analysis.signals.map(signal => `${signal.title} (line ${signal.line})`).join('; ');
  return `Code insights: ${analysis.lines} ${lineWord}, ${analysis.codeLines} code, ${analysis.commentLines} ${commentWord}, ${analysis.blankLines} blank. ${analysis.bindings} bindings. Health ${analysis.score}/100 (${analysis.grade.label}). Signals: ${signals || 'none'}.`;
}
