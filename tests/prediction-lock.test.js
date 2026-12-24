import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

import {
  commitPrediction,
  createPredictionLock,
  mountPredictionLock,
  predictionEvidence,
  predictionForLesson,
  predictionView,
  revealPrediction,
  skipPrediction
} from '../app/prediction-lock.js';
import {recordLearningEvidence, listLearningEvidence, evidenceByConcept} from '../app/learning-evidence.js';
import {readLearnerState, LEARNER_STATE_KEY} from '../app/learner-state.js';

const NOW = '2026-12-18T10:00:00.000Z';

function choiceConfig(overrides = {}) {
  return {
    id: 'values-types::predict-1',
    lessonId: 'values-types',
    conceptId: 'values-and-types',
    kind: 'choice',
    prompt: 'What does console.log(1 + 2) print?',
    options: ['3', '12', 'NaN'],
    answer: 0,
    explanation: 'Both sides are numbers, so + adds them.',
    ...overrides
  };
}

class FakeClassList {
  constructor(node) {
    this.node = node;
    this.values = new Set();
  }
  add(...names) { for (const name of names) this.values.add(name); }
  remove(...names) { for (const name of names) this.values.delete(name); }
  contains(name) { return this.values.has(name); }
}

class FakeNode {
  constructor(tag) {
    this.tagName = String(tag).toUpperCase();
    this.children = [];
    this.attrs = {};
    this.listeners = {};
    this.className = '';
    this.textContent = '';
    this.value = '';
    this.checked = false;
    this.disabled = false;
    this.type = '';
    this.name = '';
    this.classList = new FakeClassList(this);
  }
  append(...nodes) {
    for (const item of nodes) {
      if (item && item.tagName) this.children.push(item);
    }
  }
  replaceChildren(...nodes) { this.children = []; this.append(...nodes); }
  setAttribute(name, value) {
    this.attrs[name] = String(value);
    if (name === 'id') this.id = String(value);
  }
  getAttribute(name) { return this.attrs[name] ?? null; }
  addEventListener(type, handler) { (this.listeners[type] ||= []).push(handler); }
  dispatch(type, event = {}) {
    for (const handler of this.listeners[type] || []) handler({preventDefault() {}, ...event});
  }
  focus() {}
  querySelector(selector) {
    return this.querySelectorAll(selector)[0] || null;
  }
  querySelectorAll(selector) {
    const found = [];
    const walk = node => {
      for (const child of node.children || []) {
        if (matches(child, selector)) found.push(child);
        walk(child);
      }
    };
    walk(this);
    return found;
  }
}

function matches(node, selector) {
  if (selector.startsWith('.')) return String(node.className).split(/\s+/).includes(selector.slice(1));
  const radio = selector.match(/^input\[name="([^"]+)"\](:checked)?$/);
  if (radio) {
    if (node.tagName !== 'INPUT') return false;
    const nameOk = String(node.name || node.attrs.name || '') === radio[1];
    return nameOk && (!radio[2] || node.checked === true);
  }
  return false;
}

function installDocument() {
  const previous = globalThis.document;
  globalThis.document = {createElement: tag => new FakeNode(tag)};
  return () => {
    if (previous === undefined) delete globalThis.document;
    else globalThis.document = previous;
  };
}

function textOf(node) {
  let text = String(node.textContent || '');
  for (const child of node.children || []) text += ` ${textOf(child)}`;
  return text;
}

function findByText(node, text) {
  if (node.textContent === text) return node;
  for (const child of node.children || []) {
    const found = findByText(child, text);
    if (found) return found;
  }
  return null;
}

function allNodes(node) {
  const nodes = [node];
  for (const child of node.children || []) nodes.push(...allNodes(child));
  return nodes;
}

function fakeStorage(seed = {}) {
  const data = new Map(Object.entries(seed));
  return {
    getItem(key) { return data.has(key) ? data.get(key) : null; },
    setItem(key, value) { data.set(key, String(value)); },
    data
  };
}

test('createPredictionLock validates config and returns indexed issues', () => {
  const bad = createPredictionLock({
    conceptId: 'missing-concept',
    kind: 'guess',
    prompt: '',
    lessonId: 'x'
  });
  assert.equal(bad.ok, false);
  assert.equal(bad.lock, null);
  const paths = bad.issues.map(issue => issue.path);
  assert.deepEqual(paths, ['kind', 'prompt', 'conceptId']);
  assert.match(bad.issues[2].message, /unknown concept "missing-concept"/);

  const choice = createPredictionLock({...choiceConfig(), kind: 'choice', options: ['only'], answer: 4});
  assert.equal(choice.ok, false);
  assert.ok(choice.issues.some(issue => issue.path === 'options'));
  assert.ok(choice.issues.some(issue => issue.path === 'answer'));

  const ok = createPredictionLock(choiceConfig());
  assert.equal(ok.ok, true);
  assert.equal(ok.lock.answer, 0);
  assert.equal(ok.lock.answerText, '3');
  assert.equal(ok.lock.status, 'open');
  assert.equal(ok.lock.revealed, false);
});

test('choice locks accept a letter or an index and compare by option text', () => {
  const byLetter = createPredictionLock(choiceConfig({answer: 'B'})).lock;
  assert.equal(byLetter.answer, 1);
  assert.equal(byLetter.answerText, '12');

  const committed = commitPrediction(byLetter, 1, {now: NOW});
  assert.equal(committed.status, 'correct');
  assert.equal(committed.response, '12');
  assert.equal(committed.committedAt, NOW);
  assert.match(committed.delta, /matched/i);

  const wrong = commitPrediction(byLetter, 'C', {now: NOW});
  assert.equal(wrong.status, 'incorrect');
  assert.equal(wrong.response, 'NaN');
  assert.match(wrong.delta, /Reveal/i);
  assert.equal(wrong.revealed, false);

  const empty = commitPrediction(byLetter, '', {now: NOW});
  assert.equal(empty.status, 'open');
  assert.match(empty.delta, /Choose one option/);

  // A committed lock is stable on repeat calls.
  assert.deepEqual(commitPrediction(committed, 'Wrong', {now: NOW}), committed);
});

test('output locks trim outer whitespace, normalize CRLF, and keep the answer hidden until reveal', () => {
  const lock = createPredictionLock({
    ...choiceConfig(),
    id: 'arrays-loops::predict-1',
    lessonId: 'arrays-loops',
    conceptId: 'arrays-and-loops',
    kind: 'output',
    prompt: 'What total prints?',
    answer: '43',
    explanation: 'Add every number once.'
  }).lock;
  assert.equal(lock.answer, '43');
  assert.equal(lock.answerType, 'text');

  assert.equal(predictionEvidence(lock), null);
  assert.equal(predictionView(lock).answerText, '');
  assert.equal(predictionView(lock).explanation, '');

  const committed = commitPrediction(lock, '  43 \r\n', {now: NOW});
  assert.equal(committed.status, 'correct');
  assert.equal(committed.response, '43');

  const hidden = predictionView(committed);
  assert.equal(hidden.committed, true);
  assert.equal(hidden.revealed, false);
  assert.equal(hidden.answerText, '');
  assert.equal(hidden.explanation, '');

  const openReveal = revealPrediction(lock);
  assert.equal(openReveal.revealed, false);
  assert.match(openReveal.delta, /Lock a prediction or choose Show me/);

  const revealed = revealPrediction(committed);
  assert.equal(revealed.revealed, true);
  assert.equal(predictionView(revealed).answerText, '43');
  assert.equal(predictionView(revealed).explanation, 'Add every number once.');

  const wrong = commitPrediction(lock, '44\n', {now: NOW});
  assert.equal(wrong.status, 'incorrect');
  assert.equal(predictionEvidence(wrong).result, 'fail');
  assert.equal(predictionEvidence(committed).result, 'pass');
});

test('line locks accept a 1-based line number or line text', () => {
  const numberLock = createPredictionLock({
    ...choiceConfig(),
    kind: 'line',
    prompt: 'Which line changes total first?',
    answer: 4
  }).lock;
  assert.equal(numberLock.answer, 4);
  assert.equal(numberLock.answerType, 'line-number');
  assert.equal(numberLock.answerText, 'Line 4');
  assert.equal(commitPrediction(numberLock, 'line 4', {now: NOW}).status, 'correct');
  assert.equal(commitPrediction(numberLock, '4', {now: NOW}).status, 'correct');
  assert.equal(commitPrediction(numberLock, '  total = total + nums[i] ', {now: NOW}).status, 'incorrect');

  const textLock = createPredictionLock({
    ...choiceConfig(),
    kind: 'line',
    prompt: 'Which line changes total first?',
    answer: '  total = total + nums[i]  '
  }).lock;
  assert.equal(textLock.answerType, 'line-text');
  assert.equal(commitPrediction(textLock, 'TOTAL = TOTAL + NUMS[I]', {now: NOW}).status, 'correct');
  assert.equal(commitPrediction(textLock, '5', {now: NOW}).status, 'incorrect');
});

test('skip and empty commits behave predictably without a second scheduler', () => {
  const lock = createPredictionLock(choiceConfig()).lock;
  const emptyOutput = createPredictionLock({...choiceConfig(), kind: 'output', prompt: 'Print?', answer: '3'}).lock;
  const blank = commitPrediction(emptyOutput, '   ', {now: NOW});
  assert.equal(blank.status, 'open');
  assert.match(blank.delta, /Type a prediction/);

  const skipped = skipPrediction(lock, NOW);
  assert.equal(skipped.status, 'skipped');
  assert.equal(skipped.committedAt, NOW);
  assert.equal(skipped.revealed, false);
  assert.equal(predictionEvidence(skipped).result, 'partial');
  assert.equal(revealPrediction(skipped).revealed, true);

  const again = skipPrediction(skipped, '2026-12-19T00:00:00.000Z');
  assert.deepEqual(again, skipped);
});

test('predictionEvidence feeds the shared learner ledger with predict evidence', () => {
  const lock = createPredictionLock(choiceConfig()).lock;
  const committed = commitPrediction(lock, 0, {now: NOW});
  const evidence = predictionEvidence(committed);
  assert.deepEqual(evidence, {
    conceptId: 'values-and-types',
    level: 'predict',
    result: 'pass',
    source: 'lesson',
    sourceId: `values-types::predict-1@${NOW}`,
    detail: 'Prediction matched before reveal.'
  });
  let ledger = {};
  const recorded = recordLearningEvidence(ledger, evidence, {now: NOW});
  assert.equal(recorded.applied, true);
  ledger = recorded.state;
  assert.equal(listLearningEvidence(ledger).length, 1);
  const repeat = recordLearningEvidence(ledger, evidence, {now: NOW});
  assert.equal(repeat.applied, false);
  assert.equal(repeat.reason, 'duplicate');
});

test('predictionForLesson prefers explicit prediction data and falls back to a print quiz', () => {
  const explicit = predictionForLesson({
    id: 'values-types',
    prediction: {
      conceptId: 'values-and-types',
      kind: 'choice',
      prompt: 'What does this print?',
      options: ['x', 'y'],
      answer: 0
    },
    sections: [{type: 'quiz', question: 'What does this print?', options: ['a', 'b'], answer: 1}]
  });
  assert.equal(explicit.id, 'values-types::predict');
  assert.equal(explicit.options[0], 'x');

  const fallback = predictionForLesson({
    id: 'arrays-loops',
    sections: [
      {type: 'prose', text: 'Read first.'},
      {type: 'quiz', question: 'What does console.log(1 + 2) print?', options: ['3', '12'], answer: 0, explain: 'Addition.'}
    ]
  });
  assert.equal(fallback.id, 'arrays-loops::quiz-1');
  assert.equal(fallback.conceptId, 'arrays-and-loops');
  assert.equal(fallback.answer, 0);

  const noMatch = predictionForLesson({id: 'welcome', sections: [{type: 'quiz', question: 'Which edit runs?', options: ['a', 'b'], answer: 0}]});
  assert.equal(noMatch, null);
  const badExplicit = predictionForLesson({id: 'values-types', prediction: {kind: 'choice', prompt: 'x', conceptId: 'values-and-types', options: ['only'], answer: 0}});
  assert.equal(badExplicit, null);
});

test('mount writes ledger evidence once and never renders the answer before reveal', () => {
  const restore = installDocument();
  try {
    const storage = fakeStorage();
    const events = [];
    const host = new FakeNode('div');
    const lock = createPredictionLock(choiceConfig({answer: 1, explanation: 'Gluing text wins over addition.'})).lock;
    const mounted = mountPredictionLock(host, {lock, storage, now: () => NOW, onEvidence: (evidence, recorded) => events.push({evidence, recorded})});
    assert.ok(mounted);

    const before = textOf(host);
    assert.match(before, /PREDICT/);
    assert.doesNotMatch(before, /Gluing text wins/);
    assert.equal(allNodes(host).some(node => String(node.className).includes('is-correct')), false);
    assert.equal(allNodes(host).some(node => ['is-correct', 'is-wrong'].some(name => String(node.className).includes(name))), false);
    assert.equal(allNodes(host).some(node => Object.keys(node.attrs || {}).some(key => /answer/i.test(key))), false);

    const radio = allNodes(host).filter(node => node.tagName === 'INPUT' && node.type === 'radio')[1];
    assert.ok(radio);
    radio.checked = true;
    radio.dispatch('change');
    findByText(host, 'Lock prediction').dispatch('click');

    assert.equal(mounted.lock.status, 'correct');
    assert.equal(events.length, 1);
    assert.equal(events[0].evidence.result, 'pass');
    const ledger = readLearnerState(storage);
    const stored = listLearningEvidence(ledger);
    assert.equal(stored.length, 1);
    assert.equal(stored[0].conceptId, 'values-and-types');
    assert.equal(stored[0].level, 'predict');
    assert.equal(stored[0].result, 'pass');
    assert.ok(storage.getItem(LEARNER_STATE_KEY));

    const beforeReveal = textOf(host);
    assert.doesNotMatch(beforeReveal, /Gluing text wins/);
    assert.equal(allNodes(host).some(node => String(node.className).includes('is-correct') && node.tagName === 'LABEL'), false);

    findByText(host, 'Reveal answer').dispatch('click');
    const afterReveal = textOf(host);
    assert.match(afterReveal, /Gluing text wins/);
    assert.ok(allNodes(host).find(node => node.tagName === 'LABEL' && node.classList.contains('is-correct')));
    assert.equal(events.length, 1, 'revealing does not record a second evidence event');

    // A second mount with the same committed source is a no-op for evidence.
    const again = new FakeNode('div');
    const secondEvents = [];
    mountPredictionLock(again, {lock, storage, now: () => NOW, onEvidence: evidence => secondEvents.push(evidence)});
    assert.equal(secondEvents.length, 0);
    assert.equal(listLearningEvidence(readLearnerState(storage)).length, 1);
  } finally {
    restore();
  }
});

test('mount skips with Show me, writes partial evidence, and hides the explanation until reveal', () => {
  const restore = installDocument();
  try {
    const storage = fakeStorage();
    const events = [];
    const host = new FakeNode('div');
    const lock = createPredictionLock({
      ...choiceConfig(),
      kind: 'output',
      prompt: 'What total prints?',
      answer: '43',
      explanation: 'Add every value once.'
    }).lock;
    const mounted = mountPredictionLock(host, {lock, storage, now: () => NOW, onEvidence: evidence => events.push(evidence)});
    const input = host.querySelector('.prediction-input-field');
    input.value = '40';
    input.dispatch('input');
    findByText(host, 'Show me').dispatch('click');
    assert.equal(mounted.lock.status, 'skipped');
    assert.equal(events.length, 1);
    assert.equal(events[0].result, 'partial');
    assert.equal(listLearningEvidence(readLearnerState(storage))[0].result, 'partial');
    assert.doesNotMatch(textOf(host), /Add every value once/);
    findByText(host, 'Reveal answer').dispatch('click');
    assert.match(textOf(host), /Add every value once/);
    assert.match(textOf(host), /43/);
  } finally {
    restore();
  }
});

test('mount handles header Enter commits and ignores an empty output', () => {
  const restore = installDocument();
  try {
    const storage = fakeStorage();
    const host = new FakeNode('div');
    const lock = createPredictionLock({
      ...choiceConfig(),
      kind: 'output',
      prompt: 'Print?',
      answer: '3'
    }).lock;
    const mounted = mountPredictionLock(host, {lock, storage, now: () => NOW});
    let input = host.querySelector('.prediction-input-field');
    input.value = '   ';
    input.dispatch('input');
    findByText(host, 'Lock prediction').dispatch('click');
    assert.equal(mounted.lock.status, 'open');
    assert.match(textOf(host), /Type a prediction/);
    input = host.querySelector('.prediction-input-field');
    assert.equal(input.value, '   ', 'draft survives an empty commit');
    input.value = '3';
    input.dispatch('input');
    input.dispatch('keydown', {key: 'Enter'});
    assert.equal(mounted.lock.status, 'correct');
    assert.equal(listLearningEvidence(readLearnerState(storage)).length, 1);
  } finally {
    restore();
  }
});

test('Learn source wiring mounts the lock and lesson data supplies predictions', () => {
  const root = new URL('../', import.meta.url);
  const learnJs = readFileSync(new URL('app/learn.js', root), 'utf8');
  const learnHtml = readFileSync(new URL('app/learn.html', root), 'utf8');
  const curriculum = readFileSync(new URL('app/curriculum.js', root), 'utf8');
  const css = readFileSync(new URL('app/prediction-lock.css', root), 'utf8');

  assert.match(learnJs, /import \{ mountPredictionLock, predictionForLesson \} from '\.\/prediction-lock\.js'/);
  assert.match(learnJs, /const prediction = predictionForLesson\(lesson\)/);
  assert.match(learnJs, /mountPredictionLock\(predictionHost, \{/);
  assert.match(learnJs, /onEvidence: \(\) => \{/);
  assert.doesNotMatch(learnJs, /checkpoint.*disabled.*prediction/i);
  assert.match(learnHtml, /data-sources="\.\/learning-board\.css,\.\/recall-deck\.css,\.\/learning-loop\.css,\.\/prediction-lock\.css,\.\/learn-today\.css,\.\/lesson-loop\.css"/);
  assert.match(curriculum, /id: 'values-types::predict-1'/);
  assert.match(curriculum, /id: 'arrays-loops::predict-1'/);
  for (const selector of ['.prediction-lock', '.prediction-options', '.prediction-feedback', '.prediction-actions']) {
    assert.ok(css.includes(selector), `CSS includes ${selector}`);
  }
});

test('a later retry of the same prediction creates fresh evidence and raises the passing level', () => {
  const wrong = commitPrediction(createPredictionLock(choiceConfig()).lock, 'B', {now: NOW});
  const later = '2026-12-19T10:00:00.000Z';
  const retry = commitPrediction(createPredictionLock(choiceConfig()).lock, 'A', {now: later});
  assert.equal(predictionEvidence(wrong).sourceId, `values-types::predict-1@${NOW}`);
  assert.equal(predictionEvidence(retry).sourceId, `values-types::predict-1@${later}`);

  const first = recordLearningEvidence({}, predictionEvidence(wrong));
  assert.equal(first.applied, true);
  const second = recordLearningEvidence(first.state, predictionEvidence(retry));
  assert.equal(second.applied, true);
  const list = listLearningEvidence(second.state);
  assert.equal(list.length, 2);
  assert.deepEqual(list.map(item => item.result), ['fail', 'pass']);
  const map = evidenceByConcept(second.state);
  assert.equal(map['values-and-types'].highestLevel, 'predict');
  assert.deepEqual(map['values-and-types'].passedLevels, ['predict']);

  const duplicate = recordLearningEvidence(second.state, predictionEvidence(retry));
  assert.equal(duplicate.applied, false);
  assert.equal(duplicate.reason, 'duplicate');
});
