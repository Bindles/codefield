import test from 'node:test';
import assert from 'node:assert/strict';

import {
  LEDGER_KINDS,
  RECALL_CARD_KINDS,
  RECALL_CARD_KIND_LABELS,
  RECALL_LEGACY_STORAGE_KEY,
  RECALL_REVIEW_LOG_LIMIT,
  RECALL_STORAGE_KEY,
  buildLedgerCards,
  buildRecallCards,
  captureBugOutcome,
  captureCheckpointOutcome,
  captureTestOutcome,
  captureQuizAnswer,
  completedLessonIds,
  formatRecallInterval,
  historyDays,
  isOpenRecallCard,
  loadRecallState,
  newRecallCards,
  normalizeRecallState,
  previewReviewInterval,
  questionFingerprint,
  recallCardId,
  recallEvidenceInput,
  reconcileRecallCards,
  recordRecallEvidence,
  recallCardKindLabel,
  recallQueue,
  recallSummary,
  recordRecallChoice,
  reviewRecallCard,
  saveRecallState
} from '../app/recall-model.js';
import {listLearningEvidence} from '../app/learning-evidence.js';
import {readLearnerState} from '../app/learner-state.js';

const now = new Date(2026, 11, 2, 12, 0, 0).getTime();
const day = 24 * 60 * 60 * 1000;

const lessons = [
  {
    id: 'arrays',
    track: 'core',
    title: 'Arrays in order',
    minutes: 8,
    sections: [
      {type: 'prose', html: '<p>Intro.</p>'},
      {type: 'quiz', question: 'Which index is last?', options: ['n', 'n - 1', 'n + 1'], answer: 1, explain: 'Indexes stop at n - 1.'}
    ]
  },
  {
    id: 'strings',
    track: 'core',
    title: 'Strings that work',
    minutes: 10,
    sections: [
      {type: 'quiz', question: 'What does single quoting do?', options: ['Interpolates', 'Stays literal'], answer: 1, explain: 'Single quotes are literal.'},
      {type: 'quiz', question: 'What does strip do?', options: ['Trims whitespace', 'Uppercases'], answer: 0, explain: 'strip removes surrounding whitespace.'}
    ]
  },
  {
    id: 'ruby-hello',
    track: 'ruby',
    title: 'Hello, Ruby',
    minutes: 8,
    sections: [
      {type: 'quiz', question: 'Which prints quotes?', options: ['puts', 'p'], answer: 1, explain: 'p keeps the programmer representation.'}
    ]
  }
];

const tracks = [
  {id: 'core', title: 'Programming fundamentals'},
  {id: 'ruby', title: 'The Ruby path', language: 'ruby'}
];

function storageHarness() {
  const data = new Map();
  return {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, String(value)),
    data
  };
}

test('builds stable recall cards from quiz sections only', () => {
  const cards = buildRecallCards(lessons, tracks);
  assert.equal(cards.length, 4);
  assert.equal(cards[0].id, 'arrays::q1');
  assert.equal(cards[0].lessonTitle, 'Arrays in order');
  assert.equal(cards[0].trackTitle, 'Programming fundamentals');
  assert.equal(cards[0].answer, 1);
  assert.equal(cards[0].language, '');
  assert.equal(cards[3].language, 'ruby');
  assert.equal(cards[3].trackId, 'ruby');
  assert.equal(cards.every(card => card.question && card.options.length >= 2), true);
  assert.equal(recallCardId('arrays', 1), 'arrays::q1');
});

test('completed lessons seed a deck across language keys', () => {
  const completed = completedLessonIds({
    completed: {
      'arrays:javascript': now,
      'strings:course': now,
      'ruby-hello:ruby:course': now
    }
  });
  assert.deepEqual([...completed].sort(), ['arrays', 'ruby-hello', 'strings']);
  const cards = buildRecallCards(lessons, tracks);
  const state = loadRecallState(storageHarness());
  assert.equal(newRecallCards(state, cards, {completedIds: completed}).length, 4);
  assert.equal(newRecallCards(state, cards, {completedIds: new Set()}).length, 0);
});

test('captures quiz answers locally and keeps a wrong card available', () => {
  const storage = storageHarness();
  const first = captureQuizAnswer(storage, 'arrays::q1', 0, false, now);
  assert.equal(first.card.attempts, 1);
  assert.equal(first.card.lastResult, 'wrong');
  assert.equal(first.card.dueAt, 0);
  assert.equal(storage.data.has(RECALL_STORAGE_KEY), true);
  const state = loadRecallState(storage);
  assert.equal(state.cards['arrays::q1'].seen, true);
  const second = captureQuizAnswer(storage, 'arrays::q1', 1, true, now + 1000);
  assert.equal(second.card.attempts, 2);
  assert.equal(second.card.correct, 1);
  assert.equal(second.card.lastResult, 'correct');
});

test('queues due reviews before wrong answers and respects the session limit', () => {
  const cards = buildRecallCards(lessons, tracks);
  const state = normalizeRecallState({cards: {}, history: {}});
  recordRecallChoice(state, 'strings::q0', 0, false, now);
  recordRecallChoice(state, 'strings::q1', 0, true, now);
  reviewRecallCard(state, 'arrays::q1', 'good', now - 3 * day);
  const queue = recallQueue(state, cards, {scope: 'all', now, limit: 2});
  assert.deepEqual(queue.map(card => card.id), ['arrays::q1', 'strings::q0']);
  assert.equal(queue.length, 2);
  assert.equal(newRecallCards(state, cards, {scope: 'all'})[0].id, 'strings::q0');
});

test('puts the current lesson ahead of untouched cards in a new queue', () => {
  const cards = buildRecallCards(lessons, tracks);
  const state = normalizeRecallState({cards: {}, history: {}});
  const queue = recallQueue(state, cards, {scope: 'all', priorityLessonId: 'strings', now, limit: 4});
  assert.deepEqual(queue.map(card => card.id), ['strings::q0', 'strings::q1', 'arrays::q1', 'ruby-hello::q0']);
  const one = recallQueue(state, cards, {scope: 'all', priorityLessonId: 'ruby-hello', now, limit: 1});
  assert.deepEqual(one.map(card => card.id), ['ruby-hello::q0']);
});

test('ratings schedule again, hard, good and easy with sensible intervals', () => {
  const cards = buildRecallCards(lessons, tracks);
  const base = recordRecallChoice(normalizeRecallState(), 'arrays::q1', 1, true, now);
  assert.equal(base.attempts, 1);

  const goodState = normalizeRecallState();
  recordRecallChoice(goodState, 'arrays::q1', 1, true, now);
  const good = reviewRecallCard(goodState, 'arrays::q1', 'good', now);
  assert.equal(good.intervalMinutes, 2880);
  assert.equal(good.repetitions, 1);
  assert.equal(good.ease, 2.5);
  assert.equal(good.dueAt, now + 2 * day);
  const secondGood = reviewRecallCard(goodState, 'arrays::q1', 'good', now + 2 * day);
  assert.equal(secondGood.intervalMinutes, 5760);
  assert.equal(secondGood.repetitions, 2);

  const hardState = normalizeRecallState();
  recordRecallChoice(hardState, 'arrays::q1', 1, true, now);
  const hard = reviewRecallCard(hardState, 'arrays::q1', 'hard', now);
  assert.equal(hard.intervalMinutes, 1440);
  assert.ok(hard.ease < 2.5);

  const easyState = normalizeRecallState();
  recordRecallChoice(easyState, 'arrays::q1', 1, true, now);
  const easy = reviewRecallCard(easyState, 'arrays::q1', 'easy', now);
  assert.equal(easy.intervalMinutes, 5760);
  assert.ok(easy.ease > 2.5);

  const againState = normalizeRecallState();
  recordRecallChoice(againState, 'arrays::q1', 1, true, now);
  reviewRecallCard(againState, 'arrays::q1', 'good', now - day);
  const again = reviewRecallCard(againState, 'arrays::q1', 'again', now);
  assert.equal(again.intervalMinutes, 10);
  assert.equal(again.repetitions, 0);
  assert.equal(again.lapses, 1);
  assert.equal(again.dueAt, now + 10 * 60 * 1000);
  assert.equal(previewReviewInterval(againState, 'arrays::q1', 'easy'), 5760);
});

test('summary and seven-day history describe the current memory loop', () => {
  const state = normalizeRecallState();
  recordRecallChoice(state, 'arrays::q1', 1, true, now);
  reviewRecallCard(state, 'arrays::q1', 'good', now);
  const cards = buildRecallCards(lessons, tracks);
  const summary = recallSummary(state, cards, {scope: 'all', now});
  assert.equal(summary.available, 4);
  assert.equal(summary.due, 0);
  assert.equal(summary.new, 3);
  assert.equal(summary.reviewedToday, 1);
  assert.equal(summary.history.at(-1).count, 1);
  assert.equal(summary.history.at(-1).isToday, true);
  assert.ok(summary.nextDueAt > now);
  assert.equal(formatRecallInterval((summary.nextDueAt - now) / (60 * 1000)), '2d');
  assert.equal(historyDays(state, 7, now).length, 7);
});

test('checkpoint, bug and failed-test evidence share one ledger', () => {
  const storage = storageHarness();
  const checkpoint = captureCheckpointOutcome(storage, {
    lessonId: 'arrays',
    lessonTitle: 'Arrays in order',
    language: 'javascript',
    prompt: 'Add up the prices.',
    passed: false,
    detail: 'Expected 26; got 0.',
    now
  });
  assert.equal(checkpoint.saved, true);
  assert.equal(checkpoint.card.kind, 'checkpoint');
  assert.match(checkpoint.card.prompt, /has not passed yet/);
  assert.match(checkpoint.card.answerText, /Expected 26/);
  const duplicate = captureCheckpointOutcome(storage, {
    lessonId: 'arrays',
    lessonTitle: 'Arrays in order',
    language: 'javascript',
    prompt: 'Add up the prices.',
    passed: false,
    now: now + 60 * 1000
  });
  assert.equal(duplicate, null);
  const passed = captureCheckpointOutcome(storage, {
    lessonId: 'arrays',
    lessonTitle: 'Arrays in order',
    language: 'javascript',
    prompt: 'Add up the prices.',
    passed: true,
    now: now + 21 * 60 * 1000
  });
  assert.equal(passed.card.lastResult, 'correct');

  const tests = captureTestOutcome(storage, {
    slug: 'two-sum',
    title: 'Two Sum',
    language: 'javascript',
    passed: false,
    failed: ['case 1: input [2,7] expected [0,1] actual [1,0]'],
    now: now + 25 * 60 * 1000
  });
  assert.equal(tests.card.kind, 'problem');
  assert.match(tests.card.answerText, /Failing case/);
  assert.match(tests.card.href, /two-sum/);

  const bug = captureBugOutcome(storage, {
    packId: 'js-off-by-one-sum',
    title: 'The loop that reads past the end',
    language: 'javascript',
    passed: false,
    diagnosisMatched: true,
    reference: 'Use < instead of <=.',
    now: now + 30 * 60 * 1000
  });
  assert.equal(bug.entry.kind, 'bug');
  assert.equal(bug.card.answerText, 'Use < instead of <=.');

  const state = loadRecallState(storage);
  assert.equal(state.version, 2);
  assert.equal(state.evidence.length, 4);
  const ledger = buildLedgerCards(state);
  assert.deepEqual(ledger.map(card => card.kind).sort(), ['bug', 'checkpoint', 'problem']);
  assert.equal(ledger.every(card => card.always === true), true);
  const summary = recallSummary(state, ledger, {scope: 'all', now: now + 31 * 60 * 1000});
  assert.equal(summary.available, 3);
  assert.equal(summary.new, 3);
});

 test('legacy v1 state still loads after the v2 upgrade', () => {
  const storage = storageHarness();
  storage.setItem(RECALL_LEGACY_STORAGE_KEY, JSON.stringify({
    version: 1,
    cards: {'arrays::q1': {attempts: 2, correct: 1, lastResult: 'wrong'}},
    history: {'2026-12-02': 1}
  }));
  const state = loadRecallState(storage);
  assert.equal(state.version, 2);
  assert.equal(state.cards['arrays::q1'].attempts, 2);
  assert.equal(state.history['2026-12-02'], 1);
  assert.deepEqual(state.evidence, []);
});

 test('storage round-trips cards, notes and history defensively', () => {
  const storage = storageHarness();
  const state = normalizeRecallState();
  recordRecallChoice(state, 'arrays::q1', 1, true, now);
  reviewRecallCard(state, 'arrays::q1', 'good', now);
  state.cards['arrays::q1'].note = '  The last index is n minus one.  ';
  assert.equal(saveRecallState(storage, state), true);
  const loaded = loadRecallState(storage);
  assert.equal(loaded.cards['arrays::q1'].note, 'The last index is n minus one.');
  assert.equal(loaded.cards['arrays::q1'].repetitions, 1);
  assert.equal(Object.keys(loaded.history).length, 1);

  const broken = normalizeRecallState({
    cards: {
      good: {attempts: 2, correct: 99, ease: 99, lastResult: 'wrong', note: 'x'.repeat(300)},
      bad: null,
      '': {attempts: 1}
    },
    history: {'2026-12-02': 2, nonsense: 4}
  });
  assert.equal(broken.cards.good.correct, 2);
  assert.equal(broken.cards.good.ease, 3);
  assert.equal(broken.cards.good.note.length, 240);
  assert.equal(broken.history.nonsense, undefined);
  assert.equal(broken.history['2026-12-02'], 2);
});

test('recall v2 exports card kinds, labels, and preserves concept metadata', () => {
  assert.deepEqual(LEDGER_KINDS, ['quiz', 'checkpoint', 'bug', 'problem']);
  for (const kind of ['quiz', 'predict', 'next-step', 'spot-bug', 'write', 'explain', 'checkpoint', 'bug', 'problem']) {
    assert.equal(RECALL_CARD_KINDS.includes(kind), true, kind);
  }
  assert.equal(recallCardKindLabel('predict'), 'PREDICTION RECALL');
  assert.equal(recallCardKindLabel('next-step'), 'NEXT-STEP RECALL');
  assert.equal(recallCardKindLabel('spot-bug'), 'BUG RECALL');
  assert.equal(recallCardKindLabel('write'), 'WRITE-FROM-MEMORY RECALL');
  assert.equal(recallCardKindLabel('explain'), 'EXPLANATION RECALL');
  assert.equal(recallCardKindLabel('quiz'), '');
  assert.equal(recallCardKindLabel('unknown'), '');
  assert.equal(Object.keys(RECALL_CARD_KIND_LABELS).length, 8);

  const state = normalizeRecallState({
    cards: {
      'predict-card': {kind: 'predict', attempts: 1, correct: 0, sourceId: 'reading-code', conceptId: 'predict-before-run'},
      'legacy-card': {kind: 'quiz', attempts: 2, correct: 1}
    }
  });
  assert.equal(state.cards['predict-card'].kind, 'predict');
  assert.equal(state.cards['predict-card'].sourceId, 'reading-code');
  assert.equal(state.cards['predict-card'].conceptId, 'predict-before-run');
  assert.equal(state.cards['legacy-card'].kind, 'quiz');
  assert.equal(state.cards['legacy-card'].sourceId, '');
  assert.equal(state.cards['legacy-card'].conceptId, '');
});

test('choice and open behavior follows card kind and options', () => {
  assert.equal(isOpenRecallCard({kind: 'quiz', options: ['a', 'b'], answer: 0}), false);
  assert.equal(isOpenRecallCard({kind: 'predict', options: ['a', 'b'], answer: 1}), false);
  assert.equal(isOpenRecallCard({kind: 'next-step', options: ['a', 'b'], answer: 0}), false);
  assert.equal(isOpenRecallCard({kind: 'predict', options: [], answer: -1}), true);
  assert.equal(isOpenRecallCard({kind: 'next-step', options: ['only one'], answer: 0}), true);
  assert.equal(isOpenRecallCard({kind: 'predict', options: ['a', 'b'], answer: 5}), true);
  assert.equal(isOpenRecallCard({kind: 'spot-bug', options: [], answer: -1}), true);
  assert.equal(isOpenRecallCard({kind: 'write', options: [], answer: -1}), true);
  assert.equal(isOpenRecallCard({kind: 'explain', options: [], answer: -1}), true);
  assert.equal(isOpenRecallCard({kind: 'problem', options: [], answer: -1, open: true}), true);
  assert.equal(isOpenRecallCard({kind: 'quiz', options: ['a', 'b'], answer: 0, open: true}), true);
});

test('2.0 learning evidence becomes deduped open recall cards', () => {
  const event = (id, level, result, conceptId, sourceId, extra = {}) => ({
    id,
    kind: 'learning.evidence',
    surface: 'learn',
    targetId: `${conceptId}::${sourceId}`,
    at: '2026-12-18T10:00:00.000Z',
    meta: {conceptId, level, result, sourceId, source: 'lesson', at: '2026-12-18T10:00:00.000Z', ...extra}
  });
  const state = normalizeRecallState({cards: {}});
  state.activity = {
    a: event('a', 'predict', 'fail', 'predict-before-run', 'welcome', {detail: 'I expected 2 but saw 1.'}),
    b: event('b', 'trace', 'partial', 'tracing-state', 'reading-code'),
    c: event('c', 'debug', 'fail', 'debugging-with-tests', 'debugging-tests'),
    d: event('d', 'explain', 'fail', 'functions-and-scope', 'functions-scope'),
    e: event('e', 'transfer', 'fail', 'arrays-and-loops', 'arrays-loops'),
    f: event('f', 'predict', 'pass', 'values-and-types', 'values-types'),
    g: event('g', 'recognize', 'fail', 'run-and-read', 'reading-code'),
    h: event('h', 'predict', 'fail', 'predict-before-run', 'welcome')
  };
  const cards = buildLedgerCards(state);
  assert.equal(cards.length, 5);
  const byId = new Map(cards.map(card => [card.id, card]));
  assert.equal(byId.has('evidence::predict-before-run::predict::welcome'), true);
  assert.equal(byId.has('evidence::tracing-state::trace::reading-code'), true);
  assert.equal(byId.has('evidence::debugging-with-tests::debug::debugging-tests'), true);
  assert.equal(byId.has('evidence::functions-and-scope::explain::functions-scope'), true);
  assert.equal(byId.has('evidence::arrays-and-loops::transfer::arrays-loops'), true);
  assert.equal(byId.has('evidence::values-and-types::predict::values-types'), false);
  assert.equal(byId.has('evidence::run-and-read::recognize::reading-code'), false);

  const predict = byId.get('evidence::predict-before-run::predict::welcome');
  assert.equal(predict.kind, 'predict');
  assert.equal(predict.conceptId, 'predict-before-run');
  assert.equal(predict.sourceId, 'welcome');
  assert.equal(predict.lessonTitle, 'Predict before you run');
  assert.equal(predict.trackTitle, 'From learning evidence');
  assert.equal(predict.question, 'You did not confirm the prediction for “Predict before you run”. What happens next, and why?');
  assert.equal(predict.answerText, 'I expected 2 but saw 1.');
  assert.equal(predict.always, true);
  assert.equal(predict.open, true);
  assert.equal(isOpenRecallCard(predict), true);
  assert.equal(byId.get('evidence::tracing-state::trace::reading-code').kind, 'spot-bug');
  assert.equal(byId.get('evidence::debugging-with-tests::debug::debugging-tests').kind, 'spot-bug');
  assert.equal(byId.get('evidence::functions-and-scope::explain::functions-scope').kind, 'explain');
  assert.equal(byId.get('evidence::arrays-and-loops::transfer::arrays-loops').kind, 'write');
  assert.equal(byId.get('evidence::tracing-state::trace::reading-code').answerText.includes('Revisit'), true);

  const again = buildLedgerCards(state);
  assert.equal(again.length, 5);
  assert.deepEqual([...new Set(again.map(card => card.id))], again.map(card => card.id));
  const viaLearner = buildLedgerCards(normalizeRecallState(), {learnerState: {activity: state.activity}});
  assert.equal(viaLearner.length, 5);
  const queue = recallQueue(normalizeRecallState(), cards, {scope: 'all', now, limit: 5});
  assert.equal(queue.length, 5);
  assert.equal(queue.every(card => card.kind !== 'quiz'), true);
});

test('recall deck wires learner ledger evidence and 2.0 card labels', async () => {
  const {readFileSync} = await import('node:fs');
  const source = readFileSync(new URL('../app/recall-deck.js', import.meta.url), 'utf8');
  assert.match(source, /readLearnerState\(storage\)/);
  assert.match(source, /buildLedgerCards\(state, \{learnerState\}\)/);
  assert.match(source, /recallCardKindLabel\(card\.kind\)/);
  assert.match(source, /isOpenRecallCard\(card\)/);
  assert.doesNotMatch(source, /card\.kind !== 'quiz'/);
});

test('questionFingerprint is short, stable and ignores spacing and case', () => {
  const first = questionFingerprint('Which index is last?');
  assert.match(first, /^[0-9a-f]{8}$/);
  assert.equal(questionFingerprint('  which   index\nIS last? '), first);
  assert.notEqual(questionFingerprint('What does strip do?'), first);
  assert.equal(questionFingerprint(''), '');
  assert.equal(questionFingerprint(null), '');
  assert.equal(questionFingerprint('x'.repeat(2000)), questionFingerprint('x'.repeat(700)), 'the fingerprint is bounded');
});

test('buildRecallCards stores a prompt fingerprint on every quiz card', () => {
  const cards = buildRecallCards(lessons, tracks);
  for (const card of cards) {
    assert.equal(card.fingerprint, questionFingerprint(card.question), card.id);
    assert.equal(card.fingerprint.length, 8);
  }
});

test('quiz answers and reviews save the prompt fingerprint with the card state', () => {
  const storage = storageHarness();
  const fp = questionFingerprint('Which index is last?');
  const first = captureQuizAnswer(storage, 'arrays::q1', 0, false, now, {fingerprint: fp});
  assert.equal(first.card.fingerprint, fp);
  let loaded = loadRecallState(storage);
  assert.equal(loaded.cards['arrays::q1'].fingerprint, fp);
  reviewRecallCard(loaded, 'arrays::q1', 'good', now, {fingerprint: fp});
  saveRecallState(storage, loaded);
  loaded = loadRecallState(storage);
  assert.equal(loaded.cards['arrays::q1'].fingerprint, fp);
  assert.equal(loaded.cards['arrays::q1'].repetitions, 1);
  const bounded = normalizeRecallState({cards: {'arrays::q1': {fingerprint: 'a'.repeat(80)}}});
  assert.equal(bounded.cards['arrays::q1'].fingerprint.length, 32);
});

test('reviewRecallCard appends a bounded, normalized review log', () => {
  const fp = questionFingerprint('Which index is last?');
  const state = normalizeRecallState();
  recordRecallChoice(state, 'arrays::q1', 1, true, now, {fingerprint: fp});
  reviewRecallCard(state, 'arrays::q1', 'good', now, {fingerprint: fp});
  assert.equal(state.log.length, 1);
  assert.deepEqual({
    cardId: state.log[0].cardId,
    at: state.log[0].at,
    result: state.log[0].result,
    rating: state.log[0].rating
  }, {cardId: 'arrays::q1', at: now, result: 'correct', rating: 'good'});
  const loaded = normalizeRecallState(JSON.parse(JSON.stringify(state)));
  assert.equal(loaded.log.length, 1);
  assert.equal(loaded.log[0].result, 'correct');

  recordRecallChoice(state, 'strings::q0', 0, false, now + day);
  reviewRecallCard(state, 'strings::q0', 'again', now + day);
  assert.equal(state.log.at(-1).result, 'wrong');
  assert.equal(state.log.at(-1).rating, 'again');

  const open = normalizeRecallState();
  reviewRecallCard(open, 'open-card', 'again', now);
  assert.equal(open.log[0].result, 'wrong', 'an open card rated Again counts as a miss');
  reviewRecallCard(open, 'open-card', 'good', now + day);
  assert.equal(open.log[1].result, 'correct');

  assert.ok(RECALL_REVIEW_LOG_LIMIT > 0 && RECALL_REVIEW_LOG_LIMIT <= 1000);
  const many = Array.from({length: RECALL_REVIEW_LOG_LIMIT + 25}, (_, index) => ({
    cardId: 'card', at: now + index * 1000, result: index % 2 ? 'correct' : 'wrong', rating: 'good'
  }));
  const bounded = normalizeRecallState({log: many});
  assert.equal(bounded.log.length, RECALL_REVIEW_LOG_LIMIT);
  assert.equal(bounded.log[0].at, now + 25 * 1000, 'the oldest entries are dropped');
  assert.equal(bounded.log.at(-1).at, now + (RECALL_REVIEW_LOG_LIMIT + 24) * 1000);

  const dirty = normalizeRecallState({log: [
    {cardId: '', at: 1, result: 'correct'},
    {cardId: 'c', at: 0, result: 'correct'},
    {cardId: 'c', at: 10, result: 'maybe'},
    {cardId: 'c', at: 20, result: 'correct', rating: 'bogus'}
  ]});
  assert.equal(dirty.log.length, 1);
  assert.equal(dirty.log[0].at, 20);
  assert.equal(dirty.log[0].rating, '');
});

test('reconcileRecallCards migrates a legacy index card when the prompt fingerprint matches', () => {
  const cards = buildRecallCards(lessons, tracks);
  const movedFingerprint = questionFingerprint('What does strip do?');
  assert.equal(cards.find(card => card.id === 'strings::q1').fingerprint, movedFingerprint);
  const state = normalizeRecallState({cards: {}});
  recordRecallChoice(state, 'strings::q0', 1, true, now, {fingerprint: movedFingerprint});
  reviewRecallCard(state, 'strings::q0', 'good', now, {fingerprint: movedFingerprint});
  const report = reconcileRecallCards(state, cards);
  assert.deepEqual(report.migrated, [{from: 'strings::q0', to: 'strings::q1'}]);
  assert.equal(report.rejected.length, 0);
  assert.equal(state.cards['strings::q0'], undefined);
  assert.equal(state.cards['strings::q1'].attempts, 1);
  assert.equal(state.cards['strings::q1'].fingerprint, movedFingerprint);
  assert.equal(state.cards['strings::q1'].repetitions, 1);
  assert.deepEqual(reconcileRecallCards(state, cards), {migrated: [], rejected: []}, 'reconcile is idempotent');

  const targetBusy = normalizeRecallState({cards: {'strings::q1': {attempts: 4, correct: 4, fingerprint: movedFingerprint}}});
  targetBusy.cards['strings::q0'] = {...state.cards['strings::q1'], attempts: 1};
  const second = reconcileRecallCards(targetBusy, cards);
  assert.equal(second.migrated.length, 1);
  assert.equal(targetBusy.cards['strings::q1'].attempts, 4, 'existing progress at the new index wins');
  assert.equal(targetBusy.cards['strings::q0'], undefined);
});

test('reconcileRecallCards stamps a legacy card in place and rejects a mismatched fingerprint', () => {
  const cards = buildRecallCards(lessons, tracks);
  const legacy = normalizeRecallState({cards: {'arrays::q1': {attempts: 2, correct: 1}}});
  assert.equal(legacy.cards['arrays::q1'].fingerprint, '');
  const report = reconcileRecallCards(legacy, cards);
  assert.equal(report.migrated.length, 0);
  assert.equal(legacy.cards['arrays::q1'].fingerprint, cards.find(card => card.id === 'arrays::q1').fingerprint);
  assert.equal(legacy.cards['arrays::q1'].attempts, 2);

  const stale = normalizeRecallState();
  recordRecallChoice(stale, 'arrays::q1', 0, false, now, {fingerprint: questionFingerprint('A question that was removed')});
  const mismatch = reconcileRecallCards(stale, cards);
  assert.equal(mismatch.migrated.length, 0);
  assert.deepEqual(mismatch.rejected, [{id: 'arrays::q1', fingerprint: questionFingerprint('A question that was removed')}]);
  assert.equal(stale.cards['arrays::q1'], undefined, 'old progress is not attached to the changed prompt');
  assert.equal(reconcileRecallCards(stale, cards).rejected.length, 0, 'reconcile is idempotent');
});

test('Recall deck and Learn pass prompt fingerprints and reconcile cards on load', async () => {
  const {readFileSync} = await import('node:fs');
  const deck = readFileSync(new URL('../app/recall-deck.js', import.meta.url), 'utf8');
  const learn = readFileSync(new URL('../app/learn.js', import.meta.url), 'utf8');
  const model = readFileSync(new URL('../app/recall-model.js', import.meta.url), 'utf8');
  assert.match(model, /export function questionFingerprint\(/);
  assert.match(model, /export function reconcileRecallCards\(/);
  assert.match(deck, /reconcileRecallCards\(state, cards\)/);
  assert.match(deck, /questionFingerprint\(card\.question\)/);
  assert.match(deck, /recordRecallChoice\(state, card\.id, index, session\.correct, undefined, \{fingerprint: questionFingerprint\(card\.question\)\}\)/);
  assert.match(deck, /reviewRecallCard\(state, card\.id, chosen\.id, undefined, \{fingerprint: questionFingerprint\(card\.question\), result: session\.correct && chosen\.id !== 'again' \? 'correct' : 'wrong'\}\)/);
  assert.match(learn, /questionFingerprint\(section\.question\)/);
  assert.match(learn, /captureQuizAnswer\(storage, cardId, index, index === section\.answer, undefined, \{fingerprint: questionFingerprint\(section\.question\)\}\)/);
  assert.match(learn, /reconcileRecallCards\(recallState, recallCards\)/);
});

test('recallEvidenceInput turns a code-reading Recall card into source recall evidence', () => {
  const card = {
    id: 'evidence::debugging-with-tests::spot-bug::only-run',
    kind: 'spot-bug',
    conceptId: 'debugging-with-tests',
    evidenceLevel: 'debug',
    question: 'A debug check is still open.'
  };
  const wrong = recallEvidenceInput(card, {result: 'fail', at: '2026-12-23T10:00:00.000Z', attempt: 'a1'});
  assert.deepEqual({
    conceptId: wrong.conceptId,
    level: wrong.level,
    result: wrong.result,
    source: wrong.source,
    sourceId: wrong.sourceId
  }, {
    conceptId: 'debugging-with-tests',
    level: 'debug',
    result: 'fail',
    source: 'recall',
    sourceId: 'recall:evidence::debugging-with-tests::spot-bug::only-run:fail@a1'
  });
  assert.match(wrong.detail, /Recall spot-bug fail/);
  const right = recallEvidenceInput(card, {result: 'pass', at: '2026-12-23T10:05:00.000Z', attempt: 'a2'});
  assert.equal(right.result, 'pass');
  assert.notEqual(right.sourceId, wrong.sourceId);
  const traceLevel = recallEvidenceInput({id: 'c', kind: 'spot-bug', conceptId: 'tracing-state', evidenceLevel: 'trace'}, {result: 'fail'});
  assert.equal(traceLevel.level, 'trace');
  assert.equal(recallEvidenceInput(card, {result: 'correct'}).result, 'pass');
  assert.equal(recallEvidenceInput({id: 'plain-quiz', kind: 'quiz'}, {result: 'fail'}), null, 'a card without a concept saves no evidence');
  assert.equal(recallEvidenceInput(null, {result: 'fail'}), null);
});

test('recordRecallEvidence writes wrong and right code-reading evidence once and dedupes repeats', () => {
  const storage = storageHarness();
  const card = {
    id: 'evidence::debugging-with-tests::spot-bug::only-run',
    kind: 'spot-bug',
    conceptId: 'debugging-with-tests',
    evidenceLevel: 'debug',
    question: 'A debug check is still open.'
  };
  const first = recordRecallEvidence(storage, card, {result: 'fail', attempt: 'a1', now});
  assert.equal(first.applied, true);
  const repeat = recordRecallEvidence(storage, card, {result: 'fail', attempt: 'a1', now});
  assert.equal(repeat.applied, false);
  assert.equal(repeat.reason, 'duplicate');
  const right = recordRecallEvidence(storage, card, {result: 'pass', attempt: 'a2', now: now + 5000});
  assert.equal(right.applied, true);
  const list = listLearningEvidence(readLearnerState(storage));
  assert.deepEqual(list.map(item => item.result), ['fail', 'pass']);
  assert.deepEqual(list.map(item => item.source), ['recall', 'recall']);
  assert.deepEqual(list.map(item => item.conceptId), ['debugging-with-tests', 'debugging-with-tests']);
  assert.equal(list[0].level, 'debug');
  assert.ok(storage.getItem('codefield.learner.v1'), 'evidence goes to the shared ledger');
  assert.equal(storage.getItem('codefield.recall.v2'), null, 'evidence does not write the recall key');
  assert.equal(recordRecallEvidence(storage, {id: 'no-concept', kind: 'quiz'}, {result: 'fail'}).applied, false);
});

test('Recall deck records code-reading evidence for wrong and right answers', async () => {
  const {readFileSync} = await import('node:fs');
  const deck = readFileSync(new URL('../app/recall-deck.js', import.meta.url), 'utf8');
  assert.match(deck, /recordRecallEvidence\(storage, card/);
  assert.match(deck, /result: session\.correct \? 'pass' : 'fail'/);
  assert.match(deck, /isOpenRecallCard\(card\)/);
  assert.match(deck, /result: chosen\.id === 'again' \? 'fail' : 'pass'/);
});

test('evidence cards derive a source lesson link and close after a later passing check', () => {
  const event = (id, level, result, conceptId, sourceId, at, extra = {}) => ({
    id,
    kind: 'learning.evidence',
    at,
    targetId: `${conceptId}::${sourceId}`,
    meta: {conceptId, level, result, sourceId, source: 'lesson', at, ...extra}
  });
  const state = normalizeRecallState({cards: {}});
  state.activity = {
    failPredict: event('a', 'predict', 'fail', 'values-and-types', 'values-types::predict-1@2026-12-18T10:00:00.000Z', '2026-12-18T10:00:00.000Z'),
    passPredict: event('b', 'predict', 'pass', 'values-and-types', 'values-types::predict-1@2026-12-19T10:00:00.000Z', '2026-12-19T10:00:00.000Z'),
    openTrace: event('c', 'trace', 'fail', 'tracing-state', 'reading-code', '2026-12-18T11:00:00.000Z'),
    lowerPass: event('d', 'predict', 'pass', 'tracing-state', 'reading-code', '2026-12-19T11:00:00.000Z')
  };
  const cards = buildLedgerCards(state);
  const byId = new Map(cards.map(card => [card.id, card]));
  assert.equal(byId.has('evidence::values-and-types::predict::values-types::predict-1@2026-12-18T10:00:00.000Z'), false, 'a later pass closes the failed prediction card');
  const trace = byId.get('evidence::tracing-state::trace::reading-code');
  assert.ok(trace, 'a lower-level pass does not close a higher-level trace card');
  assert.equal(trace.lessonId, 'reading-code');
  assert.match(trace.href, /^\.\/learn\.html\?lesson=reading-code/);
});
