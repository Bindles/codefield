import test from 'node:test';
import assert from 'node:assert/strict';

import {
  COACH_LADDER_LIMIT,
  coachEvidencePacket,
  coachHintStep,
  coachLadderBrief,
  coachLadderContext,
  lessonLadder
} from '../app/coach-ladder.js';

test('the ladder brief names the next level and keeps Reveal locked', () => {
  const first = coachLadderBrief({given: 0, attempts: 0, revealed: false});
  assert.match(first, /^ladder=clarify given=0 attempts=0 reveal=locked;/);
  assert.match(first, /never skip to a complete answer/);
  assert.match(coachLadderBrief({given: 2, attempts: 1, revealed: true}), /^ladder=plan given=2 attempts=1 reveal=shown;/);
  assert.equal(coachLadderBrief({given: 99}).startsWith('ladder=done given='), true);
  assert.equal(COACH_LADDER_LIMIT, 4);
});

test('the evidence packet keeps only allowlisted fields and hides code when sharing is off', () => {
  const context = {
    lessonId: 'two-sum',
    conceptId: 'arrays-and-loops',
    code: 'print("SECRET_CODE")',
    output: 'expected 5, got 3',
    failedTest: 'handles duplicates',
    milestone: 'Count words',
    hintsUsed: 2,
    chainOfThought: 'hidden reasoning',
    unknown: 'drop me'
  };
  const shared = coachEvidencePacket(context, {includeCode: true});
  assert.equal(shared.lessonId, 'two-sum');
  assert.equal(shared.conceptId, 'arrays-and-loops');
  assert.equal(shared.code, 'print("SECRET_CODE")');
  assert.equal(shared.output, 'expected 5, got 3');
  assert.equal(shared.failedTest, 'handles duplicates');
  assert.equal(shared.milestone, 'Count words');
  assert.equal(shared.hintsUsed, 2);
  assert.equal(Object.hasOwn(shared, 'chainOfThought'), false);
  assert.equal(Object.hasOwn(shared, 'unknown'), false);

  const hidden = coachEvidencePacket(context, {includeCode: false});
  assert.equal(Object.hasOwn(hidden, 'code'), false);
  assert.equal(JSON.stringify(hidden).includes('SECRET_CODE'), false);
  assert.equal(hidden.output, 'expected 5, got 3');
  assert.deepEqual(coachEvidencePacket({}), {});
  assert.deepEqual(coachEvidencePacket(null), {});
});

test('the coach context carries the ladder state and the packet, and nothing when absent', () => {
  assert.equal(coachLadderContext({}), '');
  const text = coachLadderContext({
    ladder: {given: 1, attempts: 2, revealed: false},
    evidencePacket: {lessonId: 'two-sum', hintsUsed: 1}
  });
  assert.match(text, /ladder=point given=1 attempts=2 reveal=locked/);
  assert.match(text, /Evidence packet \(allowlisted\): \{"lessonId":"two-sum","hintsUsed":1\}/);
});

test('coachHintStep walks Clarify, Point, Plan in order and blocks Reveal before an attempt', () => {
  const hints = [
    {title: 'Idea', text: 'Use a hash map to remember seen values.'},
    {title: 'Invariant', text: 'The map holds each number and the index where it first appeared.'},
    {title: 'Steps', text: 'Loop once, check the complement, then store the index.'}
  ];
  const options = {prompt: 'Return two indexes', hints, solution: 'return []', solutionAvailable: true};
  const {ladder} = coachHintStep(options);
  assert.deepEqual(ladder.levels.map(level => level.id), ['clarify', 'point', 'plan', 'reveal']);
  assert.equal(ladder.levels[3].available, true);
  assert.equal(coachHintStep({...options, given: 0, attempts: 0}).step.level, 'clarify');
  assert.equal(coachHintStep({...options, given: 1, attempts: 0}).step.level, 'point');

  const blocked = coachHintStep({...options, given: 3, attempts: 0, revealed: true});
  assert.equal(blocked.step.ok, false);
  assert.equal(blocked.step.blocked, true);
  assert.match(blocked.step.reason, /Try the task once/);
  const noChoice = coachHintStep({...options, given: 3, attempts: 2, revealed: false});
  assert.equal(noChoice.step.ok, false);
  assert.match(noChoice.step.reason, /Choose Reveal after an attempt/);
  const reveal = coachHintStep({...options, given: 3, attempts: 1, revealed: true});
  assert.equal(reveal.step.ok, true);
  assert.equal(reveal.step.level, 'reveal');
});

test('lessonLadder uses the checkpoint prompt, lesson hints, and the checkpoint solution', () => {
  const lesson = {
    id: 'bookbot-guide',
    title: 'BookBot guide',
    summary: 'Read a file and count words.',
    conceptId: 'files-and-errors',
    hints: [{title: 'Point', text: 'Look at the open call before counting.'}],
    checkpoint: {
      prompt: 'Print the word count for a missing file.',
      hints: ['Use a try block around open.'],
      solution: 'print("Book not found")'
    }
  };
  const {ladder} = lessonLadder(lesson);
  assert.equal(ladder.prompt, 'Print the word count for a missing file.');
  assert.equal(ladder.levels[0].available, true);
  assert.equal(ladder.levels[0].text.includes('Clarify the goal'), true);
  assert.equal(ladder.levels[1].text, 'Look at the open call before counting.');
  assert.match(ladder.levels[2].text, /Use a try block around open\./);
  assert.equal(ladder.levels[3].available, true);
  assert.equal(ladder.levels[3].text, 'print("Book not found")');

  const first = lessonLadder(lesson, {attempts: 0});
  assert.equal(first.step.ok, true);
  assert.equal(first.step.level, 'clarify');
  const reveal = lessonLadder(lesson, {given: 3, attempts: 0, revealed: true});
  assert.equal(reveal.step.blocked, true);

  const empty = lessonLadder({});
  assert.equal(empty.ladder.levels[3].available, false);
  assert.equal(empty.step.ok, true);
});
