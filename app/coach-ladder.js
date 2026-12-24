// Coach 2.0 wiring (LD09): the hint ladder, the allowlisted evidence packet,
// and the coach policy used by the coach UI in Learn and Practice.
//
// The app already has deterministic hint ladders (app/hint-ladder.js) and the
// problem hint adapter (app/practice-hints.js). This module joins them to the
// coach context that app/ai.js builds, without sending anything that is not
// allowlisted.

import {
  buildHintLadder,
  coachPolicy,
  evidencePacket,
  nextHint
} from './hint-ladder.js';

export const COACH_LADDER_LIMIT = 4;

function clean(value, limit = 300) {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, limit);
}

/**
 * Allowlisted evidence packet for a coach context. Code is included only when
 * the learner allowed sharing; the practice attempt count steers the ladder.
 */
export function coachEvidencePacket(context = {}, {includeCode = true} = {}) {
  const source = context && typeof context === 'object' ? context : {};
  const raw = {
    lessonId: source.lessonId || source.slug || '',
    conceptId: source.conceptId || '',
    code: includeCode ? source.code || '' : '',
    output: source.output || '',
    failedTest: source.failedTest || '',
    prediction: source.prediction || '',
    milestone: source.milestone || ''
  };
  if (Number(source.hintsUsed) > 0) raw.hintsUsed = Number(source.hintsUsed);
  return evidencePacket(raw);
}

/**
 * The next allowed hint for the coach: Clarify, Point, Plan, Reveal in order.
 * Reveal stays blocked until there is at least one attempt and an explicit
 * reveal choice, exactly like the Practice hint ladder.
 */
export function coachHintStep({
  prompt = '',
  hints = [],
  evidence = {},
  solution = '',
  solutionAvailable = false,
  given = 0,
  attempts = 0,
  revealed = false
} = {}) {
  const ladder = buildHintLadder({prompt, hints, evidence, solution, solutionAvailable});
  const step = nextHint({ladder, given, attempts, revealed});
  return {ladder, step};
}

/** One bounded line of the ladder state for the coach system prompt. */
export function coachLadderBrief({given = 0, attempts = 0, revealed = false} = {}) {
  const policy = coachPolicy();
  const count = Math.max(0, Math.min(COACH_LADDER_LIMIT, Math.trunc(Number(given) || 0)));
  const level = policy.levels[count]?.id || 'done';
  const attempt = Math.max(0, Math.trunc(Number(attempts) || 0));
  return clean(
    `ladder=${level} given=${count} attempts=${attempt} reveal=${revealed ? 'shown' : 'locked'}; ` +
      'use Clarify, Point, Plan, Reveal in order; never skip to a complete answer without an attempt and an explicit Reveal choice',
    400
  );
}

/** Extra system-prompt lines for a lesson or practice coach context. */
export function coachLadderContext(context = {}) {
  const source = context && typeof context === 'object' ? context : {};
  const lines = [];
  const ladder = source.ladder || {};
  if (ladder.given || ladder.attempts || ladder.prompt) {
    lines.push(coachLadderBrief({given: ladder.given, attempts: ladder.attempts, revealed: ladder.revealed}));
  }
  const packet = source.evidencePacket;
  if (packet && typeof packet === 'object' && Object.keys(packet).length) {
    lines.push(`Evidence packet (allowlisted): ${clean(JSON.stringify(packet), 1200)}`);
  }
  return lines.join('\n');
}

/**
 * Build a lesson ladder from a Learn lesson and its checkpoint. The checkpoint
 * hints and the lesson's v2 `hints` are both used; the ladder never hides a
 * published hint.
 */
export function lessonLadder(lesson = {}, {attempts = 0, given = 0, revealed = false, failedTest = ''} = {}) {
  const checkpoint = lesson?.checkpoint || {};
  const prompt = clean(
    checkpoint.prompt || lesson?.prompt || lesson?.summary || lesson?.title || '',
    500
  );
  const hints = [
    ...(Array.isArray(lesson?.hints) ? lesson.hints : []),
    ...(Array.isArray(checkpoint.hints) ? checkpoint.hints : [])
  ];
  const solution = checkpoint.solution || lesson?.solution || '';
  return coachHintStep({
    prompt,
    hints,
    evidence: {conceptId: clean(lesson?.conceptId || '', 80), failedTest, output: '', input: ''},
    solution,
    solutionAvailable: Boolean(solution),
    given,
    attempts,
    revealed
  });
}
