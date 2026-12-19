import test from 'node:test';
import assert from 'node:assert/strict';

import {
  EVIDENCE_PACKET_LIMITS,
  HINT_LEVELS,
  buildHintLadder,
  coachPolicy,
  evidencePacket,
  nextHint
} from '../app/hint-ladder.js';
import {graduatedHints, hintLadder, hintState} from '../app/practice-hints.js';

test('the four hint levels and coach policy are explicit and deterministic', () => {
  assert.deepEqual(HINT_LEVELS.map(level => level.id), ['clarify', 'point', 'plan', 'reveal']);
  assert.deepEqual(HINT_LEVELS.map(level => level.label), ['Clarify', 'Point', 'Plan', 'Reveal']);
  const policy = coachPolicy();
  assert.equal(policy.name, 'Codefield Coach 2.0');
  const ids = policy.rules.map(rule => rule.id);
  assert.deepEqual(ids, ['ask-before-tell', 'evidence-pointer', 'hint-ladder', 'no-reveal-skip', 'evidence-authority', 'works-without-ai', 'bounded-context']);
  const text = policy.rules.map(rule => rule.text).join(' ');
  assert.match(text, /Ask one question before telling/);
  assert.match(text, /Reveal needs at least one attempt/);
  assert.match(text, /Tests, trace facts/);
  assert.match(text, /with AI off/);
  assert.equal(Object.isFrozen(policy), true);
});

test('structured hints keep their Clarify, Point, Plan, and Reveal levels', () => {
  const ladder = buildHintLadder({
    prompt: 'Return the sum of the list.',
    hints: [
      {level: 'plan', text: 'Keep a running total.'},
      {level: 'clarify', text: 'Add every number in values once.'},
      {level: 'point', title: 'Point', text: 'Inspect the loop bound on line 3.'},
      {level: 'reveal', text: 'return sum(values)'}
    ],
    evidence: {line: 3, input: 'values = [1, 2]', output: '2'},
    solutionAvailable: true
  });
  assert.deepEqual(ladder.levels.map(entry => entry.id), ['clarify', 'point', 'plan', 'reveal']);
  assert.deepEqual(ladder.levels.map(entry => entry.step), [1, 2, 3, 4]);
  assert.equal(ladder.byLevel.clarify.text, 'Add every number in values once.');
  assert.equal(ladder.byLevel.point.text, 'Inspect the loop bound on line 3.');
  assert.equal(ladder.byLevel.plan.text, 'Keep a running total.');
  assert.equal(ladder.byLevel.reveal.text, 'return sum(values)');
  assert.equal(ladder.byLevel.reveal.requiresAttempt, true);
  assert.equal(ladder.byLevel.reveal.available, true);
  assert.match(ladder.byLevel.point.evidence, /line 3/);
  assert.match(ladder.byLevel.clarify.evidence, /input values = \[1, 2\]/);
});

test('free-form hints fill Clarify, Point, and Plan without dropping extra hints', () => {
  const ladder = buildHintLadder({
    prompt: 'Find the first duplicate.',
    hints: ['Idea: track seen values.', 'Invariant: a repeat means seen already has it.', 'Steps: scan once and store each value.'],
    evidence: {input: 'nums = [4, 4]', output: '0'}
  });
  assert.match(ladder.byLevel.clarify.text, /Clarify the goal: Find the first duplicate/);
  assert.match(ladder.byLevel.clarify.text, /input nums = \[4, 4\]/);
  assert.equal(ladder.byLevel.point.text, 'Idea: track seen values.');
  assert.equal(ladder.byLevel.plan.text, 'Invariant: a repeat means seen already has it. Steps: scan once and store each value.');
  assert.equal(ladder.byLevel.reveal.available, false);

  const bare = buildHintLadder({hints: ['First hint', 'Second hint', 'Third hint']});
  assert.equal(bare.byLevel.clarify.text, 'First hint');
  assert.equal(bare.byLevel.point.text, 'Second hint');
  assert.equal(bare.byLevel.plan.text, 'Third hint');
});

test('missing hints synthesize bounded point and plan prompts only from real evidence', () => {
  const withEvidence = buildHintLadder({
    prompt: 'Fix the loop.',
    evidence: {line: 7, conceptId: 'tracing-state', test: 'sum([]) === 0', detail: 'last item skipped'}
  });
  assert.match(withEvidence.byLevel.point.text, /Inspect line 7; concept tracing-state/);
  assert.match(withEvidence.byLevel.point.text, /What changes there/);
  assert.match(withEvidence.byLevel.plan.text, /failed|test sum\(\[\]\) === 0/);
  assert.equal(withEvidence.byLevel.reveal.available, false);

  const empty = buildHintLadder({});
  assert.equal(empty.byLevel.clarify.available, true);
  assert.equal(empty.byLevel.point.available, false);
  assert.equal(empty.byLevel.plan.available, false);
  assert.equal(empty.byLevel.reveal.available, false);
});

test('reveal needs an available solution, one attempt, and an explicit Reveal choice', () => {
  const ladder = buildHintLadder({
    prompt: 'Sum a list.',
    hints: ['Use a total.', 'Start at zero.', 'Add each value.'],
    solution: 'return values.reduce((a, b) => a + b, 0)',
    solutionAvailable: true
  });
  assert.equal(nextHint({ladder, given: 0}).level, 'clarify');
  assert.equal(nextHint({ladder, given: 1}).level, 'point');
  assert.equal(nextHint({ladder, given: 2}).level, 'plan');
  const unopenedReveal = nextHint({ladder, given: 3});
  assert.equal(unopenedReveal.done, false);
  assert.equal(unopenedReveal.blocked, true);
  assert.equal(unopenedReveal.level, 'reveal');
  assert.equal(nextHint({ladder, given: 0}).ok, true);
  assert.equal(nextHint({ladder, given: 0}).nextGiven, 1);

  const noAttempt = nextHint({ladder, given: 3, attempts: 0, revealed: true});
  assert.equal(noAttempt.ok, false);
  assert.equal(noAttempt.blocked, true);
  assert.match(noAttempt.reason, /Try the task once before revealing/);

  const notChosen = nextHint({ladder, given: 3, attempts: 2, revealed: false});
  assert.equal(notChosen.ok, false);
  assert.match(notChosen.reason, /Reveal is locked/);

  const stringChoice = nextHint({ladder, given: 3, attempts: 1, revealed: 'yes'});
  assert.equal(stringChoice.ok, false);

  const allowed = nextHint({ladder, given: 3, attempts: 1, revealed: true});
  assert.equal(allowed.ok, true);
  assert.equal(allowed.level, 'reveal');
  assert.equal(allowed.requiresAttempt, true);
  assert.equal(allowed.nextGiven, 4);
  assert.match(allowed.reason, /Worth a Retry/);

  const exhausted = nextHint({ladder, given: 4, attempts: 1, revealed: true});
  assert.equal(exhausted.ok, false);
  assert.equal(exhausted.done, true);
  assert.match(exhausted.reason, /All hints have been shown/);
});

test('unavailable hints block with a plain reason instead of inventing content', () => {
  const ladder = buildHintLadder({prompt: 'No hints here', solutionAvailable: true});
  const blockedPoint = nextHint({ladder, given: 1, attempts: 1, revealed: true});
  assert.equal(blockedPoint.ok, false);
  assert.equal(blockedPoint.level, 'point');
  assert.match(blockedPoint.reason, /not available/);
  assert.equal(nextHint({ladder, given: 3, attempts: 1, revealed: true}).ok, false);
  assert.equal(nextHint({ladder: {}, given: 0}).done, true);
  assert.equal(nextHint().done, true);
});

test('evidencePacket keeps only allowlisted fields, bounds them, and strips hidden reasoning', () => {
  const hugeCode = 'x = 1\n'.repeat(1200);
  const input = {
    lessonId: 'arrays-loops',
    conceptId: 'arrays-and-loops',
    code: hugeCode,
    output: 'line 1\r\nline 2',
    traceSummary: 'step 3: total 10',
    failedTest: {
      name: 'empty list',
      expected: '0',
      actual: 'undefined',
      reasoning: 'secret chain of thought',
      chainOfThought: 'hidden',
      nested: {systemPrompt: 'do not send', ok: 'kept'}
    },
    prediction: '43',
    hintsUsed: 200,
    milestone: 'Milestone 2',
    chainOfThought: 'must not leave',
    reasoning: 'must not leave',
    systemPrompt: 'must not leave',
    secret: 'sk-live-do-not-send',
    unexpected: 'drop me'
  };
  const packet = evidencePacket(input);
  assert.deepEqual(Object.keys(packet).sort(), ['code', 'conceptId', 'failedTest', 'hintsUsed', 'lessonId', 'milestone', 'output', 'prediction', 'traceSummary'].sort());
  assert.equal(packet.lessonId, 'arrays-loops');
  assert.equal(packet.hintsUsed, EVIDENCE_PACKET_LIMITS.hintsUsed);
  assert.equal(packet.code.length, EVIDENCE_PACKET_LIMITS.code);
  assert.equal(packet.code.endsWith('…'), true);
  assert.equal(packet.code.includes('\r'), false);
  assert.equal(packet.output, 'line 1 line 2');
  assert.match(packet.failedTest, /empty list/);
  assert.equal(packet.failedTest.includes('do not send'), false);
  assert.equal(packet.failedTest.includes('secret chain of thought'), false);
  assert.equal(packet.failedTest.includes('systemPrompt'), false);
  assert.equal('reasoning' in packet, false);
  assert.equal('chainOfThought' in packet, false);
  assert.equal('secret' in packet, false);
  assert.equal('unexpected' in packet, false);
  assert.equal(JSON.stringify(packet).includes('sk-live'), false);
  assert.equal(JSON.stringify(packet).includes('must not leave'), false);

  const tiny = evidencePacket({code: 'abcdefghij', output: 'abcdefghij', hintsUsed: 3}, {limits: {code: 5, output: 99, hintsUsed: 2}});
  assert.equal(tiny.code.length, 5);
  assert.equal(tiny.output.length, 10);
  assert.equal(tiny.hintsUsed, 2);
  assert.deepEqual(evidencePacket({unknown: 'x'}), {});
  assert.deepEqual(evidencePacket({output: '   ', code: '', hintsUsed: -1}), {});
  assert.deepEqual(evidencePacket({failedTest: {name: 'works', chainOfThought: 'drop'}}), {failedTest: '{"name":"works"}'});
});

test('practice problems gain a four-level ladder without changing LC05 hints', () => {
  const problem = {
    slug: 'cf-reserve-floor',
    statement: 'Return the starting reserve that keeps the balance at or above zero.',
    solution: 'function reserveFloor(values) { let total = 0; let lowest = 0; for (const v of values) { total += v; lowest = Math.min(lowest, total); } return -lowest; }'
  };
  const old = graduatedHints(problem);
  assert.equal(old.length, 3);
  assert.deepEqual(old.map(hint => hint.title), ['Idea', 'Invariant', 'Steps']);
  assert.equal(hintState(problem, 2).visible.length, 2);

  const ladder = hintLadder(problem, {evidence: {input: '[-2, 3, -4]', output: '3'}});
  assert.deepEqual(ladder.levels.map(entry => entry.id), ['clarify', 'point', 'plan', 'reveal']);
  assert.match(ladder.byLevel.clarify.text, /Clarify the goal: Return the starting reserve/);
  assert.match(ladder.byLevel.point.text, /Follow the running balance from the start/);
  assert.match(ladder.byLevel.plan.text, /Raising the starting reserve shifts every later balance/);
  assert.match(ladder.byLevel.plan.text, /Keep a running balance and the lowest balance seen/);
  assert.equal(ladder.byLevel.reveal.available, true);
  assert.match(ladder.byLevel.reveal.text, /lowest = Math\.min/);
  assert.equal(nextHint({ladder, given: 3, attempts: 0, revealed: true}).ok, false);
  assert.equal(nextHint({ladder, given: 3, attempts: 1, revealed: true}).ok, true);

  const noSolution = hintLadder({slug: 'two-sum', statement: 'Find two indexes.', hints: ['Use a map.', 'Store indexes.']});
  assert.match(noSolution.byLevel.clarify.text, /Clarify the goal: Find two indexes/);
  assert.equal(noSolution.byLevel.point.text, 'Use a map.');
  assert.equal(noSolution.byLevel.plan.text, 'Store indexes.');
  assert.equal(noSolution.byLevel.reveal.available, false);
});
