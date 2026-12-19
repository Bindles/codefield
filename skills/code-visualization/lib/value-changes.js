// Textual value-change explanations for the visual learner (VIS04).
//
// The execution scene draws values; this pure module says in words what
// changed and why. It never touches the DOM, never evaluates source and never
// reads runtime output. The same inputs always give the same explanation.

export const VALUE_CHANGE_KINDS = Object.freeze(['alias', 'branch', 'loop', 'recursion', 'assignment']);

const KIND_TITLES = Object.freeze({
  alias: 'Shared reference',
  branch: 'Branch taken',
  loop: 'Loop iteration',
  recursion: 'Recursive call',
  assignment: 'Value update'
});

const MAX_DISPLAY = 120;
const MAX_TEXT = 280;

function cleanText(value, max = MAX_DISPLAY) {
  if (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'boolean') return '';
  const clean = String(value)
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (clean.length <= max) return clean;
  return clean.slice(0, Math.max(0, max - 1)).trimEnd() + '…';
}

function truncate(value, max = MAX_TEXT) {
  const text = String(value ?? '');
  if (text.length <= max) return text;
  return text.slice(0, Math.max(0, max - 1)).trimEnd() + '…';
}

function displayOf(value) {
  if (typeof value === 'string') return cleanText(value);
  if (value === null) return 'null';
  if (value === undefined) return 'undefined';
  if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint') return String(value);
  if (typeof value === 'object' && typeof value.display === 'string') return cleanText(value.display);
  if (typeof value === 'object' && typeof value.value === 'string' && !('display' in value)) return cleanText(value.value);
  try {
    const json = JSON.stringify(value);
    return cleanText(json === undefined ? String(value) : json);
  } catch {
    return '[value]';
  }
}

function isCompositeDisplay(display) {
  const text = String(display ?? '').trim();
  return (text.startsWith('[') && text.endsWith(']'))
    || (text.startsWith('{') && text.endsWith('}'))
    || /^(?:Array|Object|Hash|Map|Set|List)\s*\(/.test(text);
}

function sharedMarker(item) {
  return Boolean(item && typeof item === 'object' && (
    item.shared === true
    || item.sameAs
    || item.aliasOf
    || item.sharesWith
    || item.reference === 'shared'
  ));
}

function normalizeEntry(name, raw) {
  const key = cleanText(name, 80);
  if (!key) return null;
  const source = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {value: raw};
  const display = displayOf(source.display ?? source.value ?? raw);
  const type = cleanText(source.type || '', 40);
  return {
    name: key,
    display,
    type,
    shared: sharedMarker(source) || source.reference === true,
    aliasOf: cleanText(source.aliasOf || source.sharesWith || source.sameAs || '', 80)
  };
}

function variablesFromStep(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  if (Array.isArray(value.variables)) return value.variables;
  if (value.snapshot && Array.isArray(value.snapshot.vars)) return value.snapshot.vars;
  return null;
}

function isStepLike(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  return (typeof value.event === 'string' && (('line' in value) || ('snapshot' in value) || ('changes' in value)))
    || ('snapshot' in value && (value.snapshot === null || typeof value.snapshot === 'object'))
    || ('changes' in value && Array.isArray(value.changes))
    || ('frameId' in value && 'stack' in value);
}

function normalizeList(input) {
  if (input === null || input === undefined) return [];
  if (Array.isArray(input)) {
    const list = [];
    for (const item of input) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
      const entry = normalizeEntry(item.name, item);
      if (entry) list.push(entry);
    }
    return list;
  }
  if (typeof input === 'object') {
    const nested = variablesFromStep(input) || (Array.isArray(input.values) ? input.values : null);
    if (nested) return normalizeList(nested);
    // A canonical trace step is not a name/value map. Never turn its metadata
    // fields into fake variables when the snapshot is missing or empty.
    if (isStepLike(input)) return [];
    const list = [];
    for (const [name, value] of Object.entries(input)) {
      const entry = normalizeEntry(name, value);
      if (entry) list.push(entry);
    }
    return list;
  }
  return [{name: 'value', display: displayOf(input), type: '', shared: false, aliasOf: ''}];
}

function namesIn(list) {
  return new Set(list.map(item => item.name));
}

function findEntry(list, name) {
  return list.find(item => item.name === name) || null;
}

function sharedPairs({before, after, source, kind, extraShared}) {
  const pairs = [];
  const add = (a, b) => {
    if (!a || !b || a === b) return;
    const key = [a, b].sort().join('\u0000');
    if (!pairs.some(pair => pair.join('\u0000') === key)) pairs.push([a, b]);
  };
  for (const entry of [...before, ...after]) {
    if (entry.aliasOf) add(entry.name, entry.aliasOf);
    if (entry.shared) {
      const other = [...after, ...before].find(item => item.name !== entry.name && item.shared);
      if (other) add(entry.name, other.name);
    }
  }
  if (Array.isArray(extraShared)) {
    if (extraShared.length >= 2 && extraShared.every(name => typeof name === 'string')) {
      for (let index = 1; index < extraShared.length; index += 1) add(extraShared[0], extraShared[index]);
    }
  }
  // Two composite values that changed together from the same old value to the
  // same new value behave like one shared object.
  for (let left = 0; left < after.length; left += 1) {
    for (let right = left + 1; right < after.length; right += 1) {
      const a = after[left];
      const b = after[right];
      const beforeA = findEntry(before, a.name);
      const beforeB = findEntry(before, b.name);
      if (!beforeA || !beforeB) continue;
      if (a.display === b.display && beforeA.display === beforeB.display
        && a.display !== beforeA.display && isCompositeDisplay(a.display)) {
        add(a.name, b.name);
      }
    }
  }
  // A direct alias assignment such as `b = a` points two names at one value.
  for (const [origin, target] of aliasPairsFromSource(source, after)) add(origin, target);
  if (kind === 'alias' && pairs.length === 0) {
    for (let left = 0; left < after.length; left += 1) {
      for (let right = left + 1; right < after.length; right += 1) {
        if (after[left].display === after[right].display && isCompositeDisplay(after[left].display)) {
          add(after[left].name, after[right].name);
        }
      }
    }
  }
  return pairs;
}

function aliasPairsFromSource(source, after) {
  const pairs = [];
  const text = String(source ?? '');
  const pattern = /\b([A-Za-z_]\w*)\s*=\s*([A-Za-z_]\w*)\b(?!\s*(?:===?|=>))/g;
  for (const match of text.matchAll(pattern)) {
    const target = findEntry(after, match[1]);
    const origin = findEntry(after, match[2]);
    if (target && origin && target.display === origin.display && isCompositeDisplay(target.display)) {
      pairs.push([match[2], match[1]]);
    }
  }
  return pairs;
}

function recursiveFunctionName(source) {
  const text = String(source ?? '');
  const patterns = [
    /\bfunction\s+([A-Za-z_$][\w$]*)\s*\(/,
    /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:function|\(?[\w$,\s]*\)?\s*=>)/,
    /\bdef\s+([A-Za-z_]\w*)[!?=]?\s*[(\s]/,
    /\bfn\s+([A-Za-z_]\w*)\s*\(/
  ];
  for (const pattern of patterns) {
    const match = pattern.exec(text);
    if (!match) continue;
    const name = match[1];
    const body = text.slice(match.index + match[0].length);
    const call = new RegExp('\\b' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\(');
    if (call.test(body)) return name;
  }
  return '';
}

function sourceLine(source, line) {
  const lines = String(source ?? '').replace(/\r\n?/g, '\n').split('\n');
  const number = Number(line);
  if (Number.isInteger(number) && number >= 1 && number <= lines.length) return lines[number - 1].trim();
  return '';
}

function conditionText(source, step, condition) {
  const direct = condition?.text || step?.condition?.text || step?.conditionText
    || (typeof step?.condition === 'string' ? step.condition : '');
  if (typeof direct === 'string' && direct.trim()) {
    return cleanText(direct.trim().replace(/^(?:if|unless|elif|else\s+if|while|until|when)\s+/i, ''), 80);
  }
  const line = sourceLine(source, step?.line);
  const match = /^(?:if|unless|elif|else\s+if|while|until)\s*(.+?)\s*[:{]\s*$/.exec(line);
  return match ? cleanText(match[1], 80) : '';
}

function truthOf(value) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    if (/^true$/i.test(value.trim())) return true;
    if (/^false$/i.test(value.trim())) return false;
  }
  return null;
}

function loopCollection(source, step) {
  const direct = step?.collection || step?.iterable || step?.loop?.collection;
  if (typeof direct === 'string' && direct.trim()) return cleanText(direct, 60);
  const lines = String(source ?? '').replace(/\r\n?/g, '\n').split('\n');
  const active = Math.max(0, Math.min(lines.length - 1, (Number(step?.line) || 1) - 1));
  for (let cursor = Math.min(lines.length - 1, active + 2); cursor >= Math.max(0, active - 6); cursor -= 1) {
    const line = lines[cursor] || '';
    const patterns = [
      /for\s*\(\s*(?:const|let|var)?\s*[\w$]+\s+of\s+([\w$.[\]'"]+)/,
      /for\s+[\w$]+\s+in\s+([\w$.[\]'"]+)/,
      /([\w$.[\]]+)\.(?:each|map|select|filter|reduce|forEach|any|all|times)\b/,
      /([\w$.[\]'"]+)\.(?:length|size)\b[\s\S]*?for\s*\(/
    ];
    for (const pattern of patterns) {
      const match = pattern.exec(line);
      if (match?.[1]) return cleanText(match[1].replace(/^['"]|['"]$/g, ''), 60);
    }
  }
  return '';
}

function loopPass(step) {
  const raw = step?.iteration ?? step?.pass ?? step?.loopPass ?? step?.loopIndex
    ?? step?.iterationIndex ?? step?.iteration?.index ?? step?.iteration?.pass;
  if (typeof raw === 'number' && Number.isFinite(raw)) return Math.max(0, Math.trunc(raw));
  if (typeof raw === 'string' && /^\s*\d+\s*$/.test(raw)) return Math.max(0, Math.trunc(Number(raw)));
  return null;
}

function recursionInfo(source, step) {
  const call = step?.call && typeof step.call === 'object' ? step.call : null;
  const name = cleanText(
    call?.name || step?.callName || step?.functionName || step?.fn || recursiveFunctionName(source),
    60
  );
  const rawArgs = call?.args ?? step?.args ?? step?.callArgs;
  let args = '';
  if (Array.isArray(rawArgs)) args = rawArgs.map(displayOf).join(', ');
  else if (typeof rawArgs === 'string') args = cleanText(rawArgs, 80);
  else if (rawArgs && typeof rawArgs === 'object') args = displayOf(rawArgs);
  if (!args && typeof step?.call === 'string') {
    const match = /^([A-Za-z_$][\w$]*)\s*\(([\s\S]*)\)$/.exec(step.call.trim());
    if (match) return {name: match[1], args: cleanText(match[2], 80), depth: recursionDepth(step)};
  }
  return {name, args, depth: recursionDepth(step)};
}

function recursionDepth(step) {
  const raw = step?.call?.depth ?? step?.depth ?? step?.callDepth ?? step?.recursionDepth ?? step?.callStackDepth;
  return typeof raw === 'number' && Number.isFinite(raw) ? Math.max(1, Math.trunc(raw)) : null;
}

function snapshotsDiffer(before, after) {
  const names = new Set([...before, ...after].map(entry => entry.name));
  for (const name of names) {
    const left = findEntry(before, name)?.display ?? 'not set';
    const right = findEntry(after, name)?.display ?? 'not set';
    if (left !== right) return true;
  }
  return false;
}

function inferKind({kind, step, source, before, after, shared, condition, changed}) {
  if (typeof kind === 'string' && VALUE_CHANGE_KINDS.includes(kind.toLowerCase())) return kind.toLowerCase();
  const explicit = step?.valueChangeKind || step?.explanationKind || step?.changeKind;
  if (typeof explicit === 'string' && VALUE_CHANGE_KINDS.includes(explicit.toLowerCase())) return explicit.toLowerCase();
  const event = String(step?.event || '').toLowerCase();
  if (event === 'iteration' || step?.iteration !== undefined || step?.loopPass !== undefined) return 'loop';
  const recursion = recursiveFunctionName(source);
  if ((event === 'call' || event === 'return' || event === 'recursion') && (
    recursion || truthOf(step?.recursive) === true || (recursionDepth(step) || 0) > 1
  )) return 'recursion';
  if (event === 'condition' || event === 'branch') return 'branch';
  if (shared.size > 0 || aliasPairsFromSource(source, after).length > 0) return 'alias';
  // An assignment step is a value update, even when the previous condition
  // explains why that branch was entered.
  if (event === 'assignment' || event === 'mutation') return 'assignment';
  // A line observation with a real snapshot change is a value update, even
  // when the previous condition explains why that line ran.
  if (event === 'line' && changed) return 'assignment';
  if (condition || step?.condition || step?.branch) return 'branch';
  if (event === 'line' || event === 'start' || event === 'end' || event === 'return') return 'assignment';
  return 'assignment';
}

function describeChange(entry, kind, branchLabel, pass) {
  const {name, before, after} = entry;
  if (before === 'not set') {
    if (kind === 'branch') return `${name} becomes ${after} in the ${branchLabel} branch.`;
    if (kind === 'loop') return `${name} becomes ${after}${pass === null ? '' : ` on loop pass ${pass}`}.`;
    if (kind === 'recursion') return `${name} becomes ${after} in the recursive call.`;
    return `${name} becomes ${after}.`;
  }
  if (after === 'not set') {
    if (kind === 'branch') return `${name} is removed by the ${branchLabel} branch.`;
    return `${name} is removed.`;
  }
  if (kind === 'branch') return `${name} changes from ${before} to ${after} because the ${branchLabel} branch runs.`;
  if (kind === 'loop') return `${name} changes from ${before} to ${after}${pass === null ? '' : ` on loop pass ${pass}`}.`;
  if (kind === 'recursion') return `${name} changes from ${before} to ${after} in the recursive call.`;
  return `${name} changes from ${before} to ${after}.`;
}

/**
 * Explain one value-change step in plain text.
 *
 * `before` and `after` accept scene variable lists, plain maps or scalars. If
 * they are omitted, `previous` and `step`/`variables` provide the snapshots.
 */
export function explainValueChanges(options = {}) {
  const source = String(options?.source ?? '');
  const step = options?.step && typeof options.step === 'object' ? options.step : {};
  const previous = options?.previous && typeof options.previous === 'object' ? options.previous : null;
  let beforeInput;
  if (options?.before !== undefined && options.before !== null) {
    beforeInput = options.before;
  } else {
    const previousVars = variablesFromStep(previous);
    beforeInput = previousVars !== null
      ? previousVars
      : (previous && !isStepLike(previous) ? previous : null);
  }
  const afterInput = options?.after !== undefined && options.after !== null
    ? options.after
    : (options?.variables !== undefined && options.variables !== null
      ? options.variables
      : variablesFromStep(step) ?? step.variables);
  const rawBefore = normalizeList(beforeInput);
  const rawAfter = normalizeList(afterInput);
  const extraShared = Array.isArray(options?.shared)
    ? options.shared
    : (options?.shared && typeof options.shared === 'object' ? Object.keys(options.shared) : null);
  const kind = inferKind({
    kind: options?.kind,
    step,
    source,
    before: rawBefore,
    after: rawAfter,
    shared: new Set([...rawBefore, ...rawAfter].filter(item => item.shared).map(item => item.name)),
    condition: options?.condition || step?.condition || options?.recentCondition,
    changed: snapshotsDiffer(rawBefore, rawAfter)
  });
  const pairs = sharedPairs({before: rawBefore, after: rawAfter, source, kind, extraShared});
  const partnerOf = new Map();
  for (const [left, right] of pairs) {
    if (!partnerOf.has(left)) partnerOf.set(left, []);
    if (!partnerOf.has(right)) partnerOf.set(right, []);
    partnerOf.get(left).push(right);
    partnerOf.get(right).push(left);
  }
  for (const entry of [...rawBefore, ...rawAfter]) {
    const partners = partnerOf.get(entry.name);
    if (partners?.length) entry.shared = true;
  }
  const sharedNames = new Set(partnerOf.keys());
  const names = [];
  const seen = new Set();
  for (const entry of [...rawAfter, ...rawBefore]) {
    if (seen.has(entry.name)) continue;
    seen.add(entry.name);
    names.push(entry.name);
  }
  const before = [];
  const after = [];
  const changes = [];
  const pass = loopPass(step);
  const condition = conditionText(source, step, options?.condition || step?.condition || options?.recentCondition);
  const truth = truthOf(options?.condition?.truth ?? step?.condition?.truth ?? step?.conditionResult ?? step?.result);
  const branchLabel = step?.branch === 'else' || step?.branch === 'false'
    ? 'else'
    : (step?.branch === 'then' || step?.branch === 'true' ? 'then' : (truth === false ? 'else' : 'then'));

  for (const name of names) {
    const beforeEntry = findEntry(rawBefore, name);
    const afterEntry = findEntry(rawAfter, name);
    const shared = sharedNames.has(name) || Boolean(afterEntry?.shared || beforeEntry?.shared);
    if (beforeEntry) before.push({name, display: beforeEntry.display, type: beforeEntry.type, shared});
    if (afterEntry) after.push({name, display: afterEntry.display, type: afterEntry.type, shared});
    const beforeDisplay = beforeEntry ? beforeEntry.display : 'not set';
    const afterDisplay = afterEntry ? afterEntry.display : 'not set';
    if (beforeDisplay === afterDisplay) continue;
    const entry = {name, before: beforeDisplay, after: afterDisplay, shared, reason: ''};
    const partners = partnerOf.get(name) || [];
    if (kind === 'alias' && shared) {
      const namesText = partners.join(' and ');
      entry.reason = namesText
        ? `${name} shares the same value as ${namesText}.`
        : `${name} changes from ${beforeDisplay} to ${afterDisplay} through a shared reference.`;
    } else {
      entry.reason = describeChange({name, before: beforeDisplay, after: afterDisplay}, kind, branchLabel, pass);
    }
    changes.push(entry);
  }

  const compactChanges = changes.map(change => {
    if (change.before === 'not set') return `${change.name} is ${change.after}`;
    if (change.after === 'not set') return `${change.name} is removed`;
    return `${change.name} ${change.before} → ${change.after}`;
  }).join('; ');
  const spokenChanges = changes.map(change => change.reason).join(' ');

  const sharedList = [...sharedNames];
  const aliasChanged = sharedList
    .map(name => ({name, before: findEntry(rawBefore, name), after: findEntry(rawAfter, name)}))
    .filter(item => item.before || item.after);
  const sharedBefore = aliasChanged.map(item => item.before?.display).find(display => display !== undefined) || 'not set';
  const sharedAfter = aliasChanged.map(item => item.after?.display).find(display => display !== undefined) || 'not set';

  let text = '';
  let accessibleText = '';
  if (kind === 'alias') {
    if (sharedList.length >= 2) {
      const label = sharedList.join(' and ');
      if (sharedBefore === sharedAfter) {
        text = `Shared reference: ${label} point to the same value ${sharedAfter}.`;
        accessibleText = `Shared reference. ${label} point to the same value ${sharedAfter}.`;
      } else {
        text = `Shared reference: ${label} both change from ${sharedBefore} to ${sharedAfter}.`;
        accessibleText = `Shared reference. ${label} point to the same value, which changes from ${sharedBefore} to ${sharedAfter}.`;
      }
    } else if (compactChanges) {
      text = `Shared reference: ${compactChanges}.`;
      accessibleText = `Shared reference. ${spokenChanges}`.trim();
    }
  } else if (kind === 'branch') {
    const lead = condition ? `Condition ${condition} is ${truth === false ? 'false' : truth === true ? 'true' : 'unknown'}` : '';
    const branchSentence = `The ${branchLabel} branch runs.`;
    if (lead && compactChanges) {
      text = `${lead}; ${branchLabel} branch runs. ${compactChanges}.`;
      accessibleText = `${lead}. ${branchSentence} ${spokenChanges}`.trim();
    } else if (lead) {
      text = `${lead}; ${branchLabel} branch runs.`;
      accessibleText = `${lead}. ${branchSentence}`;
    } else if (compactChanges) {
      text = `${branchLabel[0].toUpperCase() + branchLabel.slice(1)} branch. ${compactChanges}.`;
      accessibleText = `${branchSentence} ${spokenChanges}`.trim();
    }
  } else if (kind === 'loop') {
    const collection = loopCollection(source, step);
    const lead = `Loop pass${pass === null ? '' : ` ${pass}`}${collection ? ` over ${collection}` : ''}`;
    if (compactChanges) {
      text = `${lead}: ${compactChanges}.`;
      accessibleText = `${lead}. ${spokenChanges}`.trim();
    } else if (collection || pass !== null) {
      text = `${lead}: no value changes yet.`;
      accessibleText = `${lead}. No value changes yet.`;
    }
  } else if (kind === 'recursion') {
    const info = recursionInfo(source, step);
    const callLabel = `${info.name || 'function'}${info.args ? `(${info.args})` : ''}`;
    const depth = info.depth ? ` at depth ${info.depth}` : '';
    const returning = String(step?.event || '').toLowerCase() === 'return' && step?.result !== undefined && step?.result !== null;
    const result = returning ? displayOf(step.result) : '';
    const lead = returning
      ? `Recursive return ${callLabel}${result ? ` gives ${result}` : ''}${depth}`
      : `Recursive call ${callLabel}${depth}`;
    if (compactChanges) {
      text = `${lead}: ${compactChanges}.`;
      accessibleText = `${lead}. ${spokenChanges}`.trim();
    } else {
      text = `${lead}.`;
      accessibleText = `${lead}.`;
    }
  } else if (compactChanges) {
    text = `${compactChanges}.`;
    accessibleText = spokenChanges;
  } else if (String(step?.event || '').toLowerCase() === 'return' && step?.result !== undefined && step?.result !== null) {
    text = `Returns ${displayOf(step.result)}.`;
    accessibleText = text;
  }

  return {
    kind,
    title: KIND_TITLES[kind] || KIND_TITLES.assignment,
    before,
    after,
    changes,
    text: truncate(text),
    accessibleText: truncate(accessibleText)
  };
}
