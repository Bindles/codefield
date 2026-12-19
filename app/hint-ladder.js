// Coach 2.0 deterministic hint ladder and evidence packet.
//
// No DOM, no model call, no storage. The ladder is the same four levels for
// every task: Clarify -> Point -> Plan -> Reveal. Reveal needs an attempt and
// an explicit Reveal choice. Tests, trace facts, and learner code remain the
// authority; this module never judges correctness.

export const HINT_LEVELS = Object.freeze([
  Object.freeze({id: 'clarify', step: 1, label: 'Clarify', instruction: 'Restate the goal and point at the exact input and output.'}),
  Object.freeze({id: 'point', step: 2, label: 'Point', instruction: 'Name the line or concept to inspect and ask one question.'}),
  Object.freeze({id: 'plan', step: 3, label: 'Plan', instruction: 'Give a partial outline or counterexample, not finished code.'}),
  Object.freeze({id: 'reveal', step: 4, label: 'Reveal', instruction: 'Show the solution with an explanation only after an attempt and an explicit Reveal choice.'})
]);

export const HINT_LEVEL_IDS = Object.freeze(HINT_LEVELS.map(level => level.id));

export const EVIDENCE_PACKET_LIMITS = Object.freeze({
  lessonId: 120,
  conceptId: 80,
  code: 4000,
  output: 1200,
  traceSummary: 1200,
  failedTest: 600,
  prediction: 400,
  milestone: 300,
  hintsUsed: 99
});

const STRING_FIELDS = Object.freeze([
  'lessonId', 'conceptId', 'code', 'output', 'traceSummary',
  'failedTest', 'prediction', 'milestone'
]);
const HIDDEN_KEY = /chain.?of.?thought|reasoning|thoughts?|internal|system.?prompt|hidden|scratchpad|raw.?prompt|developer|secret|password|token/i;
const LEVEL_BY_TITLE = new Map([
  ['clarify', 'clarify'], ['goal', 'clarify'],
  ['point', 'point'], ['idea', 'point'],
  ['plan', 'plan'], ['steps', 'plan'], ['invariant', 'plan'],
  ['reveal', 'reveal'], ['solution', 'reveal']
]);
const TITLES = new Map(HINT_LEVELS.map(level => [level.id, level.label]));

function clipped(value, limit) {
  const text = typeof value === 'string' ? value.replace(/\r\n?/g, '\n').trim() : '';
  return text.length > limit ? text.slice(0, limit - 1) + '…' : text;
}

function singleLine(value, limit = 700) {
  const text = typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
  return text.length > limit ? text.slice(0, limit - 1) + '…' : text;
}

function objectValue(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

function levelIdFrom(value) {
  if (Number.isInteger(value) && value >= 1 && value <= 4) return HINT_LEVEL_IDS[value - 1];
  if (typeof value === 'number' && Number.isInteger(Number(value)) && Number(value) >= 1 && Number(value) <= 4) {
    return HINT_LEVEL_IDS[Number(value) - 1];
  }
  const text = singleLine(String(value ?? ''), 40).toLowerCase();
  if (!text) return '';
  if (HINT_LEVEL_IDS.includes(text)) return text;
  return LEVEL_BY_TITLE.get(text) || '';
}

function hintRecord(item) {
  if (typeof item === 'string') {
    const text = singleLine(item);
    return text ? {text, level: '', title: '', evidence: ''} : null;
  }
  const source = objectValue(item);
  const text = singleLine(source.text ?? source.hint ?? source.body ?? source.content ?? '');
  if (!text) return null;
  const title = singleLine(source.title ?? '', 80);
  const explicit = levelIdFrom(source.level ?? source.id ?? '') || levelIdFrom(title);
  return {
    text,
    title,
    level: explicit,
    evidence: singleLine(source.evidence ?? source.pointer ?? '', 240)
  };
}

function pointerFrom(evidence, {line = true, concept = true, input = true} = {}) {
  const source = objectValue(evidence);
  const parts = [];
  if (line && source.line !== undefined && source.line !== null && source.line !== '') parts.push(`line ${source.line}`);
  if (concept && source.conceptId) parts.push(`concept ${singleLine(String(source.conceptId), 80)}`);
  else if (concept && source.concept) parts.push(`concept ${singleLine(String(source.concept), 80)}`);
  if (input && source.input) parts.push(`input ${singleLine(String(source.input), 160)}`);
  if (input && source.expected !== undefined) parts.push(`expected ${singleLine(String(source.expected), 120)}`);
  if (input && source.output !== undefined) parts.push(`output ${singleLine(String(source.output), 120)}`);
  if (input && source.test) parts.push(`test ${singleLine(String(source.test), 160)}`);
  if (input && source.failedTest) parts.push(`failed test ${singleLine(String(source.failedTest), 160)}`);
  if (input && source.step !== undefined) parts.push(`step ${singleLine(String(source.step), 40)}`);
  if (input && source.detail) parts.push(singleLine(String(source.detail), 160));
  return singleLine(parts.join('; '), 300);
}

function clarifyText(prompt, evidence, hint) {
  if (hint?.text) return hint.text;
  const goal = singleLine(prompt, 500);
  const pointer = pointerFrom(evidence, {line: false, concept: false, input: true});
  if (goal) return singleLine(`Clarify the goal: ${goal}${pointer ? ` Inputs: ${pointer}.` : ''}`, 900);
  if (pointer) return singleLine(`Restate the goal and check the exact input and output: ${pointer}.`, 900);
  return 'Restate the goal and name the exact input and output.';
}

function syntheticPoint(evidence, hint) {
  if (hint?.text) return hint.text;
  const pointer = pointerFrom(evidence, {line: true, concept: true, input: false});
  if (!pointer) return '';
  return singleLine(`Inspect ${pointer}. What changes there, and why?`, 900);
}

function syntheticPlan(evidence, hint) {
  if (hint?.text) return hint.text;
  const pointer = pointerFrom(evidence, {line: true, concept: true, input: true});
  if (!pointer) return '';
  return singleLine(`Make one small change, then check the next value or test result at ${pointer}. Keep the change until one check passes.`, 900);
}

function entryFor(level, text, {available, evidence = '', requiresAttempt = false, sourceTitle = ''} = {}) {
  return Object.freeze({
    id: level.id,
    step: level.step,
    label: level.label,
    title: sourceTitle || level.label,
    instruction: level.instruction,
    text: singleLine(text, 1200),
    available: Boolean(available && singleLine(text)),
    requiresAttempt: Boolean(requiresAttempt),
    evidence: evidence || null
  });
}

/**
 * Build four ordered hint levels from free-form problem hints or structured
 * level hints. Structured entries keep their level (Clarify/Point/Plan/Reveal
 * titles or level ids). Generic hints fill Clarify -> Point -> Plan in order;
 * extra generic hints join Plan so no hint is silently dropped.
 */
export function buildHintLadder({
  prompt = '',
  hints = [],
  evidence = {},
  solution = '',
  solutionAvailable = false
} = {}) {
  const source = objectValue(evidence);
  const records = (Array.isArray(hints) ? hints : [])
    .map(hintRecord)
    .filter(Boolean);
  const byLevel = {clarify: [], point: [], plan: [], reveal: []};
  const generic = [];
  for (const record of records) {
    if (record.level) byLevel[record.level].push(record);
    else generic.push(record);
  }

  const hasClarifyContext = Boolean(singleLine(prompt, 500)) || Boolean(pointerFrom(source, {line: false, concept: false, input: true}));
  const explicitClarify = byLevel.clarify[0] || null;
  let clarifyHint = explicitClarify;
  let genericIndex = 0;
  if (!clarifyHint && !hasClarifyContext && generic.length) {
    clarifyHint = generic[genericIndex];
    genericIndex += 1;
  }
  const pointHint = byLevel.point[0] || generic[genericIndex] || null;
  if (!byLevel.point[0] && generic[genericIndex]) genericIndex += 1;
  const planBucket = [...byLevel.plan];
  if (!planBucket.length && generic[genericIndex]) {
    planBucket.push(generic[genericIndex]);
    genericIndex += 1;
  }
  while (genericIndex < generic.length) {
    planBucket.push(generic[genericIndex]);
    genericIndex += 1;
  }
  const revealHint = byLevel.reveal[0] || null;
  const solutionText = clipped(solution || '', 8000);

  const clarifyPointer = pointerFrom(source, {line: false, concept: false, input: true});
  const pointPointer = pointerFrom(source, {line: true, concept: true, input: false});
  const planPointer = pointerFrom(source, {line: true, concept: true, input: true});

  const clarify = entryFor(HINT_LEVELS[0], clarifyText(prompt, source, clarifyHint), {
    available: true,
    evidence: singleLine(clarifyHint?.evidence || clarifyPointer, 300),
    sourceTitle: clarifyHint?.title || ''
  });
  const pointText = syntheticPoint(source, pointHint);
  const point = entryFor(HINT_LEVELS[1], pointText, {
    available: Boolean(pointText),
    evidence: singleLine(pointHint?.evidence || pointPointer, 300),
    sourceTitle: pointHint?.title || ''
  });
  const planText = planBucket.length ? planBucket.map(item => item.text).join(' ') : syntheticPlan(source, null);
  const plan = entryFor(HINT_LEVELS[2], planText, {
    available: Boolean(planText),
    evidence: singleLine(planBucket.map(item => item.evidence).filter(Boolean).join('; ') || planPointer, 300),
    sourceTitle: planBucket[0]?.title || ''
  });
  const revealText = revealHint?.text || solutionText;
  const revealAvailable = Boolean(revealText) && (Boolean(solutionAvailable) || Boolean(revealHint));
  const reveal = entryFor(HINT_LEVELS[3], revealText, {
    available: revealAvailable,
    evidence: singleLine(revealHint?.evidence || planPointer, 300),
    requiresAttempt: true,
    sourceTitle: revealHint?.title || ''
  });

  const levels = Object.freeze([clarify, point, plan, reveal]);
  return Object.freeze({
    prompt: singleLine(prompt, 500),
    levels,
    byLevel: Object.freeze(Object.fromEntries(levels.map(entry => [entry.id, entry]))),
    solutionAvailable: revealAvailable
  });
}

function integer(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, Math.trunc(number)) : fallback;
}

/**
 * Return the next allowed hint. Reveal is blocked until the learner has made
 * at least one attempt AND explicitly chooses Reveal. `given` is the number of
 * ladder levels already shown.
 */
export function nextHint({ladder, given = 0, attempts = 0, revealed = false} = {}) {
  const levels = Array.isArray(ladder)
    ? ladder
    : Array.isArray(ladder?.levels)
      ? ladder.levels
      : [];
  const count = integer(given);
  const attemptCount = integer(attempts);
  const entry = levels[count];
  if (!entry) {
    return {
      ok: false,
      done: true,
      blocked: false,
      hint: null,
      level: null,
      step: null,
      nextGiven: count,
      remaining: 0,
      reason: 'All hints have been shown.'
    };
  }
  const base = {
    ok: false,
    done: false,
    blocked: true,
    hint: null,
    level: entry.id,
    step: entry.step,
    nextGiven: count,
    remaining: levels.length - count
  };
  if (entry.available === false) {
    return {...base, reason: `The ${entry.label.toLowerCase()} hint is not available for this task.`};
  }
  if (entry.id === 'reveal') {
    if (attemptCount < 1) {
      return {...base, reason: 'Try the task once before revealing the solution.'};
    }
    if (revealed !== true) {
      return {...base, reason: 'Reveal is locked. Choose Reveal after an attempt to see the solution and schedule a retry.'};
    }
  }
  return {
    ok: true,
    done: false,
    blocked: false,
    hint: entry,
    level: entry.id,
    step: entry.step,
    nextGiven: count + 1,
    remaining: levels.length - count - 1,
    requiresAttempt: entry.id === 'reveal',
    reason: entry.id === 'reveal'
      ? 'Solution revealed after an attempt. Schedule a Worth a Retry review.'
      : `Show the ${entry.label.toLowerCase()} hint.`
  };
}

function scrub(value, depth = 0, seen = new Set()) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (depth >= 3) return '[bounded]';
  if (typeof value !== 'object') return '';
  if (seen.has(value)) return '[circular]';
  seen.add(value);
  if (Array.isArray(value)) {
    const list = value.map(item => scrub(item, depth + 1, seen)).filter(item => item !== '');
    seen.delete(value);
    return list;
  }
  const output = {};
  for (const [key, item] of Object.entries(value)) {
    if (!key || HIDDEN_KEY.test(key)) continue;
    const next = scrub(item, depth + 1, seen);
    if (next !== '') output[key] = next;
  }
  seen.delete(value);
  return output;
}

function fieldValue(key, value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (typeof value === 'object') {
    const cleaned = scrub(value);
    try { return JSON.stringify(cleaned); } catch { return ''; }
  }
  return '';
}

/**
 * Build a bounded, local packet for a coach request. Only the allowlisted
 * fields below leave the caller. Unknown keys, hidden reasoning keys, nested
 * secrets, and non-JSON values are removed. The caller still decides whether
 * code sharing is allowed before sending `code` to any remote service.
 */
export function evidencePacket(input = {}, {limits = {}} = {}) {
  const source = objectValue(input);
  const bounds = {...EVIDENCE_PACKET_LIMITS};
  for (const key of Object.keys(bounds)) {
    const requested = Number(limits[key]);
    if (Number.isFinite(requested) && requested > 0) {
      bounds[key] = Math.min(bounds[key], Math.max(1, Math.trunc(requested)));
    }
  }
  const packet = {};
  for (const key of STRING_FIELDS) {
    if (!Object.hasOwn(source, key)) continue;
    const raw = fieldValue(key, source[key]);
    const clean = key === 'code' ? clipped(raw, bounds[key]) : singleLine(raw, bounds[key]);
    if (clean) packet[key] = clean;
  }
  if (Object.hasOwn(source, 'hintsUsed')) {
    const raw = Number(source.hintsUsed);
    if (Number.isFinite(raw) && raw >= 0) {
      packet.hintsUsed = Math.min(bounds.hintsUsed, Math.trunc(raw));
    }
  }
  return packet;
}

/** The shared policy for hosted, local, and offline coaches. */
export function coachPolicy() {
  return Object.freeze({
    name: 'Codefield Coach 2.0',
    version: 1,
    levels: HINT_LEVELS,
    rules: Object.freeze([
      Object.freeze({id: 'ask-before-tell', text: 'Ask one question before telling the learner the answer.'}),
      Object.freeze({id: 'evidence-pointer', text: 'Point and Plan hints must name a line, failed test, value change, trace step, or concept.'}),
      Object.freeze({id: 'hint-ladder', text: 'Use Clarify, Point, Plan, Reveal in order.'}),
      Object.freeze({id: 'no-reveal-skip', text: 'Never skip to a complete answer for a graded task. Reveal needs at least one attempt and an explicit Reveal choice.'}),
      Object.freeze({id: 'evidence-authority', text: 'Tests, trace facts, and the learner code are the authority. AI output never proves correctness.'}),
      Object.freeze({id: 'works-without-ai', text: 'Deterministic hints, examples, tests, and the offline coach must work with AI off.'}),
      Object.freeze({id: 'bounded-context', text: 'Send only the allowlisted evidence packet and keep code off remote services unless sharing is on.'})
    ]),
    maxPacketLimits: EVIDENCE_PACKET_LIMITS
  });
}
