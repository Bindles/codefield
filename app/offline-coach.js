// A free, deterministic coach for the moments when no model is connected.
//
// This is deliberately not a tiny language model. It reads the same bounded
// workspace context the hosted coach receives, reuses Codefield's strict
// analyzer and diagnostic parser, and returns evidence-based guidance. It
// never claims that code ran and it never sends source anywhere.

import {analyzeCode} from '../src/smart-errors.js';
import {debugReport, languageLabel} from './debug-ladder.js';
import {contextObject, offlineKnowledgeReply, resetOfflineSession} from './offline-knowledge.js';
import {glossaryAnswer} from './offline-glossary.js';
import {coachLadderBrief} from './coach-ladder.js';

export const OFFLINE_PROVIDER = Object.freeze({
  id: 'offline',
  label: 'Offline coach (free)',
  kind: 'offline',
  baseUrl: '',
  note: 'Runs in this browser. No API key and no model server.'
});

const MAX_REPLY = 5600;
const MAX_EVIDENCE = 700;

const clean = value => String(value ?? '').replace(/\r\n?/g, '\n').trim();
const clip = (value, limit = 140) => {
  const text = clean(value);
  return text.length <= limit ? text : text.slice(0, limit - 1) + '…';
};

function parseObject(value) {
  if (value && typeof value === 'object') return value;
  if (typeof value !== 'string') return null;
  const text = value.trim();
  if (!text.startsWith('{')) return null;
  try {
    const parsed = JSON.parse(text);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function codeOf(context, includeCode) {
  if (!includeCode) return '';
  return clean(context.selection || context.code || '');
}

function resultOf(context) {
  return context.lastRun?.result || context.lastRun || {};
}

function failureOf(context, includeCode = true) {
  const contextOutput = parseObject(context.output);
  const last = resultOf(context);
  const outputText = typeof context.output === 'string' ? context.output : '';
  const rows = Array.isArray(last.results) ? last.results
    : Array.isArray(contextOutput?.results) ? contextOutput.results
      : [];
  const failedResult = rows.find(row => row && (row.passed === false || row.ok === false)) || null;
  const rowError = failedResult
    ? clean(failedResult.error || `Expected ${clip(JSON.stringify(failedResult.expected), 160)}, got ${clip(JSON.stringify(failedResult.actual), 160)}.`)
    : '';
  const candidates = [
    last.error,
    last.stderr,
    context.error,
    context.stderr,
    contextOutput?.error,
    contextOutput?.loadError,
    contextOutput?.stderr,
    rowError,
    outputText
  ];
  let error = candidates.find(value => typeof value === 'string' && value.trim()) || '';
  const errorInfo = last.errorInfo || context.errorInfo || contextOutput?.errorInfo || failedResult?.errorInfo;
  const diagnostics = last.diagnostics || context.diagnostics || contextOutput?.diagnostics;
  if (!error && errorInfo?.message) error = errorInfo.message;
  const text = clean(error || outputText || rowError);
  const looksLikeError = last.ok === false
    || Boolean(failedResult || errorInfo || diagnostics?.length)
    || /Traceback|(?:^|\n)\s*(?:[A-Za-z_$][\w$.]*(?:Error|Exception)|panic:)|(?:^|\n)\s*error(?:\[[A-Z]\d+\])?:|undefined:|cannot find|does not exist|compilation failed|failed to compile|build failed|syntax error/i.test(text);
  if (!looksLikeError) return null;
  if (!text && !failedResult && !diagnostics?.length && !errorInfo) return null;
  const language = clean(context.language || last.language || '');
  const hasToolEvidence = Boolean(errorInfo || diagnostics?.length
    || last.error || last.stderr || context.error || context.stderr
    || contextOutput?.error || contextOutput?.loadError || contextOutput?.stderr);
  let report = null;
  if (failedResult && !hasToolEvidence) {
    const expected = clip(JSON.stringify(failedResult.expected), 160);
    const actual = clip(JSON.stringify(failedResult.actual), 160);
    report = {
      code: 'CF-TEST',
      title: 'Example output does not match',
      message: `${failedResult.input ? `The example ${clip(failedResult.input, 100)} ` : 'The example '}expected ${expected} but received ${actual}.${failedResult.error ? ` ${clip(failedResult.error, 200)}` : ''}`,
      line: Number.isInteger(failedResult.line) ? failedResult.line : null,
      column: Number.isInteger(failedResult.column) ? failedResult.column : null,
      help: ['Compare the expected and actual values for this input. Find the first value that differs, change one line, then run the same example again.'],
      ask: 'Which value is already different before the return?'
    };
  } else {
    try {
      report = debugReport({
        error: text,
        code: codeOf(context, includeCode),
        language,
        phase: /error\[|compiler|compil|build|syntax|expected .* before|CS\d{4}/i.test(text) ? 'compile' : 'run',
        diagnostics,
        errorInfo
      });
    } catch {}
  }
  return {report, text, last, result: failedResult, output: contextOutput || {}};
}

function structureOf(code, language) {
  const rows = code.split('\n').map((text, index) => ({number: index + 1, text}));
  const active = rows.filter(row => {
    const text = row.text.trim();
    return text && !/^(?:\/\/|#|\/\*|\*|--|;)/.test(text) && !/^[{}()[\],;]+$/.test(text);
  });
  const lines = rows.map(row => row.text);
  const functionNames = [];
  const functionPatterns = [
    /\bfunction\s+([A-Za-z_$][\w$]*)\s*\(/,
    /^\s*(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>/,
    /^\s*def\s+([A-Za-z_]\w*)\s*[(!]/,
    /^\s*fn\s+([A-Za-z_]\w*)\s*\(/,
    /^\s*func\s+([A-Za-z_]\w*)\s*\(/,
    /^\s*fun\s+([A-Za-z_]\w*)\s*\(/,
    /^\s*(?:pub\s+)?(?:async\s+)?(?:public|private|protected|static|final|override|suspend|inline|virtual|internal|extern|const)?\s*(?:[\w<>[\],.?]+\s+)+([A-Za-z_]\w*)\s*\([^;]*\)\s*(?:\{|$)/
  ];
  for (const line of lines) {
    for (const pattern of functionPatterns) {
      const match = pattern.exec(line);
      if (match?.[1] && !['if', 'for', 'while', 'switch', 'catch', 'function', 'return', 'new'].includes(match[1])) {
        if (!functionNames.includes(match[1])) functionNames.push(match[1]);
        break;
      }
    }
  }
  const classes = [...new Set(lines.flatMap(line => {
    const match = /^\s*(?:pub\s+)?(?:class|struct|impl|interface|enum|object)\s+([A-Za-z_]\w*)/.exec(line);
    return match ? [match[1]] : [];
  }))];
  const loops = active.filter(row => /^\s*(?:for|while|until|loop)\b|\.(?:each|map|filter|forEach|times)\b/.test(row.text));
  const branches = active.filter(row => /^\s*(?:if|else if|elif|unless|switch|case|when|match)\b/.test(row.text));
  const returns = active.filter(row => /^\s*return\b/.test(row.text));
  const prints = active.filter(row => /\b(?:console\.log|print|puts|println!|System\.out|fmt\.Print|printf|IO\.inspect)\b/.test(row.text));
  return {rows, active, functionNames, classes, loops, branches, returns, prints, language};
}

function describeRow(row) {
  const text = row.text.trim();
  if (/^\s*(?:(?:pub|export|async|static|public|private|protected)\s+)*(?:function|def|fn|func|fun|class|struct|impl)\b/.test(text)) return 'defines a callable unit.';
  if (/^\s*(?:for|while|until|loop)\b/.test(text)) return 'starts a loop.';
  if (/\.(?:each|map|filter|forEach)\b/.test(text)) return 'walks a collection.';
  if (/^\s*(?:if|else if|elif|unless|switch|case|when|match)\b/.test(text)) return 'branches on a condition.';
  if (/^\s*return\b/.test(text)) return 'returns a value to the caller.';
  if (/\b(?:console\.log|print|puts|println!|System\.out|fmt\.Print|printf|IO\.inspect)\b/.test(text)) return 'prints a value.';
  if (/^\s*(?:let|const|var|int|float|double|bool|val|my|string|char|auto)\b|^\s*[A-Za-z_]\w*\s*(?:=|\+=|-=|\*=|\/=|:=)/.test(text)) return 'stores or updates a value.';
  if (/[({[]\s*$/.test(text)) return 'opens a block or collection.';
  return 'works with the value on this line.';
}

function findingsText(findings) {
  return findings.slice(0, 4).map(finding => {
    const where = finding.line ? `line ${finding.line}` : 'the marked place';
    const fix = finding.fix ? ` — ${clip(finding.fix, 180)}` : '';
    return `- **${finding.code || 'Strict note'} · ${where}:** ${clip(finding.title || finding.message, 180)}${fix}`;
  }).join('\n');
}

function evidenceLine(failure) {
  const report = failure?.report;
  if (!report) return '';
  if (failure.result) {
    const expected = clip(JSON.stringify(failure.result.expected), 120);
    const actual = clip(JSON.stringify(failure.result.actual), 120);
    return `**Failing example${failure.result.input ? ` (${clip(failure.result.input, 90)})` : ''}:** expected ${expected}, got ${actual}.`;
  }
  const where = report.line ? `line ${report.line}${report.column ? `:${report.column}` : ''}` : 'no source line was reported';
  return `**${report.code || 'Diagnostic'} · ${where}:** ${clip(report.message || report.title, MAX_EVIDENCE)}`;
}

function failureLocation(failure) {
  const report = failure?.report;
  if (!report?.line) return '';
  return `line ${report.line}${report.column ? `, column ${report.column}` : ''}`;
}

function nextEvidence(context, failure) {
  if (failure?.result) return `Re-run the failing example and compare the value at the first point where it diverges from **${clip(JSON.stringify(failure.result.expected), 80)}**. Change one line, then run it again.`;
  if (failure?.report?.help?.length) return clip(failure.report.help[0], MAX_EVIDENCE);
  if (failure?.report?.ask) return clip(failure.report.ask, MAX_EVIDENCE);
  return 'Run the smallest input and compare the observed value with the value you expected.';
}

function unclosedQuoteRow(structure) {
  for (const row of structure.rows) {
    let quote = '';
    let escaped = false;
    for (let index = 0; index < row.text.length; index += 1) {
      const char = row.text[index];
      if (escaped) { escaped = false; continue; }
      if (char === '\\') { escaped = true; continue; }
      if (quote) {
        if (char === quote) quote = '';
        continue;
      }
      if (!row.text.trim().startsWith('#') && char === '/' && row.text[index + 1] === '/') break;
      if (char === "'" || char === '"') quote = char;
    }
    if (quote) return {row, quote};
  }
  return null;
}

// Turn a syntax diagnostic into one concrete edit the learner can run. The
// diagnostic already locates the unclosed opener; only synthesize a line when
// the repair is mechanical and visible in the excerpt.
function runnableFix(context, failure, structure) {
  const report = failure?.report;
  if (!report || !structure?.active?.length) return '';
  const language = structure.language || '';
  const fence = '```' + (language ? language + '\n' : '\n');
  const quote = unclosedQuoteRow(structure);
  if (quote) {
    const trimmed = quote.row.text.trimEnd();
    const corrected = /[)\]};,]$/.test(trimmed)
      ? trimmed.replace(/([)\]}]?)([;,]?)$/, quote.quote + '$1$2')
      : trimmed + quote.quote;
    return `Add the missing closing \`${quote.quote}\` on line ${quote.row.number}, then run it again.\n\n${fence}${corrected}\n\`\`\``;
  }
  const open = /the `([(\[{])` opened on line (\d+) is never closed/i.exec(report.help?.[0] || report.title || '');
  if (open) {
    const close = {'(': ')', '[': ']', '{': '}'}[open[1]];
    const lineNumber = Number(open[2]);
    const row = structure.rows[lineNumber - 1];
    const trimmed = row?.text.trimEnd() || '';
    if (close && trimmed && !trimmed.endsWith(close) && !/(^|[^:])\/\/\s/.test(trimmed) && !trimmed.startsWith('#')) {
      const corrected = trimmed + close;
      return `Add the missing \`${close}\` at the end of line ${lineNumber}, then run it again.\n\n${fence}${corrected}\n\`\`\``;
    }
  }
  if (report.hint) return `Next action: ${clip(report.hint, 320)}`;
  return '';
}

function ladderLine(context) {
  const ladder = context?.ladder;
  if (!ladder || typeof ladder !== 'object') return '';
  const given = Math.max(0, Math.trunc(Number(ladder.given) || 0));
  const attempts = Math.max(0, Math.trunc(Number(ladder.attempts) || 0));
  const revealed = ladder.revealed === true;
  if (!given && !attempts) return '';
  const next = given >= 4 ? 'All ladder levels are shown.' : coachLadderNextLevel(given);
  return `Ladder: ${coachLadderBrief({given, attempts, revealed})}\nNext: ${next}`;
}

function coachLadderNextLevel(given) {
  return ['clarify', 'point', 'plan', 'reveal'][given] || 'done';
}

function contextualHint(context, failure, findings, structure) {
  if (failure) {
    const where = failureLocation(failure) || (failure.result ? 'the failing example' : 'the first reported failure');
    return `Look at **${where}**. ${failure.report?.title ? `The diagnostic calls it “${clip(failure.report.title, 130)}”. ` : ''}${nextEvidence(context, failure)}`;
  }
  if (findings.length) {
    const first = findings[0];
    return `Start with **${first.code} on line ${first.line}: ${clip(first.title, 130)}**. ${clip(first.fix || first.message, 220)}`;
  }
  if (!structure.active.length) return 'Write the smallest version that produces one observable value, then run it before adding more.';
  if (structure.loops.length) return 'Pick one small input and write down the value before the loop and after one pass. Change one line only.';
  if (structure.functionNames.length) return `Call **${structure.functionNames[0]}** with the smallest valid input and check the returned value before changing the implementation.`;
  return 'Name the value this code should produce for one concrete input, then run that case before editing.';
}

function explainBody(context, structure, findings, includeCode) {
  if (!structure.active.length) {
    return includeCode
      ? 'There is no source code in the context yet. Open a file or paste a small snippet and ask again; I will only read what is visible here.'
      : 'Code sharing is off, so I cannot see the source. Turn on **Include code** if you want a line-by-line reading.';
  }
  const facts = [
    `- **Language:** ${languageLabel(structure.language)}`,
    `- **Visible size:** ${structure.active.length} non-blank lines`,
    structure.functionNames.length ? `- **Functions or methods:** ${structure.functionNames.map(name => `\`${name}\``).join(', ')}` : '- **Functions or methods:** none detected',
    structure.loops.length ? `- **Loops / collection walks:** ${structure.loops.length}` : '- **Loops / collection walks:** none detected',
    structure.branches.length ? `- **Branches:** ${structure.branches.length}` : '- **Branches:** none detected'
  ].join('\n');
  const walk = structure.active.slice(0, 8).map(row => `- **Line ${row.number}:** ${describeRow(row)} \`${clip(row.text, 96)}\``).join('\n');
  const warnings = findings.length
    ? `\n\n**Strict checks nearby:**\n${findingsText(findings)}`
    : '';
  return `### What this code is\n\n${facts}\n\n### Walkthrough\n\n${walk}\n\nThis is a source reading, not an execution trace.${warnings}`;
}

function reviewBody(structure, findings, failure) {
  const observations = [
    structure.loops.length ? `- ${structure.loops.length} loop or collection walk${structure.loops.length === 1 ? '' : 's'} found.` : '- No loop found in the visible source.',
    structure.branches.length ? `- ${structure.branches.length} branch${structure.branches.length === 1 ? '' : 'es'} found.` : '- No branch found in the visible source.',
    structure.returns.length ? `- ${structure.returns.length} explicit return statement${structure.returns.length === 1 ? '' : 's'} found.` : '- No explicit return statement found.',
    structure.prints.length ? '- The code prints values; inspect the printed evidence before changing logic.' : '- No print statement found; add one temporary probe if the value is unclear.'
  ].join('\n');
  const checks = findings.length
    ? `**${findings.length} local strict check${findings.length === 1 ? '' : 's'} to inspect first:**\n${findingsText(findings)}`
    : '**No local strict check fired.** That is not proof that the code is correct; it only means the quick checks did not catch a problem.';
  const failureNote = failure ? `\n\n**Latest failure:** ${evidenceLine(failure)}` : '';
  return `### Review\n\n${checks}\n\n### Source observations\n\n${observations}${failureNote}\n\nI cannot prove correctness without tests. Run the smallest failing case after one change.`;
}

function diagnoseBody(context, failure, findings, structure) {
  if (!failure) {
    const latest = context.output
      ? `The latest context output is:\n\`\`\`\n${clip(typeof context.output === 'string' ? context.output : JSON.stringify(context.output), 500)}\n\`\`\``
      : 'No failing run is in the context.';
    return `### No failing result to diagnose\n\n${latest}\n\nRun the program once, then ask again. ${contextualHint(context, null, findings, structure)}`;
  }
  const report = failure.report || {};
  const where = failureLocation(failure);
  const example = failure.result
    ? `Failing example${failure.result.input ? ` (${clip(failure.result.input, 100)})` : ''}: expected **${clip(JSON.stringify(failure.result.expected), 140)}**, got **${clip(JSON.stringify(failure.result.actual), 140)}**.`
    : '';
  const observed = [
    where ? `Location: **${where}**.` : failure.result ? '' : 'The tool did not report a source line.',
    example,
    report.code === 'CF-TEST' ? '' : report.message ? `Observed message: ${clip(report.message, 500)}` : '',
    report.help?.length ? `Guidance: ${clip(report.help[0], 400)}` : ''
  ].filter(Boolean).join('\n\n');
  const likely = report.title
    ? `The first thing to test is **${clip(report.title, 180)}**.`
    : 'The first thing to test is the value used by the failing operation.';
  const fix = runnableFix(context, failure, structure);
  return `### What was observed\n\n${observed}\n\n### Most likely next check\n\n${likely}${fix ? `\n\n${fix}` : ` ${nextEvidence(context, failure)}`}`;
}

function complexityBody(structure) {
  if (!structure.active.length) return 'There is no source in the context to inspect.';
  const loops = structure.loops.length;
  const nested = loops > 1 && structure.loops.some((row, index) => structure.loops[index + 1] && structure.loops[index + 1].text.match(/^\s{2,}/));
  const estimate = loops === 0
    ? 'No loop is visible, so the excerpt is constant-time apart from any library or recursive work not shown.'
    : nested
      ? 'More than one loop is visible and at least one is indented inside another. That shape often means quadratic work, but the actual bound depends on the collection and the loop conditions.'
      : 'One loop or collection walk is visible. That usually means linear work in the collection size, assuming the body does no hidden nested work.';
  return `### Complexity by inspection\n\n${estimate}\n\nThis is a source-level estimate, not a runtime measurement. ${loops ? 'State the collection size and count how many times the loop body runs for one small input.' : 'Run the function with a few sizes and compare the work before claiming a bound.'}`;
}

function edgeBody(structure) {
  if (!structure.active.length) return 'There is no source in the context to inspect. Give me the function or paste the signature and I can list targeted cases.';
  const cases = [
    '- Empty or smallest valid input.',
    '- One element, and the point where a loop runs zero or one time.',
    '- Duplicate values, repeated keys, or equal adjacent elements.',
    '- A value at the boundary of the allowed range, including negative or zero when allowed.',
    '- An input that does not satisfy the happy path, such as a missing value or wrong type.'
  ];
  if (structure.loops.length) cases.push('- The final iteration, where the index is about to leave the collection.');
  if (structure.branches.length) cases.push('- The branch condition exactly true and exactly false.');
  if (structure.prints.length) cases.push('- A case where the printed value should be empty or zero, not just a normal value.');
  return `### Edge cases to try\n\n${cases.slice(0, 7).join('\n')}\n\nPick the two that could change the algorithm, not just the two that are easy to run.`;
}

function quizBody(structure) {
  if (!structure.active.length) return 'I need source code in the context before I can write questions about it.';
  const focus = structure.functionNames[0] || 'this function';
  const line = structure.active[Math.min(2, structure.active.length - 1)]?.number || 1;
  return `### Three questions\n\n1. What value enters **${focus}** on the smallest valid input, and what should it return?\n2. What does line **${line}** change, and which later line depends on that change?\n3. Which edge case would make the current loop or branch behave differently, and why?\n\nAnswer in your own words; I am not checking these against a hidden key.`;
}

function briefBody(context, structure) {
  const title = clean(context.title || context.mode || 'this workspace');
  const language = structure.language ? languageLabel(structure.language) : 'code';
  const focus = (structure.functionNames[0] || structure.loops.length > 0) ? 'the control flow' : 'the smallest reproducible input';
  return `**${title}** practices ${language} by working from a concrete source context. While starting, notice **${focus}** and write down the expected value for one input before editing.`;
}

function recapBody(context, failure, messages, structure) {
  const userTurns = (Array.isArray(messages) ? messages : []).filter(message => message?.role === 'user').length;
  const latest = failure ? evidenceLine(failure) : 'No failing result is visible in this conversation.';
  return `### Session recap\n\n- **Attempted:** ${userTurns ? `${userTurns} question${userTurns === 1 ? '' : 's'} in this conversation` : 'A question in the current workspace'}${context.title ? ` about “${clip(context.title, 100)}”` : ''}.\n- **Evidence:** ${latest}\n- **Next step:** ${contextualHint(context, failure, [], structure)}`;
}

function syntaxBody(structure, language) {
  const name = languageLabel(language);
  const feature = structure.loops.length ? 'loop' : structure.branches.length ? 'branch' : structure.functionNames.length ? 'function' : 'assignment';
  const patterns = {
    javascript: 'for (const item of items) { /* one pass over each item */ }',
    python: 'for item in items:\n    # one pass over each item',
    ruby: 'items.each do |item|\n  # one pass over each item\nend',
    rust: 'for item in &items {\n    // one pass over each item\n}',
    go: 'for _, item := range items {\n    // one pass over each item\n}',
    c: 'for (int i = 0; i < length; i++) { /* one pass */ }',
    cpp: 'for (const auto& item : items) { /* one pass over each item */ }',
    csharp: 'foreach (var item in items) { /* one pass over each item */ }',
    java: 'for (var item : items) { /* one pass over each item */ }',
    crystal: 'items.each do |item|\n  # one pass over each item\nend',
    elixir: 'Enum.each(items, fn item ->\n  # one pass over each item\nend)'
  };
  const pattern = patterns[language] || patterns.javascript;
  return `### ${name} · local syntax note\n\nThe visible source uses a **${feature}**. A small pattern to compare against:\n\n\`\`\`${language || 'text'}\n${pattern}\n\`\`\`\n\nChange only the piece you are studying, then run one small input.`;
}

function testsBody(structure) {
  if (!structure.active.length) return '### Test cases to write\n\nThere is no source in the context yet. Paste the function signature or open a file, and I can name the cases to cover.';
  const name = structure.functionNames[0] || 'the function';
  return `### Test cases to write\n\n- **Smallest valid input:** one ordinary value that reaches the first return.\n- **Empty or zero case:** no elements, an empty string, or the smallest allowed number.\n- **One element:** the point where a loop runs once and the boundary is easiest to see.\n- **Duplicate or repeated value:** a value that appears twice, or two equal adjacent elements.\n- **Range boundary:** zero, negative, the maximum allowed value, and one value just outside it.\n- **Invalid input:** a missing value or the wrong type, if ${name} is expected to reject it.\n\nWrite the expected result before running each one. These are local suggestions, not generated test code or evidence that the current implementation passes.`;
}

function clarityBody(structure) {
  if (!structure.active.length) return '### Readability pass\n\nThere is no source in the context yet. Open a file and I can suggest names, extraction points and one small diff.';
  const target = structure.active.find(row => /\b(?:const|let|var|val|auto)\b|\b[A-Za-z_]\w*\s*=/.test(row.text) && !/^\s*(?:if|for|while|return|print|puts|console)\b/.test(row.text)) || structure.active[0];
  return `### Readability pass\n\n- **Smallest diff to try:** on **line ${target.number}**, name the value being computed before it is used: \`${clip(target.text, 96)}\`. A rename or a one-line extraction is easier to review than a rewrite.\n- Give the main value a name that says what it means, not just its type.\n- Pull a repeated condition or calculation into a named helper when the same idea appears twice.\n- Keep one function responsible for one observable result; move printing or input handling out of the calculation when possible.\n- Prefer a guard clause over a deep nested branch when the early exit is the normal case.\n\nApply one change, run the smallest case, and keep the diff small enough to review. I cannot see a complete replacement without asking for one, and I will not claim the change is correct without a run.`;
}

function nextBody(context, structure, findings, failure) {
  if (failure) {
    const fix = runnableFix(context, failure, structure);
    return `### Next move\n\nFix the failure first. ${contextualHint(context, failure, findings, structure)}${fix ? `\n\n${fix}` : ''}`;
  }
  if (findings.length) return `### Next move\n\nStart with the local strict check on **line ${findings[0].line}**: ${clip(findings[0].title, 180)}. ${clip(findings[0].fix || findings[0].message, 240)}`;
  if (structure.functionNames.length) return `### Next move\n\nCall **${structure.functionNames[0]}** with the smallest valid input and write the expected result down. Then change one line and compare the result again.`;
  if (structure.active.length) return '### Next move\n\nName the value this code should produce for one concrete input. Run that case before adding another feature.';
  return '### Next move\n\nOpen a file, write the smallest version that produces one observable value, and run it. Then ask me to review that attempt.';
}

function deeperBody(structure, context) {
  const language = structure.language ? languageLabel(structure.language) : 'this language';
  const topic = structure.loops.length ? 'what the loop condition guarantees, not just what the body does' : structure.branches.length ? 'which branch is the normal path and which one is the exception' : structure.functionNames.length ? 'what the function promises for inputs its name does not mention' : 'which value changes over time and which one is fixed';
  return `### Go deeper\n\nOne subtle ${language} point here is **${topic}**. Write a case that makes that promise false, then decide whether the current code should handle it or reject it. ${context.title ? `Keep the question tied to “${clip(context.title, 100)}”.` : ''}`;
}

function recommendBody(context, structure) {
  const title = clean(context.title || '').toLowerCase();
  if (/two sum|array|hash|duplicate|contains/i.test(title) || structure.loops.length) {
    return 'Open **Practice** and try **Two Sum** or **Contains Duplicate**. Both practice indexed lookup and the tradeoff between checking every pair and remembering values you have already seen. Start with a brute-force idea, then ask what a hash map would remember.';
  }
  return 'Start with **Two Sum** in **Practice**. It gives you one concrete indexed-lookup task: try the pair check first, then ask what a hash map would remember. If you want a different topic, tell me the topic or paste the problem statement and I will point at the matching skill.';
}

function lastUserMessage(messages) {
  if (!Array.isArray(messages)) return '';
  return String([...messages].reverse().find(message => message?.role === 'user')?.content || '').replace(/^[^:]{1,80}:\s*/, '');
}

export {resetOfflineSession};

export function offlineTaskForLabel(label = '', question = '') {
  const patterns = [
    [/add tests|write.*tests|test cases/i, 'tests'],
    [/\bedge\b|\bboundary\b|\bcorner case\b/i, 'edge'],
    [/make it clearer|readab|simplif/i, 'clarity'],
    [/what next|do next|next step/i, 'next'],
    [/syntax lesson|syntax/i, 'syntax'],
    [/go deeper|subtle/i, 'deeper'],
    [/recommend|which problem/i, 'recommend'],
    [/why.*fail|failing|failed|failure|debug|find a bug|error|diagnos|broken|wrong|how.*fix|what.*wrong|syntaxerror|missing .*[)\]}]/i, 'diagnose'],
    [/review|check my|what works/i, 'review'],
    [/quiz/i, 'quiz'],
    [/recap|summar/i, 'recap'],
    [/brief|overview|what.*practice/i, 'brief'],
    [/explain|teach|simpler/i, 'explain'],
    [/hint|unstick|challenge/i, 'hint']
  ];
  // The button label is the strongest signal. Only fall back to the prompt
  // when there is no label, so "Add tests … including an edge case" is not
  // mistaken for the separate edge-case action.
  const find = (text, list = patterns) => list.find(([pattern]) => pattern.test(String(text || '')))?.[1] || '';
  // A typed question such as "How do I debug an error in Go?" is asking for
  // knowledge, not reporting a failure in the current workspace. Keep the
  // broad diagnosis words for button labels and for a real failure report.
  const questionPatterns = patterns.map(([pattern, task]) => task === 'diagnose'
    ? [/why.*fail|failing|failed|failure|find a bug|what(?:'s| is) wrong|broken|how (?:do|can) i fix (?:this|my)|diagnos(?:e|is) (?:this|my)|stack trace|traceback/i, task]
    : [pattern, task]);
  return find(label) || find(question, questionPatterns);
}

function intentFor(task, question, label) {
  if (task && task !== 'chat') return task;
  const routed = offlineTaskForLabel(label, question);
  if (routed) return routed;
  const text = `${label || ''} ${question || ''}`.toLowerCase();
  if (/hint|nudge|stuck|next step/.test(text)) return 'hint';
  if (/recap|summar|so far/.test(text)) return 'recap';
  if (/quiz|test my understanding|three questions/.test(text)) return 'quiz';
  if (/brief|what.*practice|overview/.test(text)) return 'brief';
  if (/complexity|time and space/.test(text)) return 'complexity';
  if (/edge|boundary|corner case/.test(text)) return 'edge';
  if (/review|what works|smallest fix|check my/.test(text)) return 'review';
  if (/why.*fail|failing|failed|find a bug|what(?:'s| is) wrong|broken|how (?:do|can) i fix (?:this|my)|diagnos(?:e|is) (?:this|my)|traceback|stack trace/.test(text)) return 'diagnose';
  if (/explain|walk|teach|what does|how does/.test(text)) return 'explain';
  if (/recommend|which problem|practice problem/.test(text)) return 'recommend';
  return 'chat';
}

function replyHeader() {
  return '> **Offline coach** · free local analysis. No API key and no model call.\n\n';
}

function finishReply(body, includeCode, hasCode, intent) {
  const note = includeCode === false && !hasCode && intent !== 'explain' ? '\n\nCode sharing is off, so I used only the task details.' : '';
  const trimmed = `${replyHeader()}${body}${note}`;
  return trimmed.length <= MAX_REPLY ? trimmed : trimmed.slice(0, MAX_REPLY - 1) + '…';
}

/**
 * The async entry point used by the coach. It first asks the retrieval tutor,
 * which can answer curriculum and language questions with a real lesson link;
 * if the turn is about the visible code, the synchronous analyzer answers
 * exactly as before.
 */
export async function offlineReplyAsync(options = {}) {
  const {question = '', label = '', task = 'chat', context = null, messages = [], includeCode = true} = options;
  const asked = clean(question || lastUserMessage(messages));
  if (asked) {
    try {
      const grounded = await offlineKnowledgeReply({question: asked, task, context, includeCode, messages});
      if (grounded) {
        const source = '\n\n*Every link above is part of this workspace; nothing was generated or fetched.*';
        return finishReply(grounded + source, includeCode, true, 'knowledge');
      }
    } catch {
      // A missing or unreadable local index must never take the coach down.
      // Fall through to the deterministic code and concept analysis.
    }
  }
  return offlineReply(options);
}

export function offlineReply({question = '', label = '', task = 'chat', context = null, messages = [], includeCode = true} = {}) {
  const rawContext = contextObject(context);
  // Keep the no-sharing promise even when a caller passes a raw context object
  // instead of the already-stripped context from the coach panel.
  const contextValue = includeCode === false
    ? (({code, selection, output, lastRun, ...rest}) => rest)(rawContext)
    : rawContext;
  const code = codeOf(contextValue, includeCode !== false);
  const structure = structureOf(code, contextValue.language || '');
  const analysis = code ? analyzeCode({code, language: structure.language}) : {findings: [], total: 0};
  const findings = Array.isArray(analysis.findings) ? analysis.findings : [];
  const failure = failureOf(contextValue, includeCode !== false);
  const requestedIntent = intentFor(task, question || lastUserMessage(messages), label);
  const hasCode = structure.active.length > 0;
  const intent = failure && failure.report?.code !== 'CF-TEST' && (requestedIntent === 'explain' || requestedIntent === 'chat')
    ? 'diagnose'
    : requestedIntent;
  let body = '';

  if (intent === 'hint') {
    const hintLadder = ladderLine(contextValue);
    const fix = failure ? runnableFix(contextValue, failure, structure) : '';
    body = `### One next step\n\n${hintLadder ? `${hintLadder}\n\n` : ''}${contextualHint(contextValue, failure, findings, structure)}${fix ? `\n\n${fix}` : ''}${failure ? `\n\n${evidenceLine(failure)}` : ''}`;
  } else if (intent === 'diagnose') {
    body = diagnoseBody(contextValue, failure, findings, structure);
  } else if (intent === 'review') {
    body = reviewBody(structure, findings, failure);
  } else if (intent === 'complexity') {
    body = complexityBody(structure);
  } else if (intent === 'edge') {
    body = edgeBody(structure);
  } else if (intent === 'tests') {
    body = testsBody(structure);
  } else if (intent === 'clarity') {
    body = clarityBody(structure);
  } else if (intent === 'next') {
    body = nextBody(contextValue, structure, findings, failure);
  } else if (intent === 'deeper') {
    body = deeperBody(structure, contextValue);
  } else if (intent === 'quiz') {
    body = quizBody(structure);
  } else if (intent === 'recap') {
    body = recapBody(contextValue, failure, messages, structure);
  } else if (intent === 'brief') {
    body = briefBody(contextValue, structure);
  } else if (intent === 'recommend') {
    body = recommendBody(contextValue, structure);
  } else if (intent === 'syntax') {
    body = syntaxBody(structure, structure.language);
  } else if (intent === 'explain') {
    body = explainBody(contextValue, structure, findings, includeCode !== false);
  } else {
    const known = glossaryAnswer(question || lastUserMessage(messages));
    if (known) body = known;
    else if (hasCode) {
      body = `### Offline reading\n\n${explainBody(contextValue, structure, findings, includeCode !== false)}\n\nI can also diagnose the latest failure, review the code’s strict checks, list edge cases, or quiz you. No key or model is needed for those.`;
    } else {
      body = 'I can work without a key. Open a file or run something and I can explain the code, interpret the latest failure, review it, list edge cases, or quiz you. I can also answer a concept question directly — try **What is a sliding window?**, **How do I loop in Rust?**, or **Recommend a problem for hash maps**.';
    }
  }

  return finishReply(body, includeCode, hasCode, intent);
}
